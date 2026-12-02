import {
  createDemoSeedData,
  DEFAULT_DAILY_CONTENTS,
  DEFAULT_QUOTES,
  DEFAULT_WORKOUTS,
} from '../data/exercises';
import {
  getActiveDataMode,
  getSupabaseClient,
  isSupabaseConfigured,
  setActiveDataMode,
} from '../lib/supabase';
import type {
  AdminMetrics,
  CommanderNotice,
  DailyContent,
  DataMode,
  FeedPost,
  MilestoneDay,
  NivelTreino,
  ProgressMilestone,
  RankEntry,
  SalesWebhookLog,
  TafAssessment,
  UserProfile,
  Workout,
  WorkoutLog,
} from '../types/taf';
import { getTodayIsoDate, getTreinoDoDia } from '../utils/score';

const LOCAL_DB_KEY = 'taf90_local_db_v2';
const LOCAL_SESSION_KEY = 'taf90_local_session_uid';

interface LocalDbState {
  profiles: UserProfile[];
  workouts: Workout[];
  dailyContents: DailyContent[];
  feedPosts: FeedPost[];
  workoutLogs: WorkoutLog[];
  assessments: TafAssessment[];
}

function readLocalDb(): LocalDbState {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDbState>;
      const seed = createDemoSeedData();
      return {
        profiles: parsed.profiles ?? seed.profiles,
        workouts: parsed.workouts?.length ? parsed.workouts : seed.workouts,
        dailyContents: parsed.dailyContents?.length ? parsed.dailyContents : seed.dailyContents,
        feedPosts: parsed.feedPosts ?? seed.feedPosts,
        workoutLogs: parsed.workoutLogs ?? seed.workoutLogs,
        assessments: parsed.assessments ?? seed.assessments,
      };
    }
  } catch {
    // Recria seed caso storage esteja corrompido
  }
  const seed = createDemoSeedData();
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
  return seed;
}

function writeLocalDb(state: LocalDbState) {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(state));
}

