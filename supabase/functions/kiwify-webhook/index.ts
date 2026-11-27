import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const payload = await req.json();
    const eventoKiwify = payload.order_status || payload.webhook_type || payload.status || 'desconhecido';

    const customer = payload.Customer;
    if (!customer || !customer.email) {
      return new Response(
        JSON.stringify({ error: "Payload inválido. Faltando Customer." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const email = customer.email.trim();
    const nome = customer.full_name || "Recruta Fênix";
    const telefone = customer.mobile ? customer.mobile.replace(/\D/g, '') : "0000";

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');

    const dispararWhatsapp = async (eventoApp: string, dadosExtras: Record<string, unknown> = {}) => {
      if (n8nWebhookUrl) {
        await fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ evento: eventoApp, nome, email, telefone, ...dadosExtras }),
        }).catch((err) => console.error("Erro ao notificar N8N:", err));
      }
    };

    switch (eventoKiwify) {
      case 'paid':
      case 'approved': {
        const ultimosDigitos = telefone.length >= 4
          ? telefone.slice(-4)
          : Math.floor(1000 + Math.random() * 9000).toString();
        const senhaGerada = `Taf${ultimosDigitos}@`;

        const { error: authError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password: senhaGerada,
          email_confirm: true,
          user_metadata: { nome },
        });

        if (
          authError &&
          !authError.message.includes("already registered") &&
          !authError.message.includes("already exists")
        ) {
          throw authError;
        }

        if (resendApiKey) {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Mestre Ricardo <suporte@superweb.fun>',
              to: [email],
              subject: '🔥 O jogo começou! Seu acesso ao TAF 90 Dias.',
              html: `
                <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px;">
                  <h2 style="color: #059669;">Bem-vindo ao TAF 90 Dias, Recruta ${nome}!</h2>
                  <p>Sua matrícula foi confirmada. Aqui estão suas credenciais para o nosso QG:</p>
                  <div style="background: #f1f5f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Link:</strong> <a href="https://taf90.superweb.fun">taf90.superweb.fun</a></p>
                    <p><strong>Login:</strong> ${email}</p>
                    <p><strong>Senha:</strong> ${senhaGerada}</p>
                  </div>
                  <p>Bom treino!</p>
                </div>
              `,
            }),
          });
        }

        await dispararWhatsapp('compra_aprovada', { senha: senhaGerada });
        break;
      }

      case 'refunded':
      case 'chargeback': {
        const userParaDeletar = await findUserByEmail(supabaseAdmin, email);
        if (userParaDeletar) {
          await supabaseAdmin.auth.admin.deleteUser(userParaDeletar.id);
        }
        await dispararWhatsapp('acesso_bloqueado', { motivo: eventoKiwify });
        break;
      }

      case 'waiting_payment':
      case 'pending': {
        if (resendApiKey) {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Mestre Ricardo <suporte@superweb.fun>',
              to: [email],
              subject: '⚠️ Sua vaga no TAF 90 Dias está quase expirando!',
              html: `
                <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px;">
                  <h2 style="color: #ca8a04;">Falta pouco, ${nome}!</h2>
                  <p>Notamos que você gerou o pedido mas o pagamento ainda não compensou no sistema.</p>
                  <p>Acesse o e-mail oficial do Kiwify que você recebeu com o código do PIX ou Boleto e conclua o pagamento para receber sua senha e login instantaneamente.</p>
                  <p>Te vejo na pista!</p>
                </div>
              `,
            }),
          });
        }
        await dispararWhatsapp('pix_gerado', {});
        break;
      }

      case 'abandoned_cart':
      case 'cart_abandoned': {
        if (resendApiKey) {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Mestre Ricardo <suporte@superweb.fun>',
              to: [email],
              subject: 'Dúvidas sobre o TAF 90 Dias?',
              html: `
                <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px;">
                  <h2>Ficou com alguma dúvida, ${nome}?</h2>
                  <p>Vi que você tentou se matricular no TAF 90 Dias mas parou no meio do caminho.</p>
                  <p>A prova está chegando e o cronômetro não para. Se você tiver qualquer dúvida, responda esse e-mail que nossa equipe vai te ajudar.</p>
                </div>
              `,
            }),
          });
        }
        await dispararWhatsapp('carrinho_abandonado', {});
        break;
      }

      default:
        console.log(`Evento do Kiwify não mapeado: ${eventoKiwify}`);
        break;
    }

    return new Response(
      JSON.stringify({ message: "Evento processado com sucesso pelo Quartel General!" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    console.error("Erro interno no Webhook:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
