import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, CloudUpload, Download, KeyRound, RotateCcw, Upload } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { dataService } from '../../services/dataService';
import type {
  DataMode,
  NivelTreino,
  ProgressMilestone,
  TafAssessment,
  UserProfile,
  WorkoutLog,
} from '../../types/taf';
import { calculateStreak, getMilitaryRank, getUnlockedMedals } from '../../utils/score';
import { EvolutionChart } from '../charts/EvolutionChart';
import { MedalsShowcase } from '../profile/MedalsShowcase';
import { MilestoneCompare } from '../profile/MilestoneCompare';
import { Avatar } from '../ui/Avatar';

interface ProfileViewProps {
  profile: UserProfile;
  mode: DataMode;
  onProfileUpdate: (p: UserProfile) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function ProfileView({
  profile,
  mode,
  onProfileUpdate,
  onToast,
}: ProfileViewProps) {
  const [nome, setNome] = useState(profile.nome);
  const [nivel, setNivel] = useState<NivelTreino>(profile.nivel ?? 'INICIANTE');
  const [tempAvatar, setTempAvatar] = useState<string | null>(null);
  const [assessments, setAssessments] = useState<TafAssessment[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [milestones, setMilestones] = useState<ProgressMilestone[]>([]);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    setNome(profile.nome);
    setNivel(profile.nivel ?? 'INICIANTE');
    Promise.all([
      dataService.getAssessments(profile.id),
      dataService.getWorkoutLogs(profile.id, profile.dia_atual, profile.nivel),
      dataService.getMilestones(profile.id),
    ]).then(([a, l, m]) => {
      setAssessments(a);
      setLogs(l);
      setMilestones(m);
    });
  }, [profile]);

  const streak = useMemo(
    () => calculateStreak(logs, profile.ultimo_treino),
    [logs, profile.ultimo_treino],
  );

  const medals = useMemo(
    () => getUnlockedMedals({ profile, logs, assessments, streak }),
    [profile, logs, assessments, streak],
  );

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = 180;
        canvas.height = 180;
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        ctx.drawImage(img, sx, sy, size, size, 0, 0, 180, 180);
        setTempAvatar(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = String(ev.target?.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      onToast('error', 'O Nome de Guerra nao pode ficar em branco.');
      return;
    }

    setSaving(true);
    try {
      const updated = await dataService.updateProfile(profile, nome.trim(), tempAvatar, nivel);
      setTempAvatar(null);
      onProfileUpdate(updated);
      onToast('success', 'Identidade Militar atualizada!');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = () => {
    const fresh = dataService.resetLocalDemo();
    onProfileUpdate(fresh);
    onToast('info', 'Dados locais restaurados para o estado inicial.');
  };

  const handleChangePassword = async () => {
    if (newPassword.trim().length < 6) {
      onToast('error', 'A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) return;
    setSavingPass(true);
    const { error } = await sb.auth.updateUser({ password: newPassword.trim() });
    setSavingPass(false);
    if (error) {
      onToast('error', error.message || 'Erro ao alterar senha.');
      return;
    }
    setNewPassword('');
    onToast('success', 'Senha atualizada com sucesso!');
  };

  const handleExportBackup = () => {
    const json = dataService.exportLocalBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `protocolo-taf-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', 'Backup exportado com sucesso!');
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = dataService.importLocalBackup(String(reader.result ?? ''));
        onProfileUpdate(restored);
        onToast('success', 'Backup restaurado neste navegador!');
      } catch (err) {
        onToast('error', err instanceof Error ? err.message : 'Arquivo invalido.');
      }
    };
    reader.readAsText(file);
  };

  const rank = getMilitaryRank(profile.dia_atual);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Identidade Militar */}
        <form onSubmit={handleSave} className="tactical-solid rounded-2xl p-6 space-y-5 text-center h-fit">
          <div className="flex flex-col items-center gap-3">
            <Avatar src={tempAvatar || profile.avatar_url} name={nome} size="lg" />
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase tracking-wider ${rank.badgeStyle}`}
            >
              {rank.label} • Dia {profile.dia_atual}
            </span>

            <label className="px-4 py-2 rounded-full bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
              <Camera className="w-3.5 h-3.5" /> Alterar Foto
              <input
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-3 text-left">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Nome de Guerra
              </label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Nivel do Protocolo
              </label>
              <select
                value={nivel}
                onChange={(e) => setNivel(e.target.value as NivelTreino)}
                className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none focus:border-blue-500"
              >
                <option value="INICIANTE">INICIANTE</option>
                <option value="INTERMEDIARIO">INTERMEDIARIO</option>
                <option value="AVANCADO">AVANCADO</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-heading tracking-wider uppercase text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Gravar Alteracoes'}
          </button>

          {mode === 'supabase' && (
            <div className="pt-3 border-t border-slate-800 space-y-2 text-left">
              <label className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-blue-400" /> Alterar Senha
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nova senha (min. 6)"
                  className="flex-1 px-3 py-2 rounded-xl tactical-input text-xs outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={savingPass}
                  onClick={handleChangePassword}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingPass ? '...' : 'Trocar'}
                </button>
              </div>
            </div>
          )}

          {mode === 'local' && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="py-2 px-3 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar
                </button>
                <label className="py-2 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Importar
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={handleResetDemo}
                className="w-full py-2 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restaurar Dados Iniciais
              </button>
            </div>
          )}
        </form>

        {/* Graficos e Historico de Avaliacoes */}
        <div className="lg:col-span-2 space-y-5">
          <MedalsShowcase medals={medals} streak={streak} />
          <EvolutionChart assessments={assessments} />
          <MilestoneCompare
            userId={profile.id}
            milestones={milestones}
            onUpdated={setMilestones}
            onToast={onToast}
          />

          {assessments.length > 0 && (
            <div className="tactical-solid rounded-2xl p-5 space-y-3">
              <h4 className="font-heading text-base uppercase">Avaliacoes Registradas</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-400 border-b border-slate-800 uppercase">
                    <tr>
                      <th className="py-2 pr-3">Marco</th>
                      <th className="py-2 pr-3">Flexoes</th>
                      <th className="py-2 pr-3">Abs</th>
                      <th className="py-2 pr-3">Barra</th>
                      <th className="py-2 pr-3">Corrida 2km</th>
                      <th className="py-2">Nota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {[...assessments].reverse().map((a) => (
                      <tr key={a.id}>
                        <td className="py-2.5 pr-3 font-semibold">Dia {a.dia_referencia}</td>
                        <td className="py-2.5 pr-3">{a.flexoes}</td>
                        <td className="py-2.5 pr-3">{a.abdominais}</td>
                        <td className="py-2.5 pr-3">{a.barra}</td>
                        <td className="py-2.5 pr-3">{a.corrida_min} min</td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              a.aprovado
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {a.pontuacao} pts
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
