export type NivelTreino = 'INICIANTE' | 'INTERMEDIARIO' | 'AVANCADO';
export type UserRole = 'user' | 'admin';
export type DataMode = 'local' | 'supabase';

export interface UserProfile {
  id: string;
  email: string;
  nome: string;
  nivel: NivelTreino | null;
  dia_atual: number;
  ultimo_treino: string | null;
  role: UserRole;
  device_id: string | null;
  avatar_url: string | null;
  telefone?: string | null;
  exam_name?: string | null;
  exam_date?: string | null;
  created_at?: string;
}

export interface WarmupPhase {
  fase?: number;
  titulo: string;
  exercicios: string[];
}

export type WarmupItem = string | WarmupPhase;

export interface Workout {
  id: string | number;
  nivel: NivelTreino;
  dia: number;
  titulo: string;
  foco: string;
  aquecimento: WarmupItem[];
  principal: string[];
}

export interface DailyContent {
  dia: number;
  mindset_titulo: string;
  mindset_texto: string;
  nutricao_titulo?: string;
  nutricao_texto?: string;
}

export interface FeedPost {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  conteudo: string;
  tipo: 'normal' | 'missao_concluida';
  curtidas: number;
  created_at: string;
}

export interface RankEntry {
  id?: string;
  nome: string;
  dia_atual: number;
  avatar_url: string | null;
  nivel?: NivelTreino | null;
}

export interface WorkoutLog {
  id: string;
  user_id: string;
  dia: number;
  nivel: NivelTreino;
  titulo: string;
  duration_sec?: number | null;
  completed_at: string;
}

export interface TafAssessment {
  id: string;
  user_id: string;
  dia_referencia: number;
  flexoes: number;
  abdominais: number;
  barra: number;
  corrida_min: number;
  pontuacao: number;
  aprovado: boolean;
  recorded_at: string;
}

export interface AdminMetrics {
  total: number;
  ativos: number;
  evasao: number;
  desertores: Array<{
    id: string;
    email: string;
    nome: string;
    dia_atual: number;
    telefone?: string | null;
  }>;
}

export interface SalesWebhookLog {
  id: string;
  platform: string;
  event_type: string;
  customer_email: string | null;
  customer_name: string | null;
  status: string;
  error_message: string | null;
  created_at: string;
}

export interface CommanderNotice {
  id: number;
  title: string;
  message: string;
  active: boolean;
  updated_at?: string;
}

export type MilestoneDay = 1 | 30 | 60 | 90;

export interface ProgressMilestone {
  id: string;
  user_id: string;
  milestone_day: MilestoneDay;
  photo_url: string | null;
  weight_kg: number | null;
  note: string | null;
  recorded_at: string;
}

export type AppTab = 'mission' | 'calendar' | 'library' | 'community' | 'tools' | 'profile' | 'admin';
