import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  BedDouble,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Crosshair,
  Dumbbell,
  Flag,
  Flame,
  Megaphone,
  Pause,
  Play,
  Quote,
  RotateCw,
  Sparkles,
  Trophy,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { AppTab, CommanderNotice, UserProfile, Workout } from '../../types/taf';
import { playTimerDoneSound, playVictorySound, vibrate } from '../../utils/audio';
import {
  calculateStreak,
  getMilitaryRank,
  getPhaseInfo,
  getTodayIsoDate,
  getTreinoDoDia,
  matchExerciseGuide,
} from '../../utils/score';
import { ConfirmModal } from '../ui/ConfirmModal';

interface MissionViewProps {
  profile: UserProfile;
  onProfileUpdate: (p: UserProfile) => void;
  onNavigate: (tab: AppTab) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

function formatSeconds(secs: number) {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function MissionView({
  profile,
  onProfileUpdate,
  onNavigate,
  onToast,
}: MissionViewProps) {
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [quote, setQuote] = useState<{ title: string; text: string }>({
    title: 'Doutrina Diaria',
    text: 'A disciplina e a distancia entre o que voce tem e o que voce quer.',
  });
  const [commanderNotice, setCommanderNotice] = useState<CommanderNotice | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [workoutOpen, setWorkoutOpen] = useState(false);

  // Timers
  const [warmupSec, setWarmupSec] = useState(600);
  const [warmupRunning, setWarmupRunning] = useState(false);
  const [restSec, setRestSec] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Checklist e accordions
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [expandedEx, setExpandedEx] = useState<number | null>(null);
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);

  // Modais
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [confirmUndoOpen, setConfirmUndoOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Contagem Regressiva para a Prova TAF
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [examNameInput, setExamNameInput] = useState(profile.exam_name ?? '');
  const [examDateInput, setExamDateInput] = useState(profile.exam_date ?? '');
  const [savingExam, setSavingExam] = useState(false);

  const examDaysRemaining = profile.exam_date
    ? Math.ceil(
        (new Date(`${profile.exam_date}T12:00:00`).getTime() -
          new Date(`${getTodayIsoDate()}T12:00:00`).getTime()) /
          86400000,
      )
    : null;

  const today = getTodayIsoDate();
  const isCompletedToday = profile.ultimo_treino === today;
  const diaTreino = getTreinoDoDia(profile.dia_atual);
  const isRestDay = diaTreino === 'descanso';
  const rank = getMilitaryRank(profile.dia_atual);
  const phase = getPhaseInfo(profile.dia_atual);
  const progressPct = Math.min(100, Number(((profile.dia_atual / 90) * 100).toFixed(1)));

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      isRestDay
        ? Promise.resolve(null)
        : dataService.getWorkout(profile.nivel ?? 'INICIANTE', diaTreino),
      dataService.getDailyQuote(profile.dia_atual),
      dataService.getCommanderNotice(),
      dataService.getWorkoutLogs(profile.id, profile.dia_atual, profile.nivel),
    ])
      .then(([wk, qt, notice, logs]) => {
        if (!active) return;
        setWorkout(wk);
        setQuote(qt);
        setCommanderNotice(notice);
        setStreak(calculateStreak(logs, profile.ultimo_treino));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile.id, profile.dia_atual, profile.nivel, profile.ultimo_treino, diaTreino, isRestDay]);

