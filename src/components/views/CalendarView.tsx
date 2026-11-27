import { useEffect, useMemo, useState } from 'react';
import { BedDouble, CalendarDays, CheckCircle2, Clock, Flame, Lock, X } from 'lucide-react';
import { DEFAULT_WORKOUTS } from '../../data/exercises';
import { dataService } from '../../services/dataService';
import type { UserProfile, WorkoutLog } from '../../types/taf';
import { getPhaseInfo, getTreinoDoDia } from '../../utils/score';

interface CalendarViewProps {
  profile: UserProfile;
}

const PHASES = [
  { id: 1, label: 'Fase 1: Fundação (Dias 1 a 30)', start: 1, end: 30 },
  { id: 2, label: 'Fase 2: Consolidação (Dias 31 a 60)', start: 31, end: 60 },
  { id: 3, label: 'Fase 3: Elite / Edital (Dias 61 a 90)', start: 61, end: 90 },
];

export function CalendarView({ profile }: CalendarViewProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [phaseFilter, setPhaseFilter] = useState<number>(() =>
    profile.dia_atual <= 30 ? 1 : profile.dia_atual <= 60 ? 2 : 3,
  );

  useEffect(() => {
    dataService
      .getWorkoutLogs(profile.id, profile.dia_atual, profile.nivel)
      .then(setLogs);
  }, [profile.id, profile.dia_atual, profile.nivel]);

  const logsByDay = useMemo(() => {
    const map = new Map<number, WorkoutLog>();
    logs.forEach((l) => map.set(l.dia, l));
    return map;
  }, [logs]);

  const activePhase = PHASES.find((p) => p.id === phaseFilter) ?? PHASES[0];
  const completedCount = logs.length;
  const remainingCount = Math.max(0, 90 - completedCount);

  const selectedLog = selectedDay ? logsByDay.get(selectedDay) : undefined;
  const selectedCycle = selectedDay ? getTreinoDoDia(selectedDay) : null;
  const selectedWorkout =
    selectedDay && selectedCycle !== 'descanso' && selectedCycle !== null
      ? DEFAULT_WORKOUTS.find(
          (w) => w.nivel === (profile.nivel ?? 'INICIANTE') && w.dia === selectedCycle,
        )
      : null;

  return (
    <div className="space-y-5">
      {/* KPIs do Plano 90 Dias */}
      <div className="grid grid-cols-3 gap-3">
        <div className="tactical-solid rounded-2xl p-4 text-center">
          <p className="font-heading text-2xl sm:text-3xl text-emerald-400">{completedCount}</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            Concluídos
          </p>
        </div>
        <div className="tactical-solid rounded-2xl p-4 text-center">
          <p className="font-heading text-2xl sm:text-3xl text-blue-400">
            #{Math.min(90, profile.dia_atual)}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            Dia Atual
          </p>
        </div>
        <div className="tactical-solid rounded-2xl p-4 text-center">
          <p className="font-heading text-2xl sm:text-3xl text-amber-400">{remainingCount}</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            Restantes
          </p>
        </div>
      </div>

      {/* Seletor de Fase */}
      <div className="flex flex-wrap gap-2">
        {PHASES.map((ph) => (
          <button
            key={ph.id}
            type="button"
            onClick={() => setPhaseFilter(ph.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              phaseFilter === ph.id
                ? 'bg-blue-600 text-white shadow'
                : 'tactical-solid text-slate-400 hover:text-slate-200'
            }`}
          >
            {ph.label}
          </button>
        ))}
      </div>

      {/* Grade dos 30 dias da fase */}
      <div className="tactical-solid rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg uppercase flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-blue-400" />
            {activePhase.label}
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Feito
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-blue-500" /> Atual
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-sky-500/40" /> Descanso
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
          {Array.from(
            { length: activePhase.end - activePhase.start + 1 },
            (_, idx) => activePhase.start + idx,
          ).map((day) => {
            const log = logsByDay.get(day);
            const cycle = getTreinoDoDia(day);
            const isRest = cycle === 'descanso';
            const isCurrent = day === profile.dia_atual;
            const isDone = Boolean(log) || day < profile.dia_atual;
            const isFuture = day > profile.dia_atual;

            let cardStyle = 'bg-slate-900/50 border-slate-800 text-slate-400';
            if (isDone) {
              cardStyle = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
            } else if (isCurrent) {
              cardStyle =
                'bg-blue-600/25 border-blue-400 text-white ring-2 ring-blue-500/40';
            } else if (isRest) {
              cardStyle = 'bg-sky-500/10 border-sky-500/25 text-sky-300';
            }

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1 transition hover:scale-[1.03] cursor-pointer ${cardStyle}`}
              >
                <span className="font-heading text-lg leading-none">{day}</span>
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : isCurrent ? (
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                ) : isRest ? (
                  <BedDouble className="w-3.5 h-3.5 text-sky-400" />
                ) : isFuture ? (
                  <Lock className="w-3 h-3 opacity-50" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Histórico recente */}
      <div className="tactical-solid rounded-2xl p-5 space-y-3">
        <h4 className="font-heading text-lg uppercase">Histórico Recente de Missões</h4>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-400">
            Conclua sua primeira missão para começar o registro histórico.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {[...logs]
              .reverse()
              .slice(0, 15)
              .map((log) => (
                <div
                  key={log.id}
                  onClick={() => setSelectedDay(log.dia)}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-slate-700 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 font-heading font-bold flex items-center justify-center">
                      D{log.dia}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{log.titulo}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(log.completed_at).toLocaleDateString('pt-BR')} • {log.nivel}
                      </p>
                    </div>
                  </div>
                  {log.duration_sec ? (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {Math.round(log.duration_sec / 60)} min
                    </span>
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Modal de inspeção de dia */}
      {selectedDay !== null && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="tactical-solid rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-700/60">
            <div className="flex items-center justify-between">
              <div>
                <span className={`text-xs font-bold uppercase ${getPhaseInfo(selectedDay).color}`}>
                  {getPhaseInfo(selectedDay).name}
                </span>
                <h4 className="font-heading text-2xl uppercase">
                  Dia {selectedDay}:{' '}
                  {selectedCycle === 'descanso'
                    ? 'Domingo de Recuperação'
                    : selectedWorkout?.titulo || 'Treino Tático'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedLog && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Concluído em {new Date(selectedLog.completed_at).toLocaleDateString('pt-BR')}
                </span>
                {selectedLog.duration_sec ? (
                  <span>{Math.round(selectedLog.duration_sec / 60)} min</span>
                ) : null}
              </div>
            )}

            {selectedCycle === 'descanso' ? (
              <p className="text-sm text-slate-300 leading-relaxed">
                Dia reservado para regeneração muscular, hidratação intensa e alongamentos leves.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Foco: {selectedWorkout?.foco}
                </p>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {selectedWorkout?.principal.map((ex, i) => (
                    <li
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800"
                    >
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
