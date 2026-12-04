import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatFullMonthLabel, formatINR, formatMonthLabel } from '../utils/formatters'

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  const point = payload[0]?.payload
  if (!point) return null

  const isForecast = Boolean(point.is_forecast)

  return (
    <div className="rounded-xl border border-white/15 bg-[#0B0D12]/95 px-4 py-3 shadow-2xl">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {formatFullMonthLabel(point.date)}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            isForecast
              ? 'bg-[#22C55E]/20 text-[#22C55E]'
              : 'bg-[#E11D48]/20 text-[#E11D48]'
          }`}
        >
          {isForecast ? 'ML Forecast' : 'Historical'}
        </span>
      </div>
      <div className="mt-1.5 font-display text-2xl font-extrabold text-white">
        {formatINR(point.price)}
      </div>
    </div>
  )
}

function ForecastDot({ cx, cy, payload }) {
  if (cx === undefined || cy === undefined || !payload?.is_forecast) {
    return null
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill="rgba(34, 197, 94, 0.25)" />
      <circle cx={cx} cy={cy} r={5} fill="#22C55E" stroke="#FFFFFF" strokeWidth={2} />
    </g>
  )
}

export default function TelemetryChart({ history = [], brand, model }) {
  const lastHistoricalIndex = history.reduce(
    (lastIdx, item, idx) => (!item.is_forecast ? idx : lastIdx),
    -1,
  )

  const chartData = history.map((item, idx) => ({
    ...item,
    label: formatMonthLabel(item.date),
    histPrice: !item.is_forecast ? item.price : null,
    // Populate both the final historical point and the forecast point so the dashed line bridges cleanly
    forecastPrice: item.is_forecast || idx === lastHistoricalIndex ? item.price : null,
  }))

  const prices = history.map((item) => item.price)
  const minPrice = prices.length ? Math.min(...prices) : 0
  const maxPrice = prices.length ? Math.max(...prices) : 100000
  const padding = Math.max(1000, Math.round((maxPrice - minPrice) * 0.22))

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141821] p-6 sm:p-7">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white sm:text-3xl">
            24-Month Price Telemetry &amp; ML Forecast
          </h2>
          <p className="text-xs text-slate-400 sm:text-sm">
            Ex-showroom price trajectory for {brand} {model} with next-month XGBoost projection
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-6 rounded-full bg-[#E11D48]" />
            <span>24M Historical</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-6 border-t-2 border-dashed border-[#22C55E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E] ring-2 ring-[#22C55E]/30" />
            <span>Next-Month Forecast</span>
          </div>
        </div>
      </div>

      <div className="h-[320px] w-full min-w-0 sm:h-[370px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 14, right: 16, left: 6, bottom: 8 }}>
            <defs>
              <linearGradient id="revvalueRedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E11D48" stopOpacity={0.42} />
                <stop offset="95%" stopColor="#E11D48" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />

            <XAxis
              dataKey="label"
              stroke="#64748B"
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              interval="preserveStartEnd"
              minTickGap={22}
            />

            <YAxis
              domain={[Math.max(0, minPrice - padding), maxPrice + padding]}
              stroke="#64748B"
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={78}
              tickFormatter={(val) => formatINR(val)}
            />

            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: 'rgba(225,29,72,0.35)', strokeWidth: 1 }}
            />

            <Area
              type="monotone"
              dataKey="histPrice"
              stroke="#E11D48"
              strokeWidth={3}
              fill="url(#revvalueRedGradient)"
              connectNulls={false}
              activeDot={{ r: 5, fill: '#E11D48', stroke: '#FFFFFF', strokeWidth: 2 }}
            />

            <Line
              type="monotone"
              dataKey="forecastPrice"
              stroke="#22C55E"
              strokeWidth={3}
              strokeDasharray="6 5"
              dot={<ForecastDot />}
              activeDot={{ r: 6, fill: '#22C55E', stroke: '#FFFFFF', strokeWidth: 2 }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
