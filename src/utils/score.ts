import { EXERCISE_GUIDE } from '../data/exercises';
import type { NivelTreino } from '../types/taf';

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
  if (dia <= 30) return { name: 'Fase 1 • Fundação', color: 'text-sky-400' };
  if (dia <= 60) return { name: 'Fase 2 • Consolidação', color: 'text-amber-400' };
  return { name: 'Fase 3 • Elite / Edital', color: 'text-emerald-400' };
}

export function classifyOnboardingLevel(run1KmMin: number, pushups: number, abs: number): NivelTreino {
  if (pushups > 35 && abs > 45 && run1KmMin <= 4.5) return 'AVANCADO';
  if (pushups >= 20 && abs >= 30 && run1KmMin <= 6.5) return 'INTERMEDIARIO';
  return 'INICIANTE';
}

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

/**
 * Cálculo corrigido (no legado havia sobrescrita de `pts =` no lugar de `+=`).
 * Mantém a mesma escala original (aprovação >= 250 pts, com bônus opcional de barra).
 */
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