function getLocalCachedAssessments(userId: string): TafAssessment[] {
  try {
    const raw = localStorage.getItem(`taf_assessments_${userId}`);
    return raw ? (JSON.parse(raw) as TafAssessment[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCachedAssessments(userId: string, items: TafAssessment[]) {
  localStorage.setItem(`taf_assessments_${userId}`, JSON.stringify(items));
}

function getLocalCachedLogs(userId: string): WorkoutLog[] {
  try {
    const raw = localStorage.getItem(`taf_logs_${userId}`);
    return raw ? (JSON.parse(raw) as WorkoutLog[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCachedLogs(userId: string, items: WorkoutLog[]) {
  localStorage.setItem(`taf_logs_${userId}`, JSON.stringify(items));
}

export const dataService = {
  getMode(): DataMode {
    return getActiveDataMode();
  },

  canUseSupabase(): boolean {
    return isSupabaseConfigured();
  },

  switchMode(mode: DataMode) {
    setActiveDataMode(mode);
  },

  resetLocalDemo() {
    const seed = createDemoSeedData();
    writeLocalDb(seed);
    localStorage.setItem(LOCAL_SESSION_KEY, seed.profiles[0].id);
    return seed.profiles[0];
  },

  exportLocalBackup(): string {
    const db = readLocalDb();
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        data: db,
      },
      null,
      2,
    );
  },

  importLocalBackup(rawJson: string): UserProfile {
    const parsed = JSON.parse(rawJson) as { data?: Partial<LocalDbState> };
    const payload = parsed.data ?? (parsed as unknown as Partial<LocalDbState>);
    if (!payload.profiles || !Array.isArray(payload.profiles) || payload.profiles.length === 0) {
      throw new Error('Arquivo de backup inválido.');
    }
    const seed = createDemoSeedData();
    const nextDb: LocalDbState = {
      profiles: payload.profiles,
      workouts: payload.workouts?.length ? payload.workouts : seed.workouts,
      dailyContents: payload.dailyContents?.length ? payload.dailyContents : seed.dailyContents,
      feedPosts: payload.feedPosts ?? seed.feedPosts,
      workoutLogs: payload.workoutLogs ?? [],
      assessments: payload.assessments ?? [],
    };
    writeLocalDb(nextDb);
    const active = nextDb.profiles[0];
    localStorage.setItem(LOCAL_SESSION_KEY, active.id);
    return active;
  },

  async registerLocalUser(nome: string, email: string): Promise<UserProfile> {
    const db = readLocalDb();
    const cleanEmail = email.trim().toLowerCase();
    const existing = db.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
    if (existing) {
      localStorage.setItem(LOCAL_SESSION_KEY, existing.id);
      return existing;
    }

    const created: UserProfile = {
      id: `local-${Date.now()}`,
      email: cleanEmail,
      nome: nome.trim() || 'Recruta',
      nivel: null,
      dia_atual: 1,
      ultimo_treino: null,
      role: 'user',
      device_id: null,
      avatar_url: null,
      created_at: new Date().toISOString(),
    };
    db.profiles.unshift(created);
    writeLocalDb(db);
    localStorage.setItem(LOCAL_SESSION_KEY, created.id);
    return created;
  },

  async getCurrentProfile(): Promise<UserProfile | null> {
    if (this.getMode() === 'local') {
      const uid = localStorage.getItem(LOCAL_SESSION_KEY);
      if (!uid) return null;
      const db = readLocalDb();
      return db.profiles.find((p) => p.id === uid) ?? null;
    }

    const sb = getSupabaseClient();
    if (!sb) return null;

    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;

    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error || !data) {
      return {
        id: session.user.id,
        email: session.user.email ?? '',
        nome: (session.user.user_metadata?.nome as string | undefined) ?? 'Recruta',
        nivel: null,
        dia_atual: 1,
        ultimo_treino: null,
        role: session.user.email === 'mestrericardo@taf90.com.br' ? 'admin' : 'user',
        device_id: null,
        avatar_url: null,
      };
    }

    let cachedExam: { exam_name?: string | null; exam_date?: string | null } = {};
    try {
      const raw = localStorage.getItem(`taf_exam_goal_${session.user.id}`);
      if (raw) cachedExam = JSON.parse(raw);
    } catch {
      // ignora
    }

    return {
      ...data,
      email: data.email || session.user.email || '',
      nome: data.nome || 'Guerreiro',
      dia_atual: data.dia_atual || 1,
      role: data.role || 'user',
      exam_name: data.exam_name ?? cachedExam.exam_name ?? null,
      exam_date: data.exam_date ?? cachedExam.exam_date ?? null,
    } as UserProfile;
  },

  async login(email: string, password: string): Promise<UserProfile> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const target = db.profiles.find(
        (p) => p.email.toLowerCase() === email.trim().toLowerCase(),
      );
      if (!target) {
        throw new Error('Usuário não encontrado no modo local. Use o acesso rápido Demo ou crie via Admin.');
      }
      if (password.length < 4) {
        throw new Error('Senha inválida (mínimo 4 caracteres no modo local).');
      }
      localStorage.setItem(LOCAL_SESSION_KEY, target.id);
      return target;
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    const { error } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim(),
    });
    if (error) {
      throw new Error('E-mail não encontrado ou credenciais incorretas.');
    }

    const profile = await this.getCurrentProfile();
    if (!profile) throw new Error('Não foi possível carregar o perfil.');
    return profile;
  },

  async loginLocalDemo(asRole: 'user' | 'admin'): Promise<UserProfile> {
    setActiveDataMode('local');
    const db = readLocalDb();
    const target =
      db.profiles.find((p) => p.role === asRole) ?? db.profiles[0];
    localStorage.setItem(LOCAL_SESSION_KEY, target.id);
    return target;
  },

  async logout(): Promise<void> {
    if (this.getMode() === 'local') {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      return;
    }
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
  },

  async saveOnboarding(
    userId: string,
    nivel: NivelTreino,
    initialMetrics: { run1KmMin: number; pushups: number; abs: number },
  ): Promise<UserProfile> {
    const approx2Km = Number((initialMetrics.run1KmMin * 2.1).toFixed(2));
    await this.recordAssessment(userId, {
      dia_referencia: 1,
      flexoes: initialMetrics.pushups,
      abdominais: initialMetrics.abs,
      barra: 0,
      corrida_min: approx2Km,
    });

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === userId);
      if (idx === -1) throw new Error('Perfil não encontrado.');
      db.profiles[idx] = { ...db.profiles[idx], nivel, dia_atual: 1 };
      writeLocalDb(db);
      return db.profiles[idx];
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');
    const { error } = await sb
      .from('profiles')
      .update({ nivel, dia_atual: 1 })
      .eq('id', userId);
    if (error) throw error;

    const updated = await this.getCurrentProfile();
    if (!updated) throw new Error('Erro ao recarregar perfil.');
    return updated;
  },

  async getWorkout(nivel: NivelTreino, diaNoCiclo: number): Promise<Workout | null> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return (
        db.workouts.find((w) => w.nivel === nivel && w.dia === diaNoCiclo) ??
        DEFAULT_WORKOUTS.find((w) => w.nivel === nivel && w.dia === diaNoCiclo) ??
        null
      );
    }

    const sb = getSupabaseClient();
    const cacheKey = `offline_wk_${nivel}_${diaNoCiclo}`;

    if (sb) {
      try {
        const { data } = await sb
          .from('workouts')
          .select('*')
          .eq('nivel', nivel)
          .eq('dia', diaNoCiclo)
          .single();

        if (data) {
          localStorage.setItem(cacheKey, JSON.stringify(data));
          return data as Workout;
        }
      } catch {
        // Fallback offline abaixo
      }
    }

    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as Workout;

    return DEFAULT_WORKOUTS.find((w) => w.nivel === nivel && w.dia === diaNoCiclo) ?? null;
  },

  async getDailyQuote(dia: number): Promise<{ title: string; text: string }> {
    const fallback = {
      title: 'Doutrina Diária',
      text: DEFAULT_QUOTES[(dia - 1) % DEFAULT_QUOTES.length] ?? DEFAULT_QUOTES[0],
    };

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const found =
        db.dailyContents.find((c) => c.dia === dia) ??
        DEFAULT_DAILY_CONTENTS.find((c) => c.dia === dia);
      return found?.mindset_texto
        ? { title: found.mindset_titulo || 'Mindset do Dia', text: found.mindset_texto }
        : fallback;
    }

    const sb = getSupabaseClient();
    if (!sb) return fallback;

    try {
      const { data } = await sb.from('daily_content').select('*').eq('dia', dia).single();
      if (data?.mindset_texto) {
        return {
          title: data.mindset_titulo || 'Mindset do Dia',
          text: data.mindset_texto,
        };
      }
    } catch {
      // usa fallback
    }
    return fallback;
  },

  async completeMission(
    profile: UserProfile,
    workoutTitle: string,
    durationSec?: number,
  ): Promise<UserProfile> {
    const today = getTodayIsoDate();
    const completedDay = profile.dia_atual;
    const nextDay = Math.min(91, completedDay + 1);
    const nivel = profile.nivel ?? 'INICIANTE';

    const logItem: WorkoutLog = {
      id: `log-${profile.id}-${completedDay}`,
      user_id: profile.id,
      dia: completedDay,
      nivel,
      titulo: workoutTitle,
      duration_sec: durationSec ?? null,
      completed_at: new Date().toISOString(),
    };

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === profile.id);
      if (idx !== -1) {
        db.profiles[idx] = {
          ...db.profiles[idx],
          dia_atual: nextDay,
          ultimo_treino: today,
        };
      }

      db.workoutLogs = [
        ...db.workoutLogs.filter((l) => !(l.user_id === profile.id && l.dia === completedDay)),
        logItem,
      ];

      db.feedPosts.unshift({
        id: `post-${Date.now()}`,
        user_id: profile.id,
        user_name: profile.nome.split(' ')[0],
        user_avatar: profile.avatar_url,
        conteudo: `O Recruta encerrou a missão #${completedDay} (${workoutTitle}) e marchou para o Dia ${nextDay}. Honra!`,
        tipo: 'missao_concluida',
        curtidas: 0,
        created_at: new Date().toISOString(),
      });

      writeLocalDb(db);
      return db.profiles[idx] ?? { ...profile, dia_atual: nextDay, ultimo_treino: today };
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    const { error } = await sb
      .from('profiles')
      .update({ dia_atual: nextDay, ultimo_treino: today })
      .eq('id', profile.id);

    if (error) throw error;

    // Salva log (fallback local se tabela ainda não foi migrada no Supabase remoto)
    const existingLogs = getLocalCachedLogs(profile.id).filter((l) => l.dia !== completedDay);
    saveLocalCachedLogs(profile.id, [...existingLogs, logItem]);

    try {
      await sb.from('workout_logs').upsert(
        {
          user_id: profile.id,
          dia: completedDay,
          nivel,
          titulo: workoutTitle,
          duration_sec: durationSec ?? null,
        },
        { onConflict: 'user_id,dia' },
      );
    } catch {
      // Mantém compatibilidade se migration nova ainda não foi aplicada
    }

    try {
      await sb.from('feed_posts').insert([
        {
          user_id: profile.id,
          conteudo: `O Recruta encerrou sua missão e marchou para o Dia ${completedDay}. Honra!`,
          tipo: 'missao_concluida',
          user_name: profile.nome.split(' ')[0],
          user_avatar: profile.avatar_url || '',
        },
      ]);
    } catch {
      // Não bloqueia conclusão caso mural falhe
    }

    return { ...profile, dia_atual: nextDay, ultimo_treino: today };
  },

  async undoTodayMission(profile: UserProfile): Promise<UserProfile> {
    const today = getTodayIsoDate();
    if (profile.ultimo_treino !== today) {
      throw new Error('Você só pode desfazer uma missão concluída na data de hoje.');
    }

    const prevDay = Math.max(1, profile.dia_atual - 1);

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === profile.id);
      if (idx !== -1) {
        db.profiles[idx] = {
          ...db.profiles[idx],
          dia_atual: prevDay,
          ultimo_treino: null,
        };
      }
      db.workoutLogs = db.workoutLogs.filter(
        (l) => !(l.user_id === profile.id && l.dia === prevDay),
      );
      writeLocalDb(db);
      return db.profiles[idx] ?? { ...profile, dia_atual: prevDay, ultimo_treino: null };
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    const { error } = await sb
      .from('profiles')
      .update({ dia_atual: prevDay, ultimo_treino: null })
      .eq('id', profile.id);
    if (error) throw error;

    saveLocalCachedLogs(
      profile.id,
      getLocalCachedLogs(profile.id).filter((l) => l.dia !== prevDay),
    );

    try {
      await sb.from('workout_logs').delete().eq('user_id', profile.id).eq('dia', prevDay);
    } catch {
      // ignora se tabela não existir
    }

    return { ...profile, dia_atual: prevDay, ultimo_treino: null };
  },

  async getWorkoutLogs(userId: string, diaAtual: number, nivel: NivelTreino | null): Promise<WorkoutLog[]> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return db.workoutLogs
        .filter((l) => l.user_id === userId)
        .sort((a, b) => a.dia - b.dia);
    }

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('workout_logs')
          .select('*')
          .eq('user_id', userId)
          .order('dia', { ascending: true });
        if (!error && data && data.length > 0) {
          saveLocalCachedLogs(userId, data as WorkoutLog[]);
          return data as WorkoutLog[];
        }
      } catch {
        // fallback abaixo
      }
    }

    const cached = getLocalCachedLogs(userId);
    if (cached.length > 0) return cached;

    // Reconstrói histórico básico até diaAtual - 1 caso o usuário venha do banco legado sem workout_logs
    const fallbackNivel = nivel ?? 'INICIANTE';
    return Array.from({ length: Math.max(0, diaAtual - 1) }, (_, idx) => {
      const d = idx + 1;
      const cycle = getTreinoDoDia(d);
      const wk =
        cycle === 'descanso'
          ? null
          : DEFAULT_WORKOUTS.find((w) => w.nivel === fallbackNivel && w.dia === cycle);
      return {
        id: `inferred-${d}`,
        user_id: userId,
        dia: d,
        nivel: fallbackNivel,
        titulo: cycle === 'descanso' ? 'Domingo de Recuperação' : wk?.titulo ?? `Missão #${d}`,
        completed_at: new Date().toISOString(),
      };
    });
  },

  async getAssessments(userId: string): Promise<TafAssessment[]> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return db.assessments
        .filter((a) => a.user_id === userId)
        .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
    }

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('taf_assessments')
          .select('*')
          .eq('user_id', userId)
          .order('recorded_at', { ascending: true });
        if (!error && data) {
          saveLocalCachedAssessments(userId, data as TafAssessment[]);
          return data as TafAssessment[];
        }
      } catch {
        // fallback cache local
      }
    }
    return getLocalCachedAssessments(userId);
  },

  async recordAssessment(
    userId: string,
    input: {
      dia_referencia: number;
      flexoes: number;
      abdominais: number;
      barra: number;
      corrida_min: number;
    },
  ): Promise<TafAssessment> {
    const flexPts = input.flexoes >= 25 ? 50 + (input.flexoes - 25) * 2 : input.flexoes * 2;
    const absPts = input.abdominais >= 30 ? 50 + (input.abdominais - 30) * 2 : input.abdominais * 1.5;
    const rs = (input.corrida_min || 15) * 60;
    const bs = 12.5 * 60;
    const runPts = rs <= bs ? 50 + Math.floor((bs - rs) / 30) * 5 : Math.max(0, 50 - (rs - bs) / 10);
    const barraPts = input.barra > 0 ? Math.min(80, input.barra * 8) : 0;
    const pontuacao = Math.floor(flexPts + absPts + runPts + barraPts);
    const aprovado = pontuacao >= 200;

    const item: TafAssessment = {
      id: `taf-${Date.now()}`,
      user_id: userId,
      ...input,
      pontuacao,
      aprovado,
      recorded_at: new Date().toISOString(),
    };

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      db.assessments.push(item);
      writeLocalDb(db);
      return item;
    }

    const cached = getLocalCachedAssessments(userId);
    saveLocalCachedAssessments(userId, [...cached, item]);

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data } = await sb
          .from('taf_assessments')
          .insert({
            user_id: userId,
            dia_referencia: input.dia_referencia,
            flexoes: input.flexoes,
            abdominais: input.abdominais,
            barra: input.barra,
            corrida_min: input.corrida_min,
            pontuacao,
            aprovado,
          })
          .select()
          .single();
        if (data) return data as TafAssessment;
      } catch {
        // fica salvo no cache local como fallback
      }
    }
    return item;
  },

  async updateProfile(
    profile: UserProfile,
    nome: string,
    avatarDataUrl?: string | null,
    nivel?: NivelTreino | null,
  ): Promise<UserProfile> {
    let finalAvatar = profile.avatar_url;

    if (this.getMode() === 'local') {
      if (avatarDataUrl) finalAvatar = avatarDataUrl;
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === profile.id);
      if (idx !== -1) {
        db.profiles[idx] = {
          ...db.profiles[idx],
          nome,
          avatar_url: finalAvatar,
          nivel: nivel ?? db.profiles[idx].nivel,
        };
        writeLocalDb(db);
        return db.profiles[idx];
      }
      return { ...profile, nome, avatar_url: finalAvatar };
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    if (avatarDataUrl) {
      const res = await fetch(avatarDataUrl);
      const blob = await res.blob();
      const fileName = `avatar_${profile.id}_${Date.now()}.jpg`;
      const { data: upData, error: upError } = await sb.storage
        .from('avatars')
        .upload(fileName, blob, { upsert: true });

      if (!upError && upData) {
        const { data: pub } = sb.storage.from('avatars').getPublicUrl(upData.path);
        finalAvatar = pub.publicUrl;
      }
    }

    const payload: Record<string, unknown> = { nome };
    if (finalAvatar !== profile.avatar_url) payload.avatar_url = finalAvatar;
    if (nivel) payload.nivel = nivel;

    const { error } = await sb.from('profiles').update(payload).eq('id', profile.id);
    if (error) throw error;

    return {
      ...profile,
      nome,
      avatar_url: finalAvatar,
      nivel: nivel ?? profile.nivel,
    };
  },

  async getFeedPosts(): Promise<FeedPost[]> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return [...db.feedPosts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 40);
    }

    const sb = getSupabaseClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from('feed_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (error || !data) return [];
    return data as FeedPost[];
  },

  async createFeedPost(profile: UserProfile, conteudo: string): Promise<void> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      db.feedPosts.unshift({
        id: `post-${Date.now()}`,
        user_id: profile.id,
        user_name: profile.nome.split(' ')[0],
        user_avatar: profile.avatar_url,
        conteudo,
        tipo: 'normal',
        curtidas: 0,
        created_at: new Date().toISOString(),
      });
      writeLocalDb(db);
      return;
    }

    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from('feed_posts').insert([
      {
        user_id: profile.id,
        user_name: profile.nome.split(' ')[0],
        user_avatar: profile.avatar_url || null,
        conteudo,
        tipo: 'normal',
      },
    ]);
    if (error) throw error;
  },

  async likeFeedPost(postId: string): Promise<number> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.feedPosts.findIndex((p) => p.id === postId);
      if (idx === -1) return 0;
      db.feedPosts[idx].curtidas = (db.feedPosts[idx].curtidas || 0) + 1;
      writeLocalDb(db);
      return db.feedPosts[idx].curtidas;
    }

    const sb = getSupabaseClient();
    if (!sb) return 0;

    // Tenta RPC atômica primeiro, cai no update tradicional se ainda não existir
    try {
      const { data: rpcCount, error: rpcErr } = await sb.rpc('increment_post_like', {
        p_post_id: postId,
      });
      if (!rpcErr && typeof rpcCount === 'number') return rpcCount;
    } catch {
      // fallback abaixo
    }

    const { data } = await sb.from('feed_posts').select('curtidas').eq('id', postId).single();
    const next = (data?.curtidas || 0) + 1;
    await sb.from('feed_posts').update({ curtidas: next }).eq('id', postId);
    return next;
  },

  async deleteFeedPost(postId: string): Promise<void> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      db.feedPosts = db.feedPosts.filter((p) => p.id !== postId);
      writeLocalDb(db);
      return;
    }

    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from('feed_posts').delete().eq('id', postId);
    if (error) throw error;
  },

  async getRanking(): Promise<RankEntry[]> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return [...db.profiles]
        .sort((a, b) => b.dia_atual - a.dia_atual)
        .slice(0, 50)
        .map((p) => ({
          id: p.id,
          nome: p.nome,
          dia_atual: p.dia_atual,
          avatar_url: p.avatar_url,
          nivel: p.nivel,
        }));
    }

    const sb = getSupabaseClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from('profiles')
      .select('id, nome, dia_atual, avatar_url, nivel')
      .order('dia_atual', { ascending: false })
      .limit(50);
    if (error || !data) return [];
    return data as RankEntry[];
  },

  // --- ADMIN ---
  async adminGetMetrics(): Promise<AdminMetrics> {
    const calcDaysAgo = (d: number) =>
      new Date(Date.now() - d * 86400000).toISOString().split('T')[0];
    const twoDaysAgo = calcDaysAgo(2);
    const fiveDaysAgo = calcDaysAgo(5);

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const total = db.profiles.length;
      const ativos = db.profiles.filter(
        (p) => p.ultimo_treino && p.ultimo_treino >= twoDaysAgo,
      ).length;
      const desertores = db.profiles
        .filter((p) => p.ultimo_treino && p.ultimo_treino <= fiveDaysAgo && p.dia_atual < 90)
        .map((p) => ({
          id: p.id,
          email: p.email,
          nome: p.nome,
          dia_atual: p.dia_atual,
          telefone: p.telefone,
        }));

      return { total, ativos, evasao: desertores.length, desertores };
    }

    const sb = getSupabaseClient();
    if (!sb) return { total: 0, ativos: 0, evasao: 0, desertores: [] };

    const [{ count: total }, { count: ativos }, { data: desertoresData }] = await Promise.all([
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('profiles').select('id', { count: 'exact', head: true }).gte('ultimo_treino', twoDaysAgo),
      sb
        .from('profiles')
        .select('id, email, nome, dia_atual, telefone')
        .lte('ultimo_treino', fiveDaysAgo)
        .lt('dia_atual', 90),
    ]);

    const desertores = (desertoresData ?? []) as AdminMetrics['desertores'];
    return {
      total: total ?? 0,
      ativos: ativos ?? 0,
      evasao: desertores.length,
      desertores,
    };
  },

  async adminSearchUsers(queryText: string): Promise<UserProfile[]> {
    const q = queryText.trim().toLowerCase();
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return db.profiles
        .filter(
          (p) =>
            !q ||
            p.email.toLowerCase().includes(q) ||
            p.nome.toLowerCase().includes(q),
        )
        .slice(0, 20);
    }

    const sb = getSupabaseClient();
    if (!sb) return [];

    let query = sb
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (q) {
      query = query.or(`email.ilike.%${q}%,nome.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as UserProfile[];
  },

  async adminUpdateUser(
    userId: string,
    patch: { dia_atual?: number; nivel?: NivelTreino; device_id?: string | null; avatar_url?: string | null },
  ): Promise<void> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === userId);
      if (idx !== -1) {
        db.profiles[idx] = { ...db.profiles[idx], ...patch };
        writeLocalDb(db);
      }
      return;
    }

    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from('profiles').update(patch).eq('id', userId);
    if (error) throw error;
  },

  async adminSaveWorkout(workout: Omit<Workout, 'id'> & { id?: string | number }): Promise<Workout> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.workouts.findIndex(
        (w) => w.id === workout.id || (w.nivel === workout.nivel && w.dia === workout.dia),
      );
      const saved: Workout = {
        ...workout,
        id: workout.id || `wk-${workout.nivel}-${workout.dia}`,
      };
      if (idx !== -1) db.workouts[idx] = saved;
      else db.workouts.push(saved);
      writeLocalDb(db);
      return saved;
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    if (workout.id) {
      const { data, error } = await sb
        .from('workouts')
        .update({
          titulo: workout.titulo,
          foco: workout.foco,
          aquecimento: workout.aquecimento,
          principal: workout.principal,
        })
        .eq('id', workout.id)
        .select()
        .single();
      if (error) throw error;
      return data as Workout;
    }

    const { data, error } = await sb
      .from('workouts')
      .upsert(workout, { onConflict: 'nivel,dia' })
      .select()
      .single();
    if (error) throw error;
    return data as Workout;
  },

  async adminLoadContent(dia: number): Promise<DailyContent> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      return (
        db.dailyContents.find((c) => c.dia === dia) ?? {
          dia,
          mindset_titulo: '',
          mindset_texto: '',
        }
      );
    }

    const sb = getSupabaseClient();
    if (!sb) return { dia, mindset_titulo: '', mindset_texto: '' };

    const { data } = await sb.from('daily_content').select('*').eq('dia', dia).single();
    return (
      (data as DailyContent | null) ?? {
        dia,
        mindset_titulo: '',
        mindset_texto: '',
      }
    );
  },

  async adminSaveContent(content: DailyContent): Promise<void> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.dailyContents.findIndex((c) => c.dia === content.dia);
      if (idx !== -1) db.dailyContents[idx] = content;
      else db.dailyContents.push(content);
      writeLocalDb(db);
      return;
    }

    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from('daily_content').upsert(content);
    if (error) throw error;
  },

  async adminCreateRecruit(input: {
    nome: string;
    email: string;
    password: string;
    nivel: NivelTreino;
  }): Promise<{ message: string }> {
    if (this.getMode() === 'local') {
      const db = readLocalDb();
      if (db.profiles.some((p) => p.email.toLowerCase() === input.email.toLowerCase())) {
        throw new Error('Esse e-mail já está cadastrado no banco local.');
      }
      db.profiles.unshift({
        id: `local-${Date.now()}`,
        email: input.email.trim(),
        nome: input.nome.trim(),
        nivel: input.nivel,
        dia_atual: 1,
        ultimo_treino: null,
        role: 'user',
        device_id: null,
        avatar_url: null,
        created_at: new Date().toISOString(),
      });
      writeLocalDb(db);
      return { message: `Recruta ${input.nome} cadastrado localmente!` };
    }

    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase não configurado.');

    // Chama Edge Function segura (admin-create-user) para não trocar a sessão do admin atual
    const { data, error } = await sb.functions.invoke('admin-create-user', {
      body: input,
    });

    if (error) {
      let detailed = error.message;
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        try {
          const body = (await ctx.json()) as { error?: string; message?: string };
          if (body?.error || body?.message) {
            detailed = body.error || body.message || detailed;
          }
        } catch {
          // ignora falha ao ler corpo JSON
        }
      }
      throw new Error(
        detailed ||
          'Erro ao criar usuário. Verifique se a Edge Function admin-create-user foi implantada no Supabase.',
      );
    }

    return { message: (data as { message?: string })?.message || 'Recruta cadastrado na nuvem!' };
  },

  async getCommanderNotice(): Promise<CommanderNotice | null> {
    const localKey = 'taf_commander_notice';
    if (this.getMode() === 'local') {
      try {
        const raw = localStorage.getItem(localKey);
        return raw ? (JSON.parse(raw) as CommanderNotice) : null;
      } catch {
        return null;
      }
    }

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('commander_notices')
          .select('*')
          .eq('id', 1)
          .single();
        if (!error && data) {
          localStorage.setItem(localKey, JSON.stringify(data));
          return data as CommanderNotice;
        }
      } catch {
        // fallback local caso tabela ainda nao exista
      }
    }

    try {
      const raw = localStorage.getItem(localKey);
      return raw ? (JSON.parse(raw) as CommanderNotice) : null;
    } catch {
      return null;
    }
  },

  async adminSaveCommanderNotice(notice: Omit<CommanderNotice, 'id'>): Promise<CommanderNotice> {
    const payload: CommanderNotice = {
      id: 1,
      title: notice.title.trim(),
      message: notice.message.trim(),
      active: notice.active,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem('taf_commander_notice', JSON.stringify(payload));

    if (this.getMode() === 'local') return payload;

    const sb = getSupabaseClient();
    if (!sb) return payload;

    const { data, error } = await sb
      .from('commander_notices')
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return (data as CommanderNotice) ?? payload;
  },

  async adminGetSalesLogs(): Promise<SalesWebhookLog[]> {
    if (this.getMode() === 'local') {
      return [
        {
          id: 'demo-sale-1',
          platform: 'hotmart',
          event_type: 'PURCHASE_APPROVED',
          customer_email: 'recruta.novo@exemplo.com',
          customer_name: 'Carlos Eduardo',
          status: 'approved',
          error_message: null,
          created_at: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: 'demo-sale-2',
          platform: 'kirvano',
          event_type: 'waiting_payment',
          customer_email: 'ana.silva@exemplo.com',
          customer_name: 'Ana Silva',
          status: 'waiting_payment',
          error_message: null,
          created_at: new Date(Date.now() - 10800000).toISOString(),
        },
      ];
    }

    const sb = getSupabaseClient();
    if (!sb) return [];

    try {
      const { data, error } = await sb
        .from('sales_webhook_logs')
        .select('id, platform, event_type, customer_email, customer_name, status, error_message, created_at')
        .order('created_at', { ascending: false })
        .limit(25);
      if (error || !data) return [];
      return data as SalesWebhookLog[];
    } catch {
      return [];
    }
  },

  async getMilestones(userId: string): Promise<ProgressMilestone[]> {
    const cacheKey = `taf_milestones_${userId}`;
    const readCached = (): ProgressMilestone[] => {
      try {
        const raw = localStorage.getItem(cacheKey);
        return raw ? (JSON.parse(raw) as ProgressMilestone[]) : [];
      } catch {
        return [];
      }
    };

    if (this.getMode() === 'local') {
      return readCached().sort((a, b) => a.milestone_day - b.milestone_day);
    }

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('progress_milestones')
          .select('*')
          .eq('user_id', userId)
          .order('milestone_day', { ascending: true });
        if (!error && data) {
          localStorage.setItem(cacheKey, JSON.stringify(data));
          return data as ProgressMilestone[];
        }
      } catch {
        // fallback cache local
      }
    }

    return readCached().sort((a, b) => a.milestone_day - b.milestone_day);
  },

  async saveMilestone(
    userId: string,
    input: {
      milestone_day: MilestoneDay;
      photoDataUrl?: string | null;
      existingPhotoUrl?: string | null;
      weight_kg?: number | null;
      note?: string | null;
    },
  ): Promise<ProgressMilestone> {
    const cacheKey = `taf_milestones_${userId}`;
    let finalPhoto = input.existingPhotoUrl ?? null;

    if (this.getMode() === 'local') {
      if (input.photoDataUrl) finalPhoto = input.photoDataUrl;
    } else {
      const sb = getSupabaseClient();
      if (sb && input.photoDataUrl) {
        try {
          const res = await fetch(input.photoDataUrl);
          const blob = await res.blob();
          const fileName = `milestone_${userId}_d${input.milestone_day}_${Date.now()}.jpg`;
          const { data: upData, error: upError } = await sb.storage
            .from('avatars')
            .upload(fileName, blob, { upsert: true });
          if (!upError && upData) {
            const { data: pub } = sb.storage.from('avatars').getPublicUrl(upData.path);
            finalPhoto = pub.publicUrl;
          }
        } catch {
          finalPhoto = input.photoDataUrl;
        }
      } else if (input.photoDataUrl) {
        finalPhoto = input.photoDataUrl;
      }
    }

    const item: ProgressMilestone = {
      id: `ms-${userId}-${input.milestone_day}`,
      user_id: userId,
      milestone_day: input.milestone_day,
      photo_url: finalPhoto,
      weight_kg: input.weight_kg ?? null,
      note: input.note?.trim() || null,
      recorded_at: new Date().toISOString(),
    };

    try {
      const raw = localStorage.getItem(cacheKey);
      const list = raw ? (JSON.parse(raw) as ProgressMilestone[]) : [];
      const next = [...list.filter((m) => m.milestone_day !== input.milestone_day), item].sort(
        (a, b) => a.milestone_day - b.milestone_day,
      );
      localStorage.setItem(cacheKey, JSON.stringify(next));
    } catch {
      // ignora erro de quota
    }

    if (this.getMode() !== 'local') {
      const sb = getSupabaseClient();
      if (sb) {
        try {
          const { data } = await sb
            .from('progress_milestones')
            .upsert(
              {
                user_id: userId,
                milestone_day: input.milestone_day,
                photo_url: finalPhoto,
                weight_kg: input.weight_kg ?? null,
                note: input.note?.trim() || null,
                recorded_at: item.recorded_at,
              },
              { onConflict: 'user_id,milestone_day' },
            )
            .select()
            .single();
          if (data) return data as ProgressMilestone;
        } catch {
          // ja salvo no cache local
        }
      }
    }

    return item;
  },

  async updateExamGoal(
    profile: UserProfile,
    examName: string | null,
    examDate: string | null,
  ): Promise<UserProfile> {
    const cleanName = examName?.trim() || null;
    const cleanDate = examDate?.trim() || null;

    localStorage.setItem(
      `taf_exam_goal_${profile.id}`,
      JSON.stringify({ exam_name: cleanName, exam_date: cleanDate }),
    );

    if (this.getMode() === 'local') {
      const db = readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === profile.id);
      if (idx !== -1) {
        db.profiles[idx] = {
          ...db.profiles[idx],
          exam_name: cleanName,
          exam_date: cleanDate,
        };
        writeLocalDb(db);
        return db.profiles[idx];
      }
      return { ...profile, exam_name: cleanName, exam_date: cleanDate };
    }

    const sb = getSupabaseClient();
    if (sb) {
      try {
        await sb
          .from('profiles')
          .update({ exam_name: cleanName, exam_date: cleanDate })
          .eq('id', profile.id);
      } catch {
        // fallback ja salvo no localStorage
      }
    }

    return { ...profile, exam_name: cleanName, exam_date: cleanDate };
  },
};
