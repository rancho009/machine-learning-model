import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Gauge, Search, X } from 'lucide-react'
import { formatINR } from '../utils/formatters'

export default function TopBar({ bikes, selectedBike, onSelectBike, loadingBikes }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus()
    }
  }, [open])

  const filteredBikes = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return bikes
    return bikes.filter((bike) => {
      const text = `${bike.brand} ${bike.model} ${bike.segment ?? ''} ${bike.cc ?? ''}`.toLowerCase()
      return text.includes(trimmed)
    })
  }, [bikes, query])

  function handleSelect(bike) {
    onSelectBike({ brand: bike.brand, model: bike.model })
    setOpen(false)
    setQuery('')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D12]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-[0_0_20px_rgba(225,29,72,0.45)]">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-2xl font-extrabold tracking-wider text-white">
                REV<span className="text-[#E11D48]">VALUE</span>
              </span>
              <span className="rounded border border-[#E11D48]/40 bg-[#E11D48]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#E11D48]">
                ML Telemetry
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Ex-Showroom Price Forecaster &amp; Buy-Timing Engine
            </p>
          </div>
        </div>

        {/* Searchable Brand & Model Dropdown */}
        <div ref={containerRef} className="relative w-full sm:w-96">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            disabled={loadingBikes || bikes.length === 0}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#141821] px-4 py-2.5 text-left transition hover:border-[#E11D48]/60 focus:border-[#E11D48] focus:outline-none disabled:opacity-60"
            aria-expanded={open}
            aria-label="Select motorcycle brand and model"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Selected Machine
              </div>
              <div className="truncate font-display text-lg font-bold tracking-wide text-white">
                {loadingBikes
                  ? 'Loading catalog...'
                  : selectedBike
                    ? `${selectedBike.brand} ${selectedBike.model}`
                    : 'Choose a motorcycle'}
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180 text-[#E11D48]' : ''}`}
            />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-full overflow-hidden rounded-xl border border-white/15 bg-[#141821] shadow-2xl shadow-black/70">
              <div className="flex items-center gap-2 border-b border-white/10 bg-[#0B0D12]/60 px-3 py-2.5">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search brand, model, or cc..."
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded p-0.5 text-slate-400 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <ul className="custom-scrollbar max-h-72 overflow-y-auto py-1">
                {filteredBikes.length === 0 ? (
                  <li className="px-4 py-6 text-center text-sm text-slate-400">
                    No matching motorcycles found.
                  </li>
                ) : (
                  filteredBikes.map((bike) => {
                    const isSelected =
                      selectedBike?.brand === bike.brand && selectedBike?.model === bike.model
                    return (
                      <li key={`${bike.brand}-${bike.model}`}>
                        <button
                          type="button"
                          onClick={() => handleSelect(bike)}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                            isSelected
                              ? 'bg-[#E11D48]/15 text-white'
                              : 'text-slate-200 hover:bg-white/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold">
                              <span className="text-slate-400">{bike.brand}</span>{' '}
                              <span className="text-white">{bike.model}</span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-400">
                              <span>{bike.cc} CC</span>
                              <span>•</span>
                              <span>{bike.segment}</span>
                            </div>
                          </div>
                          <span className="shrink-0 font-display text-base font-bold text-[#E11D48]">
                            {formatINR(bike.latest_price)}
                          </span>
                        </button>
                      </li>
                    )
                  })
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
