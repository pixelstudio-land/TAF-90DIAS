# Protocolo TAF 90 Dias | Do Zero a Aprovacao

Plataforma Web App (**PWA**) construida com **React, Vite, Tailwind CSS e TypeScript**, hospedada no **GitHub Pages** (`taf90.superweb.fun`) e integrada ao **Supabase** (PostgreSQL, Auth, Storage e Edge Functions), com modo local offline para desenvolvimento na maquina.

---

## Estrutura do Projeto

```text
taf-90dias/
├── .github/workflows/deploy.yml              # Deploy automatico no GitHub Pages
├── public/
│   ├── CNAME                                 # Dominio customizado (taf90.superweb.fun)
│   ├── docs/                                 # Manual oficial em PDF
│   └── images/                               # Icones PWA (192/512), logo e hero
├── src/
│   ├── components/
│   │   ├── charts/                           # Graficos SVG de evolucao fisica
│   │   ├── screens/                          # Login e Onboarding
│   │   ├── ui/                               # Toasts, modais e avatar
│   │   └── views/                            # Missao, Calendario 90d, Aulas, Tropa, Ferramentas, Perfil, Admin
│   ├── data/exercises.ts                     # Guia de exercicios, aulas, treinos padrao e seed local
│   ├── lib/supabase.ts                       # Cliente Supabase e controle de modo
│   ├── services/dataService.ts               # Camada de dados Supabase + fallback local
│   ├── types/taf.ts                          # Tipagem TypeScript
│   └── utils/                                # WebAudio offline, patentes e calculadora TAF
└── supabase/
    ├── migrations/202611270001_initial_schema.sql
    ├── seed.sql
    └── functions/
        ├── sales-webhook/                    # Webhook universal multi-plataforma + e-mail (Resend)
        ├── admin-create-user/                # Criacao segura de alunos via Admin
        └── kiwify-webhook/                   # Legado
```

---

## Como rodar na sua maquina

1. Instale as dependencias (no PowerShell, caso bloqueie `npm.ps1`, use `cmd /c "npm install"`):
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_ANON_KEY` (a chave publica `anon` do projeto; nunca coloque `service_role` aqui).
3. Inicie o servidor local:
   ```bash
   npm run dev
   ```
4. Abra `http://localhost:5173`. Em `localhost`, voce pode alternar entre **Nuvem (Supabase)** e **Teste Local**.

---

## Configuracao do Banco e Automacao de Vendas (Supabase)

1. No SQL Editor do Supabase, execute `supabase/migrations/202611270001_initial_schema.sql` para ativar as tabelas novas (`workout_logs`, `taf_assessments`, `sales_webhook_logs`), a funcao `increment_post_like` e as politicas RLS.
2. Para ligar o checkout e disparo de e-mail automatico quando a conta de vendas for definida:
   * Implante as Edge Functions `sales-webhook` e `admin-create-user`.
   * Configure os segredos no painel de Edge Functions do Supabase:
     * `RESEND_API_KEY`: chave da conta Resend para e-mails automaticos de boas-vindas e recuperacao
     * `EMAIL_FROM`: remetente verificado (ex: `Mestre Ricardo <acesso@seudominio.com>`)
     * `APP_URL`: `https://taf90.superweb.fun`
     * `WEBHOOK_SECRET`: token opcional para validar chamadas do checkout
     * `N8N_WEBHOOK_URL`: opcional para disparos no WhatsApp
   * Aponte o webhook da plataforma de checkout (Hotmart, Kiwify, Kirvano, Cakto, Eduzz, Greenn ou JSON generico) para:
     `https://qqlljfoqtlqoxzppmvqx.supabase.co/functions/v1/sales-webhook`

---

## Deploy no GitHub Pages

1. No repositorio do GitHub, acesse **Settings -> Pages -> Build and deployment -> Source** e selecione **GitHub Actions**.
2. A cada push na branch `main`, o workflow `.github/workflows/deploy.yml` gera o build (`dist/`) e publica no dominio `taf90.superweb.fun`.
