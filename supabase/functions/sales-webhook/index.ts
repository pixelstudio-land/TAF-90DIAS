import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-token, x-hotmart-hottok',
};

type NormalizedAction =
  | 'approved'
  | 'refunded'
  | 'waiting_payment'
  | 'abandoned_cart'
  | 'ignored';

interface NormalizedSalePayload {
  platform: string;
  rawEvent: string;
  action: NormalizedAction;
  email: string;
  name: string;
  phone: string;
}

function normalizePayload(payload: Record<string, unknown>): NormalizedSalePayload | null {
  // 1. Hotmart (v2)
  if (payload.hottok || (payload.data && typeof payload.event === 'string' && payload.event.startsWith('PURCHASE_'))) {
    const data = (payload.data ?? {}) as Record<string, unknown>;
    const buyer = (data.buyer ?? {}) as Record<string, unknown>;
    const evt = String(payload.event ?? '');
    const email = String(buyer.email ?? '').trim();
    if (!email) return null;

    let action: NormalizedAction = 'ignored';
    if (evt === 'PURCHASE_APPROVED' || evt === 'PURCHASE_COMPLETE') action = 'approved';
    else if (evt === 'PURCHASE_REFUNDED' || evt === 'PURCHASE_CHARGEBACK' || evt === 'PURCHASE_CANCELED') action = 'refunded';
    else if (evt === 'PURCHASE_BILLET_PRINTED' || evt === 'PURCHASE_DELAYED') action = 'waiting_payment';
    else if (evt === 'PURCHASE_OUT_OF_SHOPPING_CART') action = 'abandoned_cart';

    return {
      platform: 'hotmart',
      rawEvent: evt,
      action,
      email,
      name: String(buyer.name ?? 'Recruta'),
      phone: String(buyer.checkout_phone ?? '').replace(/\D/g, ''),
    };
  }

  // 2. Cakto / Kiwify / Kirvano / Greenn / Generico
  const dataObj =
    payload.data && typeof payload.data === 'object'
      ? (payload.data as Record<string, unknown>)
      : null;

  const customer = (
    payload.Customer ??
    payload.customer ??
    dataObj?.customer ??
    dataObj?.buyer ??
    payload.buyer ??
    payload.client ??
    {}
  ) as Record<string, unknown>;

  const email = String(
    customer.email ??
      payload.customer_email ??
      dataObj?.customer_email ??
      payload.email ??
      '',
  ).trim();
  if (!email) return null;

  const rawEvent = String(
    payload.order_status ??
      payload.webhook_type ??
      payload.event ??
      dataObj?.status ??
      payload.status ??
      'unknown',
  ).toLowerCase();

  const platform = String(
    payload.platform ??
      (payload.Customer
        ? 'kiwify'
        : dataObj?.customer && typeof payload.event === 'string'
          ? 'cakto'
          : payload.sale_id
            ? 'kirvano'
            : 'generic'),
  ).toLowerCase();

  let action: NormalizedAction = 'ignored';
  if (
    [
      'paid',
      'approved',
      'completed',
      'active',
      'sale_approved',
      'order_approved',
      'purchase_approved',
      'subscription_renewed',
      'subscription_created',
    ].includes(rawEvent)
  ) {
    action = 'approved';
  } else if (
    [
      'refunded',
      'refund',
      'chargeback',
      'canceled',
      'cancelled',
      'expired',
      'subscription_canceled',
      'subscription_cancelled',
    ].includes(rawEvent)
  ) {
    action = 'refunded';
  } else if (
    [
      'waiting_payment',
      'pending',
      'pix_generated',
      'pix_gerado',
      'billet_printed',
      'boleto_gerado',
    ].includes(rawEvent)
  ) {
    action = 'waiting_payment';
  } else if (
    [
      'abandoned_cart',
      'cart_abandoned',
      'checkout_abandoned',
      'checkout_abandonment',
    ].includes(rawEvent)
  ) {
    action = 'abandoned_cart';
  }

  const name = String(
    customer.full_name ??
      customer.name ??
      payload.customer_name ??
      dataObj?.customer_name ??
      payload.name ??
      'Recruta',
  ).trim();
  const phone = String(
    customer.mobile ??
      customer.phone ??
      payload.customer_phone ??
      dataObj?.customer_phone ??
      payload.phone ??
      '',
  ).replace(/\D/g, '');

  return { platform, rawEvent, action, email, name, phone };
}

async function findUserByEmail(supabaseAdmin: ReturnType<typeof createClient>, email: string) {
  let page = 1;
  const perPage = 200;
  const target = email.toLowerCase();

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const users = data?.users ?? [];
    const match = users.find((u) => (u.email ?? '').toLowerCase() === target);
    if (match) return match;
    if (users.length < perPage) return null;
    page += 1;
  }
}

