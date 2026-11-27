import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { TafAssessment } from '../../types/taf';

type MetricKey = 'pontuacao' | 'flexoes' | 'abdominais' | 'barra' | 'corrida_min';

const METRICS: Array<{
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  lowerIsBetter?: boolean;
}> = [
  { key: 'pontuacao', label: 'Nota TAF', unit: 'pts', color: '#3b82f6' },
  { key: 'flexoes', label: 'Flexões', unit: 'reps', color: '#10b981' },
  { key: 'abdominais', label: 'Abdominais', unit: 'reps', color: '#38bdf8' },
  { key: 'barra', label: 'Barra Fixa', unit: 'reps', color: '#f59e0b' },
  { key: 'corrida_min', label: 'Corrida 2km', unit: 'min', color: '#f43f5e', lowerIsBetter: true },
];

export function EvolutionChart({ assessments }: { assessments: TafAssessment[] }) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('pontuacao');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const meta = METRICS.find((m) => m.key === selectedMetric) ?? METRICS[0];

  const chartData = useMemo(() => {
    const points = assessments.map((a, idx) => ({
      label: `Dia ${a.dia_referencia || idx + 1}`,
      date: new Date(a.recorded_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      value: Number(a[selectedMetric] ?? 0),
    }));

    if (points.length === 0) return null;

    const values = points.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max(1, (max - min) * 0.2);
    const yMin = Math.max(0, min - pad);
    const yMax = max + pad;

    const width = 520;
    const height = 190;
    const marginX = 34;
    const marginY = 22;
    const plotW = width - marginX * 2;
    const plotH = height - marginY * 2;

    const coords = points.map((p, i) => {
      const x =
        points.length === 1
          ? marginX + plotW / 2
          : marginX + (i / (points.length - 1)) * plotW;
      const ratio = yMax === yMin ? 0.5 : (p.value - yMin) / (yMax - yMin);
      const y = marginY + plotH - ratio * plotH;
      return { ...p, x, y };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(marginY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(marginY + plotH).toFixed(1)} Z`
        : '';

    const firstVal = points[0].value;
    const lastVal = points[points.length - 1].value;
    const delta = Number((lastVal - firstVal).toFixed(1));
    const improved = meta.lowerIsBetter ? delta <= 0 : delta >= 0;

    return { coords, linePath, areaPath, width, height, yMin, yMax, delta, improved, lastVal };
  }, [assessments, selectedMetric, meta.lowerIsBetter]);

  return (
    <div className="tactical-solid rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-heading text-lg tracking-wide uppercase">Evolução Física TAF</h4>
          <p className="text-xs text-slate-400">
            Histórico das avaliações e simulados registrados
          </p>
        </div>

        {chartData && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/60 border border-slate-700/50">
            <span className="text-sm font-bold">
              {chartData.lastVal} {meta.unit}
            </span>
            {assessments.length > 1 && (
              <span
                className={`text-xs font-semibold flex items-center gap-1 ${
                  chartData.improved ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {chartData.improved ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {chartData.delta > 0 ? `+${chartData.delta}` : chartData.delta}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Seletor de métrica */}
      <div className="flex flex-wrap gap-1.5">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => {
              setSelectedMetric(m.key);
              setHoverIdx(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedMetric === m.key
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-slate-800/50 text-slate-400 hover:text-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!chartData ? (
        <div className="py-10 text-center text-sm text-slate-400 border border-dashed border-slate-700/60 rounded-xl">
          Nenhuma avaliação registrada ainda. Use o <strong>Simulador TAF</strong> na aba
          Ferramentas e clique em &ldquo;Salvar no Histórico&rdquo; para acompanhar sua evolução.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${chartData.width} ${chartData.height}`}
            className="w-full h-48 overflow-visible select-none"
          >
            <defs>
              <linearGradient id={`grad-${selectedMetric}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={meta.color} stopOpacity="0.35" />
                <stop offset="100%" stopColor={meta.color} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Linhas guia horizontais */}
            {[0.25, 0.5, 0.75].map((pct) => {
              const y = 22 + (190 - 44) * pct;
              return (
                <line
                  key={pct}
                  x1={34}
                  x2={chartData.width - 34}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="4 4"
                />
              );
            })}

            {chartData.areaPath && (
              <path d={chartData.areaPath} fill={`url(#grad-${selectedMetric})`} />
            )}

            {chartData.coords.length > 1 && (
              <path
                d={chartData.linePath}
                fill="none"
                stroke={meta.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {chartData.coords.map((pt, i) => {
              const isActive = hoverIdx === i || i === chartData.coords.length - 1;
              return (
                <g
                  key={i}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => setHoverIdx(i)}
                >
                  <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 6 : 4.5}
                    fill={meta.color}
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={chartData.height - 2}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px]"
                  >
                    {pt.label}
                  </text>
                  {isActive && (
                    <g>
                      <rect
                        x={pt.x - 32}
                        y={Math.max(2, pt.y - 30)}
                        width={64}
                        height={21}
                        rx={6}
                        fill="#0f172a"
                        stroke={meta.color}
                        strokeWidth="1"
                      />
                      <text
                        x={pt.x}
                        y={Math.max(16, pt.y - 16)}
                        textAnchor="middle"
                        className="fill-white text-[10px] font-bold"
                      >
                        {pt.value} {meta.unit}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
