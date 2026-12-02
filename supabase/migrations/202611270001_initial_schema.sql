-- ============================================================================
-- Protocolo TAF 90 Dias — Schema Completo & Idempotente
-- ============================================================================

-- 1. Tabela de Perfis
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    nome TEXT DEFAULT 'Guerreiro',
    nivel TEXT CHECK (nivel IN ('INICIANTE', 'INTERMEDIARIO', 'AVANCADO')),
    dia_atual INTEGER NOT NULL DEFAULT 1 CHECK (dia_atual >= 1 AND dia_atual <= 91),
    ultimo_treino DATE,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    device_id TEXT,
    avatar_url TEXT,
    telefone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garantir colunas caso a tabela já exista de versões anteriores
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nome TEXT DEFAULT 'Guerreiro';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nivel TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dia_atual INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ultimo_treino DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS device_id TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS telefone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS exam_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS exam_date DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 2. Tabela de Treinos
CREATE TABLE IF NOT EXISTS public.workouts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nivel TEXT NOT NULL,
    dia INTEGER NOT NULL,
    titulo TEXT NOT NULL,
    foco TEXT NOT NULL,
    aquecimento JSONB NOT NULL DEFAULT '[]'::jsonb,
    principal JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'workouts_nivel_dia_unique'
    ) THEN
        ALTER TABLE public.workouts ADD CONSTRAINT workouts_nivel_dia_unique UNIQUE (nivel, dia);
    END IF;
END $$;

-- 3. Conteúdo Diário (Mindset & Nutrição)
CREATE TABLE IF NOT EXISTS public.daily_content (
    dia INTEGER PRIMARY KEY,
    mindset_titulo TEXT DEFAULT '',
    mindset_texto TEXT DEFAULT '',
    nutricao_titulo TEXT DEFAULT '',
    nutricao_texto TEXT DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.daily_content ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 4. Feed Social da Tropa
CREATE TABLE IF NOT EXISTS public.feed_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL DEFAULT 'Recruta',
    user_avatar TEXT,
    conteudo TEXT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'normal',
    curtidas INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garantir ON DELETE CASCADE em bancos legados para permitir exclusao/reembolso de usuarios
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_id_fkey') THEN
        ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;
        ALTER TABLE public.profiles
            ADD CONSTRAINT profiles_id_fkey
            FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feed_posts_user_id_fkey') THEN
        ALTER TABLE public.feed_posts DROP CONSTRAINT feed_posts_user_id_fkey;
        ALTER TABLE public.feed_posts
            ADD CONSTRAINT feed_posts_user_id_fkey
            FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 5. Histórico Real de Treinos (Calendário 90 Dias)
CREATE TABLE IF NOT EXISTS public.workout_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    dia INTEGER NOT NULL,
    nivel TEXT NOT NULL,
    titulo TEXT NOT NULL,
    duration_sec INTEGER,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, dia)
);

-- 6. Avaliações Físicas TAF (Gráficos de Evolução)
CREATE TABLE IF NOT EXISTS public.taf_assessments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    dia_referencia INTEGER NOT NULL DEFAULT 1,
    flexoes INTEGER NOT NULL DEFAULT 0,
    abdominais INTEGER NOT NULL DEFAULT 0,
    barra INTEGER NOT NULL DEFAULT 0,
    corrida_min NUMERIC(5,2) NOT NULL DEFAULT 12.0,
    pontuacao INTEGER NOT NULL DEFAULT 0,
    aprovado BOOLEAN NOT NULL DEFAULT false,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Log de Webhooks de Vendas (Auditoria Multi-Plataforma)
CREATE TABLE IF NOT EXISTS public.sales_webhook_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL DEFAULT 'generic',
    event_type TEXT NOT NULL,
    customer_email TEXT,
    customer_name TEXT,
    status TEXT NOT NULL DEFAULT 'processed',
    error_message TEXT,
    raw_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Aviso Fixo do Comandante (Comunicado Global)
CREATE TABLE IF NOT EXISTS public.commander_notices (
    id INTEGER PRIMARY KEY DEFAULT 1,
    title TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Marcos de Evolucao (Fotos e Peso: Dia 1, 30, 60, 90)
CREATE TABLE IF NOT EXISTS public.progress_milestones (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    milestone_day INTEGER NOT NULL CHECK (milestone_day IN (1, 30, 60, 90)),
    photo_url TEXT,
    weight_kg NUMERIC(5,2),
    note TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, milestone_day)
);

