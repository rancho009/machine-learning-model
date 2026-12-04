import { Activity, ArrowDownRight, ArrowUpRight, Fuel, Gauge, IndianRupee, TrendingUp } from 'lucide-react'
import { formatINR } from '../utils/formatters'

export default function ScoreboardStats({ prediction }) {
  const {
    current_price,
    predicted_next_month_price,
    price_change_pct,
    hist_min,
    hist_max,
    specs,
  } = prediction

  const isPositiveDelta = Number(price_change_pct) >= 0
  const rangeSpan = hist_max - hist_min
  const positionPct =
    rangeSpan > 0
      ? Math.max(0, Math.min(100, ((current_price - hist_min) / rangeSpan) * 100))
      : 50

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Current Ex-Showroom Price */}
      <div className="rounded-2xl border border-white/10 bg-[#141821] p-5 transition hover:border-white/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Current Ex-Showroom
          </span>
          <IndianRupee className="h-4 w-4 text-[#E11D48]" />
        </div>
        <div className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white">
          {formatINR(current_price)}
        </div>
        <p className="mt-2 text-xs text-slate-400">Latest monthly showroom benchmark</p>
      </div>

      {/* Card 2: Next-Month ML Forecast */}
      <div className="rounded-2xl border border-white/10 bg-[#141821] p-5 transition hover:border-white/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Next-Month ML Forecast
          </span>
          <TrendingUp className="h-4 w-4 text-[#E11D48]" />
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
          <span className="font-display text-4xl font-extrabold tracking-tight text-white">
            {formatINR(predicted_next_month_price)}
          </span>
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${
              isPositiveDelta
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : 'bg-[#E11D48]/15 text-[#E11D48]'
            }`}
          >
            {isPositiveDelta ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {isPositiveDelta ? '+' : ''}
            {Number(price_change_pct).toFixed(2)}%
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-400">XGBoost predicted next-month shift</p>
      </div>

      {/* Card 3: 24-Month Low / High */}
      <div className="rounded-2xl border border-white/10 bg-[#141821] p-5 transition hover:border-white/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            24-Month Low / High
          </span>
          <Activity className="h-4 w-4 text-[#F59E0B]" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#22C55E]">
              Low
            </div>
            <div className="font-display text-2xl font-extrabold text-white">
              {formatINR(hist_min)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#E11D48]">
              High
            </div>
            <div className="font-display text-2xl font-extrabold text-white">
              {formatINR(hist_max)}
            </div>
          </div>
        </div>
        {/* Visual position marker inside 24-month band */}
        <div className="mt-3">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#F59E0B] to-[#E11D48]"
              style={{ width: `${Math.max(6, positionPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card 4: Key Specs */}
      <div className="rounded-2xl border border-white/10 bg-[#141821] p-5 transition hover:border-white/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Key Specs
          </span>
          <Gauge className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Engine</div>
            <div className="font-display text-xl font-bold text-white">
              {specs?.cc ?? '—'} cc
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Mileage</div>
            <div className="font-display text-xl font-bold text-white">
              {specs?.mileage_kmpl ?? '—'} kmpl
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Top Speed</div>
            <div className="font-display text-xl font-bold text-white">
              {specs?.top_speed_kmh ?? '—'} km/h
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
              <Fuel className="h-3 w-3" />
              Tank
            </div>
            <div className="font-display text-xl font-bold text-white">
              {specs?.fuel_tank_liters ?? '—'} L
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