async function sendEmail(params: {
  resendApiKey?: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}) {
  if (!params.resendApiKey) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error('Erro ao enviar e-mail via Resend:', body);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const payload = (await req.json()) as Record<string, unknown>;

    // Seguranca opcional via token secreto configurado no Supabase Secrets (suporta header, query ou body.secret da Cakto)
    const expectedSecret = Deno.env.get('WEBHOOK_SECRET');
    if (expectedSecret) {
      const url = new URL(req.url);
      const provided =
        req.headers.get('x-webhook-token') ??
        req.headers.get('x-hotmart-hottok') ??
        url.searchParams.get('token') ??
        (typeof payload.secret === 'string' ? payload.secret : '');
      if (provided !== expectedSecret) {
        return new Response(JSON.stringify({ error: 'Token de webhook invalido.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const normalized = normalizePayload(payload);

    if (!normalized) {
      return new Response(
        JSON.stringify({ error: 'Payload invalido: e-mail do comprador nao encontrado.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const appUrl = Deno.env.get('APP_URL') || 'https://taf90.superweb.fun';
    const brandName = Deno.env.get('BRAND_NAME') || 'Protocolo TAF 90 Dias';
    const emailFrom = Deno.env.get('EMAIL_FROM') || 'Mestre Ricardo <onboarding@resend.dev>';
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');

    const notifyWhatsApp = async (evento: string, extra: Record<string, unknown> = {}) => {
      if (!n8nWebhookUrl) return;
      await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          evento,
          platform: normalized.platform,
          nome: normalized.name,
          email: normalized.email,
          telefone: normalized.phone,
          ...extra,
        }),
      }).catch((err) => console.error('Erro ao notificar N8N:', err));
    };

    switch (normalized.action) {
      case 'approved': {
        const digits =
          normalized.phone.length >= 4
            ? normalized.phone.slice(-4)
            : Math.floor(1000 + Math.random() * 9000).toString();
        const generatedPass = `Taf${digits}@`;

        const { error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: normalized.email,
          password: generatedPass,
          email_confirm: true,
          user_metadata: {
            nome: normalized.name,
            telefone: normalized.phone || null,
          },
        });

        if (
          authError &&
          !authError.message.includes('already registered') &&
          !authError.message.includes('already exists')
        ) {
          throw authError;
        }

        await sendEmail({
          resendApiKey,
          from: emailFrom,
          to: normalized.email,
          subject: `Acesso liberado: ${brandName}`,
          html: `
            <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Bem-vindo ao ${brandName}, ${normalized.name}!</h2>
              <p>Sua matricula foi confirmada com sucesso. Use os dados abaixo para acessar a plataforma:</p>
              <div style="background: #f1f5f9; padding: 16px; border-radius: 10px; margin: 20px 0;">
                <p style="margin: 6px 0;"><strong>Link de acesso:</strong> <a href="${appUrl}">${appUrl}</a></p>
                <p style="margin: 6px 0;"><strong>Login:</strong> ${normalized.email}</p>
                <p style="margin: 6px 0;"><strong>Senha inicial:</strong> ${generatedPass}</p>
              </div>
              <p>Bons treinos e rumo a aprovacao.</p>
            </div>
          `,
        });

        await notifyWhatsApp('compra_aprovada', { senha: generatedPass });
        break;
      }

      case 'refunded': {
        const userToDelete = await findUserByEmail(supabaseAdmin, normalized.email);
        if (userToDelete) {
          await supabaseAdmin.auth.admin.deleteUser(userToDelete.id);
        }
        await notifyWhatsApp('acesso_bloqueado', { motivo: normalized.rawEvent });
        break;
      }

      case 'waiting_payment': {
        await sendEmail({
          resendApiKey,
          from: emailFrom,
          to: normalized.email,
          subject: `Finalize seu acesso ao ${brandName}`,
          html: `
            <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #ca8a04;">Falta pouco, ${normalized.name}!</h2>
              <p>Notamos que seu pedido foi gerado, mas o pagamento ainda nao foi compensado.</p>
              <p>Assim que o PIX ou boleto for confirmado, seu acesso sera liberado automaticamente no seu e-mail.</p>
            </div>
          `,
        });
        await notifyWhatsApp('pix_gerado');
        break;
      }

      case 'abandoned_cart': {
        await sendEmail({
          resendApiKey,
          from: emailFrom,
          to: normalized.email,
          subject: `Duvidas sobre o ${brandName}?`,
          html: `
            <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto;">
              <h2>Ficou com alguma duvida, ${normalized.name}?</h2>
              <p>Vi que voce iniciou sua inscricao no ${brandName}. Se precisar de ajuda para concluir, responda este e-mail.</p>
            </div>
          `,
        });
        await notifyWhatsApp('carrinho_abandonado');
        break;
      }

      case 'ignored':
        break;
    }

    // Registra log opcional se a tabela existir
    try {
      await supabaseAdmin.from('sales_webhook_logs').insert({
        platform: normalized.platform,
        event_type: normalized.rawEvent,
        customer_email: normalized.email,
        customer_name: normalized.name,
        status: normalized.action,
        raw_payload: payload,
      });
    } catch {
      // Nao bloqueia resposta se migration de log ainda nao foi rodada
    }

    return new Response(
      JSON.stringify({
        ok: true,
        platform: normalized.platform,
        action: normalized.action,
        email: normalized.email,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno';
    console.error('Erro no sales-webhook:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