-- ============================================================================
-- Funções Auxiliares e Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, nome, telefone, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'nome', 'Recruta'),
        NEW.raw_user_meta_data->>'telefone',
        CASE WHEN NEW.email = 'mestrericardo@taf90.com.br' THEN 'admin' ELSE 'user' END
    )
    ON CONFLICT (id) DO UPDATE
    SET
        email = COALESCE(EXCLUDED.email, public.profiles.email),
        nome = COALESCE(NULLIF(EXCLUDED.nome, ''), public.profiles.nome),
        telefone = COALESCE(EXCLUDED.telefone, public.profiles.telefone);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.increment_post_like(p_post_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_count INTEGER;
BEGIN
    UPDATE public.feed_posts
    SET curtidas = COALESCE(curtidas, 0) + 1
    WHERE id = p_post_id
    RETURNING curtidas INTO new_count;

    RETURN COALESCE(new_count, 0);
END;
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feed_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taf_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_webhook_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commander_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Apenas admin consulta logs de vendas" ON public.sales_webhook_logs;
CREATE POLICY "Apenas admin consulta logs de vendas"
    ON public.sales_webhook_logs FOR SELECT
    TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Avisos do comandante visiveis para autenticados" ON public.commander_notices;
CREATE POLICY "Avisos do comandante visiveis para autenticados"
    ON public.commander_notices FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Apenas admin edita avisos do comandante" ON public.commander_notices;
CREATE POLICY "Apenas admin edita avisos do comandante"
    ON public.commander_notices FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Usuario gerencia proprios marcos de evolucao" ON public.progress_milestones;
CREATE POLICY "Usuario gerencia proprios marcos de evolucao"
    ON public.progress_milestones FOR ALL
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- PROFILES
DROP POLICY IF EXISTS "Mestre Edita Alunos" ON public.profiles;
DROP POLICY IF EXISTS "Usuários podem atualizar o próprio perfil." ON public.profiles;
DROP POLICY IF EXISTS "Usuários podem ver o próprio perfil." ON public.profiles;
DROP POLICY IF EXISTS "Visão de Águia Mestre" ON public.profiles;
DROP POLICY IF EXISTS "Perfis visíveis para autenticados" ON public.profiles;
CREATE POLICY "Perfis visíveis para autenticados"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Usuário atualiza próprio perfil sem escalar role" ON public.profiles;
CREATE POLICY "Usuário atualiza próprio perfil sem escalar role"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id OR public.is_admin())
    WITH CHECK (
        public.is_admin()
        OR (
            auth.uid() = id
            AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Admin insere perfis" ON public.profiles;
CREATE POLICY "Admin insere perfis"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id OR public.is_admin());

-- WORKOUTS
DROP POLICY IF EXISTS "Leitura Pública Treinos" ON public.workouts;
DROP POLICY IF EXISTS "Mestre Altera Treinos" ON public.workouts;
DROP POLICY IF EXISTS "Mestre Edita Treinos" ON public.workouts;
DROP POLICY IF EXISTS "Treinos visíveis para autenticados" ON public.workouts;
CREATE POLICY "Treinos visíveis para autenticados"
    ON public.workouts FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Apenas admin gerencia treinos" ON public.workouts;
CREATE POLICY "Apenas admin gerencia treinos"
    ON public.workouts FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- DAILY CONTENT
DROP POLICY IF EXISTS "Leitura Pública Mindset" ON public.daily_content;
DROP POLICY IF EXISTS "Mestre Altera Mindsets" ON public.daily_content;
DROP POLICY IF EXISTS "Conteúdo diário visível para autenticados" ON public.daily_content;
CREATE POLICY "Conteúdo diário visível para autenticados"
    ON public.daily_content FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Apenas admin gerencia conteúdo diário" ON public.daily_content;
CREATE POLICY "Apenas admin gerencia conteúdo diário"
    ON public.daily_content FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- FEED POSTS
DROP POLICY IF EXISTS "Curtida_Livre" ON public.feed_posts;
DROP POLICY IF EXISTS "Leitura_Geral" ON public.feed_posts;
DROP POLICY IF EXISTS "Postagem_Livre" ON public.feed_posts;
DROP POLICY IF EXISTS "Feed visível para autenticados" ON public.feed_posts;
CREATE POLICY "Feed visível para autenticados"
    ON public.feed_posts FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Autenticado cria post próprio" ON public.feed_posts;
CREATE POLICY "Autenticado cria post próprio"
    ON public.feed_posts FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Autor ou admin deleta post" ON public.feed_posts;
CREATE POLICY "Autor ou admin deleta post"
    ON public.feed_posts FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

-- WORKOUT LOGS
DROP POLICY IF EXISTS "Usuário gerencia próprios logs de treino" ON public.workout_logs;
CREATE POLICY "Usuário gerencia próprios logs de treino"
    ON public.workout_logs FOR ALL
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- TAF ASSESSMENTS
DROP POLICY IF EXISTS "Usuário gerencia próprias avaliações TAF" ON public.taf_assessments;
CREATE POLICY "Usuário gerencia próprias avaliações TAF"
    ON public.taf_assessments FOR ALL
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- Storage Bucket para Avatares
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatares são públicos" ON storage.objects;
CREATE POLICY "Avatares são públicos"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Usuários autenticados sobem avatares" ON storage.objects;
CREATE POLICY "Usuários autenticados sobem avatares"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Usuários atualizam próprios avatares" ON storage.objects;
CREATE POLICY "Usuários atualizam próprios avatares"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'avatars');
