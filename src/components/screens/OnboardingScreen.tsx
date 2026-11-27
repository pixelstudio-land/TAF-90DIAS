import { useState, type FormEvent } from 'react';
import { ArrowRight, Dumbbell, Flame, Timer } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { UserProfile } from '../../types/taf';
import { classifyOnboardingLevel } from '../../utils/score';

interface OnboardingScreenProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function OnboardingScreen({ profile, onComplete, onToast }: OnboardingScreenProps) {
  const [run, setRun] = useState('6.0');
  const [pushups, setPushups] = useState('20');
  const [abs, setAbs] = useState('30');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const runVal = parseFloat(run);
    const pushVal = parseInt(pushups, 10);
    const absVal = parseInt(abs, 10);

    if (!runVal || runVal <= 0) {
      onToast('error', 'Informe seu tempo de corrida de 1km em minutos.');
      return;
    }

    setSaving(true);
    try {
      const nivel = classifyOnboardingLevel(runVal, pushVal || 0, absVal || 0);
      const updated = await dataService.saveOnboarding(profile.id, nivel, {
        run1KmMin: runVal,
        pushups: pushVal || 0,
        abs: absVal || 0,
      });
      onToast('success', `Protocolo gerado! Você entrou no nível ${nivel}.`);
      onComplete(updated);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao salvar avaliação.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md tactical-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-blue-500/15 text-blue-400 border border-blue-500/30">
            Etapa Única
          </span>
          <h2 className="font-heading text-3xl tracking-wide uppercase">Avaliação Inicial</h2>
          <p className="text-sm text-slate-400">
            Essas marcas definem seu nível de treino e criam o ponto de partida nos seus gráficos de evolução.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-1.5">
              <Timer className="w-4 h-4 text-blue-400" /> Corrida 1km (Minutos)
            </label>
            <input
              type="number"
              step="0.1"
              min="2"
              max="20"
              value={run}
              onChange={(e) => setRun(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-1.5">
              <Dumbbell className="w-4 h-4 text-emerald-400" /> Flexões (Máx em 1 min)
            </label>
            <input
              type="number"
              min="0"
              max="150"
              value={pushups}
              onChange={(e) => setPushups(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-1.5">
              <Flame className="w-4 h-4 text-amber-400" /> Abdominais (Máx em 1 min)
            </label>
            <input
              type="number"
              min="0"
              max="150"
              value={abs}
              onChange={(e) => setAbs(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-heading text-base tracking-widest uppercase font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Gerando Missão...' : 'Gerar Minha Missão'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
