import { EXERCISE_GUIDE } from '../data/exercises';
import type { NivelTreino, TafAssessment, UserProfile, WorkoutLog } from '../types/taf';

export interface MilitaryRank {
  label: string;
  colorClass: string;
  badgeStyle: string;
  nextAt?: number;
}

export function getMilitaryRank(diaAtual: number): MilitaryRank {
  if (diaAtual >= 76) {
    return {
      label: 'COMANDANTE',
      colorClass: 'text-rose-400',
      badgeStyle: 'border-rose-500/40 bg-rose-500/15 text-rose-400',
    };
  }
  if (diaAtual >= 46) {
    return {
      label: 'SARGENTO',
      colorClass: 'text-blue-400',
      badgeStyle: 'border-blue-500/40 bg-blue-500/15 text-blue-400',
      nextAt: 76,
    };
  }
  if (diaAtual >= 22) {
    return {
      label: 'CABO',
      colorClass: 'text-emerald-400',
      badgeStyle: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400',
      nextAt: 46,
    };
  }
  if (diaAtual >= 8) {
    return {
      label: 'SOLDADO',
      colorClass: 'text-sky-400',
      badgeStyle: 'border-sky-500/40 bg-sky-500/15 text-sky-400',
      nextAt: 22,
    };
  }
  return {
    label: 'RECRUTA',
    colorClass: 'text-slate-400',
    badgeStyle: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
    nextAt: 8,
  };
}

export function getTreinoDoDia(diaAtual: number): number | 'descanso' {
  const diaNoCiclo = ((diaAtual - 1) % 7) + 1;
  if (diaNoCiclo === 7) return 'descanso';
  return diaNoCiclo;
}

export function getPhaseInfo(dia: number): { name: string; color: string } {
  if (dia <= 30) return { name: 'Fase 1: Fundacao', color: 'text-sky-400' };
  if (dia <= 60) return { name: 'Fase 2: Consolidacao', color: 'text-amber-400' };
  return { name: 'Fase 3: Elite / Edital', color: 'text-emerald-400' };
}

export function classifyOnboardingLevel(run1KmMin: number, pushups: number, abs: number): NivelTreino {
  if (pushups > 35 && abs > 45 && run1KmMin <= 4.5) return 'AVANCADO';
  if (pushups >= 20 && abs >= 30 && run1KmMin <= 6.5) return 'INTERMEDIARIO';
  return 'INICIANTE';
}

export type EditalId = 'geral' | 'pm' | 'pf' | 'prf' | 'bombeiros';
export type SexoPerfil = 'M' | 'F';

export interface EditalTarget {
  id: EditalId;
  label: string;
  description: string;
  targets: Record<
    SexoPerfil,
    {
      flexoes: number;
      abdominais: number;
      barra: number;
      corridaMaxMin: number;
    }
  >;
}

export const EDITAL_PRESETS: EditalTarget[] = [
  {
    id: 'geral',
    label: 'Protocolo Geral TAF',
    description: 'Referencia base para editais policiais e militares',
    targets: {
      M: { flexoes: 25, abdominais: 35, barra: 5, corridaMaxMin: 11.5 },
      F: { flexoes: 18, abdominais: 28, barra: 2, corridaMaxMin: 13.0 },
    },
  },
  {
    id: 'pm',
    label: 'Policia Militar (PM)',
    description: 'Base comum de editais estaduais da PM',
    targets: {
      M: { flexoes: 28, abdominais: 38, barra: 6, corridaMaxMin: 11.0 },
      F: { flexoes: 20, abdominais: 32, barra: 2, corridaMaxMin: 12.5 },
    },
  },
  {
    id: 'pf',
    label: 'Policia Federal (PF)',
    description: 'Referencia de alta exigencia para carreira federal',
    targets: {
      M: { flexoes: 30, abdominais: 42, barra: 8, corridaMaxMin: 10.5 },
      F: { flexoes: 22, abdominais: 35, barra: 3, corridaMaxMin: 12.0 },
    },
  },
  {
    id: 'prf',
    label: 'Policia Rodoviaria (PRF)',
    description: 'Foco em resistencia aerobica e forca de membros superiores',
    targets: {
      M: { flexoes: 32, abdominais: 40, barra: 7, corridaMaxMin: 10.8 },
      F: { flexoes: 22, abdominais: 34, barra: 3, corridaMaxMin: 12.2 },
    },
  },
  {
    id: 'bombeiros',
    label: 'Corpo de Bombeiros',
    description: 'Exigencia elevada de barra, core e folego',
    targets: {
      M: { flexoes: 30, abdominais: 42, barra: 8, corridaMaxMin: 10.5 },
      F: { flexoes: 22, abdominais: 34, barra: 3, corridaMaxMin: 12.0 },
    },
  },
];

export interface TafScoreResult {
  points: number;
  approved: boolean;
  breakdown: {
    flexPts: number;
    absPts: number;
    barraPts: number;
    runPts: number;
  };
}

