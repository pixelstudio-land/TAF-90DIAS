import { Award, CheckCircle2, Flame, Lock, Shield, Star, Trophy } from 'lucide-react';
import type { MedalItem } from '../../utils/score';

interface MedalsShowcaseProps {
  medals: MedalItem[];
  streak: number;
}

const TIER_STYLES: Record<MedalItem['tier'], { badge: string; iconWrap: string }> = {
  bronze: {
    badge: 'border-amber-600/40 bg-amber-500/10 text-amber-500',
    iconWrap: 'from-amber-600 to-orange-500',
  },
  silver: {
    badge: 'border-sky-500/40 bg-sky-500/10 text-sky-400',
    iconWrap: 'from-slate-400 to-sky-500',
  },
  gold: {
    badge: 'border-yellow-500/50 bg-yellow-500/15 text-yellow-400',
    iconWrap: 'from-yellow-500 to-amber-500',
  },
  elite: {
    badge: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400',
    iconWrap: 'from-emerald-500 to-cyan-500',
  },
};

function getMedalIcon(id: string) {
  if (id === 'week-fire') return Flame;
  if (id === 'sim-approved') return Trophy;
  if (id === 'day-90') return Star;
  if (id === 'day-60') return Shield;
  return Award;
}

export function MedalsShowcase({ medals, streak }: MedalsShowcaseProps) {
  const unlockedCount = medals.filter((m) => m.unlocked).length;

  return (
    <div className="tactical-solid rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-heading text-lg uppercase tracking-wide">
            Condecoracoes e Sequencia
          </h4>
          <p className="text-xs text-slate-400">
            {unlockedCount} de {medals.length} medalhas desbloqueadas
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-400" />
          <div className="leading-none">
            <span className="font-heading text-lg font-bold text-amber-400">{streak}</span>
            <span className="text-[11px] font-semibold text-slate-400 ml-1.5">
              {streak === 1 ? 'dia seguido' : 'dias seguidos'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {medals.map((medal) => {
          const Icon = getMedalIcon(medal.id);
          const style = TIER_STYLES[medal.tier];

          return (
            <div
              key={medal.id}
              className={`rounded-2xl p-4 border transition flex items-start gap-3.5 ${
                medal.unlocked
                  ? `${style.badge} shadow-sm`
                  : 'tactical-subcard opacity-65'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center text-white shadow ${
                  medal.unlocked
                    ? `bg-gradient-to-br ${style.iconWrap}`
                    : 'bg-slate-700/60 text-slate-400'
                }`}
              >
                {medal.unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="font-heading text-sm uppercase tracking-wide font-bold truncate">
                    {medal.title}
                  </p>
                  {medal.unlocked && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-snug">{medal.desc}</p>
                <p className="text-[11px] font-semibold pt-0.5">{medal.progressText}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
