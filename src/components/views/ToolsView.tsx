import { useState } from 'react';
import { Calculator, CheckCircle2, Droplets, Headset, Save, Star, Utensils } from 'lucide-react';
import { APP_CONFIG } from '../../lib/supabase';
import { dataService } from '../../services/dataService';
import type { UserProfile } from '../../types/taf';
import { calculateTafScore, type TafScoreResult } from '../../utils/score';

interface ToolsViewProps {
  profile: UserProfile;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function ToolsView({ profile, onToast }: ToolsViewProps) {
  const [flex, setFlex] = useState('25');
  const [abs, setAbs] = useState('35');
  const [barra, setBarra] = useState('5');
  const [run, setRun] = useState('11.5');
  const [result, setResult] = useState<TafScoreResult | null>(null);
  const [saving, setSaving] = useState(false);

  const [weightKg, setWeightKg] = useState('78');
  const waterLiters = ((parseFloat(weightKg) || 0) * 0.045).toFixed(2);

  const handleCalculate = () => {
    const res = calculateTafScore(
      parseInt(flex, 10) || 0,
      parseInt(abs, 10) || 0,
      parseFloat(run) || 15,
      parseInt(barra, 10) || 0,
    );
    setResult(res);
  };

  const handleSaveAssessment = async () => {
    setSaving(true);
    try {
      await dataService.recordAssessment(profile.id, {
        dia_referencia: profile.dia_atual,
        flexoes: parseInt(flex, 10) || 0,
        abdominais: parseInt(abs, 10) || 0,
        barra: parseInt(barra, 10) || 0,
        corrida_min: parseFloat(run) || 15,
      });
      onToast('success', 'Simulado salvo no seu histórico! Confira o gráfico no Perfil.');
    } catch {
      onToast('error', 'Erro ao registrar simulado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Simulador TAF */}
        <div className="tactical-solid rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-xl uppercase">Simulador TAF</h3>
              <p className="text-xs text-slate-400">Calcule sua nota e salve na evolução</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Flexões (1 min)
              </label>
              <input
                type="number"
                value={flex}
                onChange={(e) => setFlex(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Abdominais (1 min)
              </label>
              <input
                type="number"
                value={abs}
                onChange={(e) => setAbs(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Barra Fixa (reps)
              </label>
              <input
                type="number"
                value={barra}
                onChange={(e) => setBarra(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Corrida 2km (min)
              </label>
              <input
                type="number"
                step="0.1"
                value={run}
                onChange={(e) => setRun(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCalculate}
              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-heading tracking-wider uppercase text-sm font-bold cursor-pointer"
            >
              Calcular Nota
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAssessment}
              className="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              Salvar
            </button>
          </div>

          {result && (
            <div
              className={`rounded-2xl p-4 border text-center space-y-2 ${result.approved
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-rose-500/10 border-rose-500/40'
                }`}
            >
              <p className="text-[11px] uppercase tracking-widest text-slate-400">
                Resultado Estimado
              </p>
              <p className="font-heading text-4xl font-bold">{result.points} PONTOS</p>
              <p
                className={`text-sm font-bold uppercase tracking-widest ${result.approved ? 'text-emerald-400' : 'text-rose-400'
                  }`}
              >
                {result.approved ? 'TAF APROVADO' : 'REPROVADO NA PISTA'}
              </p>
              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-700/40 text-[11px] text-slate-300">
                <span>Flex: {result.breakdown.flexPts}</span>
                <span>Abs: {result.breakdown.absPts}</span>
                <span>Barra: {result.breakdown.barraPts}</span>
                <span>Corr: {result.breakdown.runPts}</span>
              </div>
            </div>
          )}
        </div>

        {/* Manual de Nutrição & Hidratação */}
        <div className="space-y-4">
          <div className="tactical-solid rounded-2xl p-5 space-y-4 border-l-4 border-l-cyan-500">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-xl uppercase">Meta de Hidratação</h3>
                <p className="text-xs text-slate-400">Cálculo tático: Peso (kg) × 45ml</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                  Seu Peso (kg)
                </label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-cyan-500"
                />
              </div>
              <div className="px-5 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-center">
                <p className="font-heading text-2xl text-cyan-400">{waterLiters} L</p>
                <p className="text-[10px] uppercase text-slate-400">Por dia</p>
              </div>
            </div>
          </div>

          <div className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-rose-500">
            <div className="flex items-center gap-2 text-rose-400 font-heading text-lg uppercase">
              <Utensils className="w-5 h-5" /> Combustível de Treino
            </div>
            <div className="text-sm text-slate-300 space-y-2.5 leading-relaxed">
              <p>
                <strong className="text-white">Pré-Treino (40 min antes):</strong> Carboidrato rápido
                (1 Banana + Mel ou Doce de Leite).
              </p>
              <div className="h-px bg-slate-800" />
              <p>
                <strong className="text-white">Pós-Treino (Recuperação):</strong> Proteína alta +
                carboidrato complexo (Arroz + Feijão + Frango ou Iogurte Integral com Whey).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Suporte & Grupo VIP */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="tactical-solid rounded-2xl p-5 space-y-3 border border-emerald-500/30 bg-emerald-950/10">
          <div className="flex items-center gap-2.5">
            <Star className="w-5 h-5 text-amber-400" />
            <h4 className="font-heading text-lg uppercase">Grupo VIP do TAF</h4>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Respostas diretas do Mestre Ricardo
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Treinos extras e orientações de edital
            </li>
          </ul>
          {APP_CONFIG.vipGroupUrl ? (
            <a
              href={APP_CONFIG.vipGroupUrl}
              target="_blank"
              rel="noreferrer"
              className="block text-center py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider"
            >
              Entrar no Grupo VIP
            </a>
          ) : (
            <span className="block text-center py-2.5 rounded-xl bg-slate-800/80 text-slate-400 text-xs font-semibold">
              Em breve: Vagas liberadas no QG
            </span>
          )}
        </div>

        <div className="tactical-solid rounded-2xl p-5 flex flex-col justify-between gap-4 border-l-4 border-l-blue-500">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-blue-400 font-heading text-lg uppercase">
              <Headset className="w-5 h-5" /> Suporte Técnico Direto
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Problemas de acesso, troca de dispositivo ou dúvidas urgentes? Fale direto com nossa equipe.
            </p>
          </div>
          <a
            href={`https://wa.me/${APP_CONFIG.supportWhatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="block text-center py-2.5 rounded-xl border border-blue-500/50 text-blue-400 hover:bg-blue-500/10 text-xs font-bold uppercase tracking-wider"
          >
            Falar com Suporte no WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
