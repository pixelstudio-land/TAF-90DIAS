import { useState, type ChangeEvent } from 'react';
import { Camera, Columns2, Scale, Sparkles, X } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { MilestoneDay, ProgressMilestone } from '../../types/taf';

interface MilestoneCompareProps {
  userId: string;
  milestones: ProgressMilestone[];
  onUpdated: (items: ProgressMilestone[]) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const DAYS: MilestoneDay[] = [1, 30, 60, 90];

export function MilestoneCompare({
  userId,
  milestones,
  onUpdated,
  onToast,
}: MilestoneCompareProps) {
  const [editingDay, setEditingDay] = useState<MilestoneDay | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [compareLeft, setCompareLeft] = useState<MilestoneDay>(1);
  const [compareRight, setCompareRight] = useState<MilestoneDay>(90);

  const byDay = new Map<MilestoneDay, ProgressMilestone>();
  milestones.forEach((m) => byDay.set(m.milestone_day, m));

  const openEditor = (day: MilestoneDay) => {
    const existing = byDay.get(day);
    setEditingDay(day);
    setPhotoPreview(existing?.photo_url ?? null);
    setWeight(existing?.weight_kg ? String(existing.weight_kg) : '');
    setNote(existing?.note ?? '');
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 640;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        setPhotoPreview(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(ev.target?.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!editingDay) return;
    setSaving(true);
    try {
      const existing = byDay.get(editingDay);
      const isNewDataUrl = Boolean(photoPreview && photoPreview.startsWith('data:'));
      const saved = await dataService.saveMilestone(userId, {
        milestone_day: editingDay,
        photoDataUrl: isNewDataUrl ? photoPreview : null,
        existingPhotoUrl: !isNewDataUrl ? existing?.photo_url ?? null : null,
        weight_kg: weight ? parseFloat(weight) : null,
        note: note || null,
      });
      const next = [...milestones.filter((m) => m.milestone_day !== editingDay), saved].sort(
        (a, b) => a.milestone_day - b.milestone_day,
      );
      onUpdated(next);
      setEditingDay(null);
      onToast('success', `Marco do Dia ${editingDay} salvo!`);
    } catch {
      onToast('error', 'Nao foi possivel salvar o marco agora.');
    } finally {
      setSaving(false);
    }
  };

  const leftItem = byDay.get(compareLeft);
  const rightItem = byDay.get(compareRight);

  return (
    <div className="tactical-solid rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-heading text-lg uppercase tracking-wide flex items-center gap-2">
            <Columns2 className="w-5 h-5 text-cyan-400" />
            Comparativo de Evolucao (Dia 1 ao 90)
          </h4>
          <p className="text-xs text-slate-400">
            Registre fotos e peso corporal nos marcos principais para visualizar sua transformacao
          </p>
        </div>
      </div>

      {/* 4 Cards dos Marcos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {DAYS.map((day) => {
          const item = byDay.get(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => openEditor(day)}
              className="tactical-subcard rounded-2xl overflow-hidden text-left hover:border-blue-500/50 transition cursor-pointer flex flex-col"
            >
              <div className="aspect-[3/4] w-full bg-slate-800/40 relative flex items-center justify-center overflow-hidden">
                {item?.photo_url ? (
                  <img
                    src={item.photo_url}
                    alt={`Dia ${day}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-3 space-y-1.5">
                    <Camera className="w-6 h-6 text-slate-400 mx-auto" />
                    <span className="text-[11px] text-slate-400 block">Adicionar foto</span>
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-blue-600 text-white font-heading text-xs font-bold">
                  DIA {day}
                </span>
              </div>
              <div className="p-2.5 space-y-0.5">
                <p className="text-xs font-bold flex items-center gap-1">
                  <Scale className="w-3 h-3 text-cyan-400" />
                  {item?.weight_kg ? `${item.weight_kg} kg` : 'Sem peso'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {item?.note || 'Toque para registrar'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Comparador Lado a Lado */}
      {milestones.length >= 2 && (
        <div className="tactical-subcard rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Comparacao Lado a Lado
            </span>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={compareLeft}
                onChange={(e) => setCompareLeft(Number(e.target.value) as MilestoneDay)}
                className="px-2.5 py-1 rounded-lg tactical-input text-xs font-semibold"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    Dia {d}
                  </option>
                ))}
              </select>
              <span className="text-slate-400 font-bold">vs</span>
              <select
                value={compareRight}
                onChange={(e) => setCompareRight(Number(e.target.value) as MilestoneDay)}
                className="px-2.5 py-1 rounded-lg tactical-input text-xs font-semibold"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    Dia {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { day: compareLeft, item: leftItem },
              { day: compareRight, item: rightItem },
            ].map(({ day, item }, idx) => (
              <div key={idx} className="rounded-xl overflow-hidden border border-slate-700/40">
                <div className="aspect-[3/4] bg-slate-800/40 flex items-center justify-center relative">
                  {item?.photo_url ? (
                    <img
                      src={item.photo_url}
                      alt={`Comparativo Dia ${day}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Sem foto no Dia {day}</span>
                  )}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[11px] font-bold">
                    Dia {day} {item?.weight_kg ? `(${item.weight_kg} kg)` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de Registro de Marco */}
      {editingDay !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="tactical-solid rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-heading text-xl uppercase">Registrar Marco: Dia {editingDay}</h4>
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="w-8 h-8 rounded-full tactical-subcard flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-40 aspect-[3/4] rounded-2xl tactical-subcard overflow-hidden flex items-center justify-center">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt={`Preview Dia ${editingDay}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-8 h-8 text-slate-400" />
                )}
              </div>
              <label className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer">
                Escolher Foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Peso Corporal (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Ex: 76.5"
                  className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Observacao do Marco
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex: Mais folego e cintura mais firme"
                  className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar Marco'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
