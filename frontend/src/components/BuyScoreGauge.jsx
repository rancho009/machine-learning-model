import { getStatusMeta } from '../utils/formatters'

export default function BuyScoreGauge({ score = 0, status = 'FAIR_PRICE', advice = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0))
  const meta = getStatusMeta(status)

  const size = 148
  const strokeWidth = 11
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0B0D12]/75 p-4 sm:flex-row sm:items-center sm:gap-5 ${meta.glowClass}`}
    >
      {/* Radial SVG Gauge */}
      <div className="relative flex h-[148px] w-[148px] shrink-0 items-center justify-center self-center sm:self-auto">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={meta.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
              filter: `drop-shadow(0 0 8px ${meta.color}66)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Buy Score
          </span>
          <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-white">
            {clamped}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-slate-400">/ 100</span>
        </div>
      </div>

      {/* Status Pill + ML Advice */}
      <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-widest ${meta.pillClass}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
            {meta.label}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            60% History • 40% ML Forecast
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-200">{advice}</p>
      </div>
    </div>
  )
}
