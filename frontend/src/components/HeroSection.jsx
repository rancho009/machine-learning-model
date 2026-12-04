import { useState } from 'react'
import { Bike, Sparkles } from 'lucide-react'
import BuyScoreGauge from './BuyScoreGauge'
import { getBikeImagePath } from '../utils/formatters'

export default function HeroSection({ prediction }) {
  const { brand, model, specs, buy_score, status, advice } = prediction
  const imageSrc = getBikeImagePath(brand, model)
  const [failedSrc, setFailedSrc] = useState('')
  const imageFailed = Boolean(imageSrc) && failedSrc === imageSrc

  return (
    <section className="telemetry-grid relative overflow-hidden rounded-3xl border border-white/10 bg-[#141821] p-6 sm:p-8 lg:p-10">
      {/* Decorative racing red accent glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#E11D48]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#E11D48] via-[#E11D48]/40 to-transparent"
      />

      <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left Column: Poster Typography + Buy Score */}
        <div className="space-y-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E11D48] px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {specs?.segment ?? 'Motorcycle'} Segment
            </span>
            <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold uppercase tracking-widest text-slate-200">
              {specs?.cc ?? '—'} CC
            </span>
          </div>

          <div>
            <p className="font-display text-xl font-bold uppercase tracking-[0.22em] text-[#E11D48] sm:text-2xl">
              {brand}
            </p>
            <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {model}
            </h1>
          </div>

          <BuyScoreGauge score={buy_score} status={status} advice={advice} />
        </div>

        {/* Right Column: Cutout Image with Studio Radial Spotlight or Clean Telemetry Fallback */}
        <div className="relative flex min-h-[280px] w-full items-center justify-center lg:col-span-6 lg:min-h-[400px]">
          {/* Studio-lit crimson radial spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-radial from-[#E11D48]/25 via-[#E11D48]/5 to-transparent"
          />
          {/* Subtle floor ring under bike */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 h-10 w-4/5 rounded-full bg-[#E11D48]/20 blur-xl"
          />

          {!imageFailed && imageSrc ? (
            <img
              src={imageSrc}
              alt={`${brand} ${model}`}
              onError={() => setFailedSrc(imageSrc)}
              className="relative z-10 max-h-[300px] w-full max-w-[460px] object-contain drop-shadow-[0_20px_35px_rgba(225,29,72,0.45)] transition-transform duration-300 hover:scale-[1.03] lg:max-h-[395px] lg:max-w-[580px]"
            />
          ) : (
            <div className="relative z-10 flex w-full max-w-sm flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0B0D12]/70 px-6 py-10 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E11D48]/30 bg-[#E11D48]/10 text-[#E11D48] drop-shadow-[0_12px_24px_rgba(225,29,72,0.35)]">
                <Bike className="h-9 w-9" />
              </div>
              <div className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
                {brand} {model}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Studio cutout not staged yet for this model.
              </p>
              <span className="mt-3 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-300">
                Drop PNG into <code className="text-[#E11D48]">public{imageSrc}</code>
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