export function calculateTafScore(
  flex: number,
  abs: number,
  run2KmMin: number,
  barra = 0,
): TafScoreResult {
  const safeFlex = Math.max(0, flex);
  const safeAbs = Math.max(0, abs);
  const safeBarra = Math.max(0, barra);
  const safeRun = run2KmMin > 0 ? run2KmMin : 15;

  const flexPts = safeFlex >= 25 ? 50 + (safeFlex - 25) * 2 : safeFlex * 2;
  const absPts = safeAbs >= 30 ? 50 + (safeAbs - 30) * 2 : safeAbs * 1.5;

  const rs = safeRun * 60;
  const bs = 12.5 * 60;
  const runPts =
    rs <= bs ? 50 + Math.floor((bs - rs) / 30) * 5 : Math.max(0, 50 - (rs - bs) / 10);

  const barraPts = safeBarra > 0 ? Math.min(80, safeBarra * 8) : 0;
  const points = Math.floor(flexPts + absPts + runPts + barraPts);

  return {
    points,
    approved: points >= 200,
    breakdown: {
      flexPts: Math.floor(flexPts),
      absPts: Math.floor(absPts),
      barraPts: Math.floor(barraPts),
      runPts: Math.floor(runPts),
    },
  };
}

export function calculateStreak(logs: WorkoutLog[], ultimoTreino: string | null): number {
  if (!logs.length && !ultimoTreino) return 0;

  const uniqueDates = new Set(
    logs.map((l) => l.completed_at.split('T')[0]).filter(Boolean),
  );
  if (ultimoTreino) uniqueDates.add(ultimoTreino);

  const sorted = [...uniqueDates].sort((a, b) => b.localeCompare(a));
  if (sorted.length === 0) return 0;

  const today = getTodayIsoDate();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  if (sorted[0] !== today && sorted[0] !== yesterday) {
    return logs.length > 0 ? 1 : 0;
  }

  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T12:00:00Z`).getTime();
    const curr = new Date(`${sorted[i]}T12:00:00Z`).getTime();
    const diffDays = Math.round((prev - curr) / 86400000);
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export interface MedalItem {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  progressText: string;
  tier: 'bronze' | 'silver' | 'gold' | 'elite';
}

export function getUnlockedMedals(params: {
  profile: UserProfile;
  logs: WorkoutLog[];
  assessments: TafAssessment[];
  streak: number;
}): MedalItem[] {
  const { profile, logs, assessments, streak } = params;
  const completedDays = Math.max(logs.length, Math.max(0, profile.dia_atual - 1));
  const hasApprovedSim = assessments.some((a) => a.aprovado);
  const bestScore = assessments.reduce((max, a) => Math.max(max, a.pontuacao), 0);

  return [
    {
      id: 'first-step',
      title: 'Primeiro Passo',
      desc: 'Conclua sua primeira missao no protocolo',
      unlocked: completedDays >= 1,
      progressText: `${Math.min(1, completedDays)}/1 dia`,
      tier: 'bronze',
    },
    {
      id: 'week-fire',
      title: 'Chama Acesa',
      desc: 'Mantenha uma sequencia de 7 dias ativos',
      unlocked: streak >= 7 || completedDays >= 7,
      progressText: `${Math.min(7, Math.max(streak, completedDays))}/7 dias`,
      tier: 'bronze',
    },
    {
      id: 'sim-approved',
      title: 'Apto no Simulado',
      desc: 'Alcance 200+ pontos em um simulado TAF',
      unlocked: hasApprovedSim,
      progressText: `${Math.min(200, bestScore)}/200 pts`,
      tier: 'silver',
    },
    {
      id: 'day-30',
      title: 'Veterano da Base',
      desc: 'Complete os primeiros 30 dias do protocolo',
      unlocked: completedDays >= 30 || profile.dia_atual > 30,
      progressText: `${Math.min(30, completedDays)}/30 dias`,
      tier: 'silver',
    },
    {
      id: 'day-60',
      title: 'Tropa Blindada',
      desc: 'Chegue ao Dia 60 com disciplina de ferro',
      unlocked: completedDays >= 60 || profile.dia_atual > 60,
      progressText: `${Math.min(60, completedDays)}/60 dias`,
      tier: 'gold',
    },
    {
      id: 'day-90',
      title: 'Zero a Aprovacao',
      desc: 'Conclua o ciclo completo de 90 dias',
      unlocked: completedDays >= 90 || profile.dia_atual >= 90,
      progressText: `${Math.min(90, completedDays)}/90 dias`,
      tier: 'elite',
    },
  ];
}

export function matchExerciseGuide(exerciseText: string) {
  const baseName = exerciseText.split(':')[0].trim().toLowerCase();
  const key = Object.keys(EXERCISE_GUIDE).find((k) => baseName.includes(k.toLowerCase()));
  return key ? { key, ...EXERCISE_GUIDE[key] } : null;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

export function getAvatarFallback(name: string): string {
  const initials = (name || 'R')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return initials || 'R';
}