  // Timer do aquecimento
  useEffect(() => {
    if (!warmupRunning) return;
    const id = window.setInterval(() => {
      setWarmupSec((prev) => {
        if (prev <= 1) {
          setWarmupRunning(false);
          playTimerDoneSound();
          vibrate([200, 100, 200, 100, 400]);
          onToast('success', 'Aquecimento concluído! Hora da Missão Principal.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [warmupRunning, onToast]);

  // Timer de descanso rápido entre séries
  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          playTimerDoneSound();
          vibrate([180, 80, 180]);
          onToast('info', 'Descanso encerrado! Volte para a próxima série.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning, onToast]);

  const openWorkoutDrawer = () => {
    setWarmupRunning(false);
    setWarmupSec(600);
    setRestRunning(false);
    setRestSec(0);
    setCheckedItems({});
    setExpandedEx(null);
    setSessionStartMs(Date.now());
    setWorkoutOpen(true);
  };

  const startRest = (seconds: number) => {
    setRestSec(seconds);
    setRestRunning(true);
    vibrate(25);
  };

  const handleCompleteMission = async () => {
    setConfirmCompleteOpen(false);
    setSubmitting(true);
    try {
      const durationSec = sessionStartMs
        ? Math.max(60, Math.round((Date.now() - sessionStartMs) / 1000))
        : undefined;
      const title = isRestDay
        ? 'Domingo de Recuperação'
        : workout?.titulo || `Missão #${profile.dia_atual}`;

      const updated = await dataService.completeMission(profile, title, durationSec);
      vibrate([100, 50, 100]);
      playVictorySound();
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b', '#ffffff'],
      });
      setWorkoutOpen(false);
      onProfileUpdate(updated);
      onToast('success', `Missão concluída! Você avançou para o Dia ${updated.dia_atual}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao concluir missão.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndoMission = async () => {
    setConfirmUndoOpen(false);
    setSubmitting(true);
    try {
      const updated = await dataService.undoTodayMission(profile);
      setWorkoutOpen(false);
      onProfileUpdate(updated);
      onToast('info', `Missão de hoje desfeita. Você voltou para o Dia ${updated.dia_atual}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Não foi possível desfazer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Aviso Fixo do Comandante */}
      {commanderNotice?.active && !noticeDismissed && commanderNotice.message && (
        <div className="tactical-solid rounded-2xl p-4 border-l-4 border-l-amber-500 bg-amber-500/10 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <p className="font-heading text-sm uppercase tracking-wider text-amber-400 font-bold">
                {commanderNotice.title || 'Comunicado do Comandante'}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">
                {commanderNotice.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer shrink-0"
            aria-label="Fechar comunicado"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Barra de Progresso 90 Dias */}
      <div className="tactical-solid rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className={`text-xs font-bold uppercase tracking-wider ${phase.color}`}>
              {phase.name}
            </span>
            <h2 className="font-heading text-2xl uppercase tracking-wide mt-0.5">
              Dia {Math.min(90, profile.dia_atual)} de 90
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${rank.badgeStyle}`}
            >
              {rank.label}
            </span>
            {(streak > 0 || profile.ultimo_treino) && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> {Math.max(1, streak)}d sequencia
              </span>
            )}
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-slate-800/80 overflow-hidden border border-slate-700/50">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Nível: {profile.nivel ?? 'INICIANTE'}</span>
          <span>
            {progressPct}% concluído
            {rank.nextAt ? ` • Próxima patente no Dia ${rank.nextAt}` : ' • Patente Máxima!'}
          </span>
        </div>
      </div>

      {/* Contagem Regressiva para a Prova TAF */}
      <div className="tactical-solid rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-cyan-500">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
            {examDaysRemaining !== null ? (
              <Flag className="w-5 h-5" />
            ) : (
              <CalendarClock className="w-5 h-5" />
            )}
          </div>
          <div>
            {examDaysRemaining !== null ? (
              <>
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                  {profile.exam_name || 'Prova TAF'} •{' '}
                  {new Date(`${profile.exam_date}T12:00:00`).toLocaleDateString('pt-BR')}
                </p>
                <p className="font-heading text-xl sm:text-2xl uppercase tracking-wide">
                  {examDaysRemaining > 0
                    ? `Faltam ${examDaysRemaining} ${examDaysRemaining === 1 ? 'dia' : 'dias'} para a prova`
                    : examDaysRemaining === 0
                      ? 'Hoje e o dia da sua prova!'
                      : `Prova realizada ha ${Math.abs(examDaysRemaining)} dias`}
                </p>
              </>
            ) : (
              <>
                <p className="font-heading text-base uppercase tracking-wide">
                  Contagem Regressiva do Edital
                </p>
                <p className="text-xs text-slate-400">
                  Defina a data do seu TAF para acompanhar os dias restantes no painel
                </p>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setExamNameInput(profile.exam_name ?? '');
            setExamDateInput(profile.exam_date ?? '');
            setExamModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl tactical-subcard hover:border-cyan-500/50 text-xs font-bold uppercase tracking-wider cursor-pointer transition"
        >
          {profile.exam_date ? 'Editar Data' : 'Definir Data'}
        </button>
      </div>

      {/* Card Principal: Ordem do Dia */}
      <button
        type="button"
        onClick={openWorkoutDrawer}
        className={`w-full text-left tactical-solid rounded-2xl p-5 sm:p-6 border-l-4 transition hover:translate-y-[-1px] cursor-pointer relative overflow-hidden ${
          isCompletedToday
            ? 'border-l-emerald-500 bg-emerald-950/20'
            : isRestDay
              ? 'border-l-sky-500'
              : 'border-l-rose-500'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isCompletedToday
                    ? 'bg-emerald-400'
                    : isRestDay
                      ? 'bg-sky-400'
                      : 'bg-rose-500 animate-pulse'
                }`}
              />
              <span
                className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${
                  isCompletedToday
                    ? 'text-emerald-400'
                    : isRestDay
                      ? 'text-sky-400'
                      : 'text-rose-400'
                }`}
              >
                {isCompletedToday
                  ? 'Missão Concluída Hoje'
                  : isRestDay
                    ? 'Recuperação Programada'
                    : 'Ordem do Dia Pendente'}
              </span>
            </div>

            <h3 className="font-heading text-2xl sm:text-3xl uppercase tracking-wide">
              {loading
                ? 'Carregando missão...'
                : isRestDay
                  ? 'Domingo de Recuperação'
                  : workout?.titulo || `Missão #${profile.dia_atual}`}
            </h3>

            <p className="text-sm text-slate-400 flex items-center gap-2">
              {isCompletedToday ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Bom trabalho! Você pode revisar o treino ou voltar amanhã.
                </>
              ) : isRestDay ? (
                <>
                  <BedDouble className="w-4 h-4 text-sky-400 shrink-0" />
                  Hidratação, alongamento e registro de descanso.
                </>
              ) : (
                <>
                  <Crosshair className="w-4 h-4 text-blue-400 shrink-0" />
                  Foco: {workout?.foco || 'Preparação Geral TAF'}
                </>
              )}
            </p>
          </div>

          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <ChevronRight className="w-6 h-6" />
          </div>
        </div>
      </button>

      {/* Atalhos rápidos + Mindset do Dia */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="tactical-solid rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <Quote className="w-4 h-4" />
            {quote.title}
          </div>
          <p className="text-sm sm:text-base italic leading-relaxed text-slate-200">
            &ldquo;{quote.text}&rdquo;
          </p>
          <span className="text-[11px] text-slate-400">Doutrina do Dia {profile.dia_atual}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="tactical-solid rounded-2xl p-4 text-left hover:border-blue-500/40 transition cursor-pointer space-y-2"
          >
            <Sparkles className="w-5 h-5 text-blue-400" />
            <div>
              <p className="font-heading text-base uppercase">Calendário 90d</p>
              <p className="text-xs text-slate-400">Mapa de missões</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="tactical-solid rounded-2xl p-4 text-left hover:border-emerald-500/40 transition cursor-pointer space-y-2"
          >
            <Trophy className="w-5 h-5 text-emerald-400" />
            <div>
              <p className="font-heading text-base uppercase">Simulador TAF</p>
              <p className="text-xs text-slate-400">Calcular &amp; salvar</p>
            </div>
          </button>
        </div>
      </div>

      {/* Modal/Drawer Completo do Treino do Dia */}
      {workoutOpen && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          <div className="tactical-solid w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl border border-slate-700/60">
            <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Dia {profile.dia_atual} • {profile.nivel}
                </span>
                <h3 className="font-heading text-2xl uppercase">
                  {isRestDay ? 'Domingo de Recuperação' : workout?.titulo || 'Treino do Dia'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWarmupRunning(false);
                  setRestRunning(false);
                  setWorkoutOpen(false);
                }}
                className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Fechar treino"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isRestDay ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center mx-auto">
                  <BedDouble className="w-9 h-9" />
                </div>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  O guerreiro inteligente sabe que o corpo evolui na recuperação. Hoje a missão é
                  hidratação máxima, alongamento leve e sono reparador.
                </p>
              </div>
            ) : (
              <>
                {/* Fase 1: Aquecimento + Timer */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading text-base uppercase tracking-wider text-blue-400 flex items-center gap-2">
                      <Flame className="w-4 h-4" /> Fase 1: Aquecimento (10:00)
                    </h4>
                  </div>

                  <div className="rounded-2xl p-4 bg-slate-900/70 border border-blue-500/30 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-heading text-4xl font-bold tracking-wider">
                        {formatSeconds(warmupSec)}
                      </div>
                      <p className="text-xs text-slate-400">Cronômetro do aquecimento</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setWarmupRunning((r) => !r)}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {warmupRunning ? (
                          <>
                            <Pause className="w-4 h-4" /> Pausar
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" /> Iniciar
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWarmupRunning(false);
                          setWarmupSec(600);
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="Reiniciar aquecimento"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl p-4 bg-slate-900/50 border border-slate-700/50 space-y-2 text-sm text-slate-300">
                    {(workout?.aquecimento ?? []).map((item, idx) => {
                      if (typeof item === 'string') {
                        return (
                          <p key={idx} className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            {item}
                          </p>
                        );
                      }
                      return (
                        <div key={idx} className="space-y-1">
                          <p className="font-semibold text-blue-300 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" /> {item.titulo}
                          </p>
                          <ul className="pl-5 space-y-1 text-xs text-slate-400">
                            {item.exercicios.map((ex, i) => (
                              <li key={i}>- {ex}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Timer Rápido de Descanso entre Séries */}
                <div className="rounded-2xl p-4 bg-slate-900/60 border border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Descanso entre séries
                    </p>
                    <p className="font-heading text-2xl text-emerald-400">
                      {restSec > 0 ? formatSeconds(restSec) : 'Pronto'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[30, 45, 60, 90].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => startRest(s)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 hover:border-emerald-500/40 text-xs font-semibold cursor-pointer transition"
                      >
                        {s}s
                      </button>
                    ))}
                    {restRunning && (
                      <button
                        type="button"
                        onClick={() => {
                          setRestRunning(false);
                          setRestSec(0);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 text-xs cursor-pointer"
                      >
                        Zerar
                      </button>
                    )}
                  </div>
                </div>

                {/* Fase 2: Missão Principal */}
                <div className="space-y-3">
                  <h4 className="font-heading text-base uppercase tracking-wider text-rose-400 flex items-center gap-2">
                    <Dumbbell className="w-4 h-4" /> Fase 2: Missão Principal
                  </h4>

                  <div className="space-y-2.5">
                    {(workout?.principal ?? []).map((exText, idx) => {
                      const guide = matchExerciseGuide(exText);
                      const isExpanded = expandedEx === idx;
                      const isChecked = Boolean(checkedItems[idx]);

                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl border transition ${
                            isChecked
                              ? 'bg-emerald-950/25 border-emerald-500/40'
                              : 'bg-slate-900/60 border-slate-700/60'
                          }`}
                        >
                          <div className="p-3.5 flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                              }
                              className="w-5 h-5 accent-emerald-500 rounded cursor-pointer shrink-0"
                            />
                            <button
                              type="button"
                              onClick={() => setExpandedEx(isExpanded ? null : idx)}
                              className="flex-1 text-left flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span
                                className={`text-sm font-semibold ${
                                  isChecked ? 'line-through text-slate-400' : ''
                                }`}
                              >
                                {exText}
                              </span>
                              <span className="flex items-center gap-1.5 text-xs text-blue-400 shrink-0">
                                {guide?.panda_url && <Video className="w-3.5 h-3.5" />}
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </span>
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="px-4 pb-4 space-y-3 border-t border-slate-800 pt-3">
                              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border-l-2 border-cyan-400">
                                {guide?.desc ||
                                  'Execute o gesto técnico com amplitude total, controle de respiração e intensidade máxima.'}
                              </p>
                              {guide?.panda_url && (
                                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                                  <iframe
                                    src={guide.panda_url}
                                    title={exText}
                                    className="w-full h-full border-0"
                                    allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;"
                                    allowFullScreen
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Ações finais */}
            <div className="pt-2 space-y-3">
              {!isCompletedToday ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmCompleteOpen(true)}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-heading text-lg tracking-widest uppercase font-bold shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {submitting ? 'Registrando...' : 'Finalizar Treino do Dia'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmUndoOpen(true)}
                  className="w-full py-3 rounded-xl border border-slate-600/60 text-slate-300 hover:bg-slate-800/70 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" /> Desfazer conclusão de hoje
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmCompleteOpen}
        title="Confirmar Missão Cumprida"
        message="Tem certeza de que concluiu todas as séries com técnica limpa e entregou seu máximo hoje?"
        confirmLabel="Sim, Missão Cumprida!"
        onConfirm={handleCompleteMission}
        onCancel={() => setConfirmCompleteOpen(false)}
      />

      <ConfirmModal
        open={confirmUndoOpen}
        title="Desfazer Missão de Hoje"
        message="Isso recua seu progresso em 1 dia e deixa a missão de hoje pendente novamente."
        confirmLabel="Desfazer Registro"
        danger
        onConfirm={handleUndoMission}
        onCancel={() => setConfirmUndoOpen(false)}
      />

      {examModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="tactical-solid rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-heading text-xl uppercase">Data da Prova TAF</h4>
              <button
                type="button"
                onClick={() => setExamModalOpen(false)}
                className="w-8 h-8 rounded-full tactical-subcard flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Concurso / Edital
                </label>
                <input
                  type="text"
                  value={examNameInput}
                  onChange={(e) => setExamNameInput(e.target.value)}
                  placeholder="Ex: TAF PM-SP 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Data da Prova
                </label>
                <input
                  type="date"
                  value={examDateInput}
                  onChange={(e) => setExamDateInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              {profile.exam_date && (
                <button
                  type="button"
                  disabled={savingExam}
                  onClick={async () => {
                    setSavingExam(true);
                    const updated = await dataService.updateExamGoal(profile, null, null);
                    setSavingExam(false);
                    setExamModalOpen(false);
                    onProfileUpdate(updated);
                    onToast('info', 'Data da prova removida.');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-bold cursor-pointer"
                >
                  Limpar
                </button>
              )}
              <button
                type="button"
                disabled={savingExam}
                onClick={async () => {
                  if (!examDateInput) {
                    onToast('error', 'Escolha a data da prova.');
                    return;
                  }
                  setSavingExam(true);
                  const updated = await dataService.updateExamGoal(
                    profile,
                    examNameInput || 'Prova TAF',
                    examDateInput,
                  );
                  setSavingExam(false);
                  setExamModalOpen(false);
                  onProfileUpdate(updated);
                  onToast('success', 'Contagem regressiva atualizada!');
                }}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase cursor-pointer"
              >
                {savingExam ? 'Salvando...' : 'Salvar Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
