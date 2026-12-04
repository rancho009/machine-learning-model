import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import HeroSection from './components/HeroSection'
import ScoreboardStats from './components/ScoreboardStats'
import TelemetryChart from './components/TelemetryChart'
import TopBar from './components/TopBar'
import { API_BASE_URL } from './utils/formatters'

const DEFAULT_BIKE = { brand: 'Bajaj', model: 'Pulsar NS200' }

export default function App() {
  const [bikes, setBikes] = useState([])
  const [loadingBikes, setLoadingBikes] = useState(true)
  const [selectedBike, setSelectedBike] = useState(null)

  const [prediction, setPrediction] = useState(null)
  const [loadingPrediction, setLoadingPrediction] = useState(false)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function loadCatalog() {
      try {
        const response = await fetch(`${API_BASE_URL}/bikes`)
        if (!response.ok) {
          throw new Error(`Failed to load bike catalog (HTTP ${response.status})`)
        }
        const catalog = await response.json()
        if (cancelled) return

        setBikes(catalog)
        const defaultMatch =
          catalog.find(
            (item) =>
              item.brand.toLowerCase() === DEFAULT_BIKE.brand.toLowerCase() &&
              item.model.toLowerCase() === DEFAULT_BIKE.model.toLowerCase(),
          ) ?? catalog[0]

        if (defaultMatch) {
          setLoadingPrediction(true)
          setSelectedBike({ brand: defaultMatch.brand, model: defaultMatch.model })
        }
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof Error
            ? `${err.message}. Ensure FastAPI is running at ${API_BASE_URL}.`
            : `Unable to reach FastAPI backend at ${API_BASE_URL}.`,
        )
      } finally {
        if (!cancelled) {
          setLoadingBikes(false)
        }
      }
    }

    loadCatalog()
    return () => {
      cancelled = true
    }
  }, [reloadToken])

  useEffect(() => {
    if (!selectedBike) return
    let cancelled = false

    async function loadPrediction() {
      try {
        const params = new URLSearchParams({
          brand: selectedBike.brand,
          model: selectedBike.model,
        })
        const response = await fetch(`${API_BASE_URL}/predict?${params.toString()}`)
        if (!response.ok) {
          throw new Error(`Prediction request failed (HTTP ${response.status})`)
        }
        const data = await response.json()
        if (cancelled) return
        setPrediction(data)
        setError('')
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof Error
            ? `${err.message}. Check FastAPI server at ${API_BASE_URL}.`
            : 'Prediction request failed.',
        )
      } finally {
        if (!cancelled) {
          setLoadingPrediction(false)
        }
      }
    }

    loadPrediction()
    return () => {
      cancelled = true
    }
  }, [selectedBike, reloadToken])

  const handleSelectBike = useCallback((bike) => {
    setError('')
    setLoadingPrediction(true)
    setSelectedBike(bike)
  }, [])

  const handleRetry = useCallback(() => {
    setError('')
    if (selectedBike) {
      setLoadingPrediction(true)
    } else {
      setLoadingBikes(true)
    }
    setReloadToken((n) => n + 1)
  }, [selectedBike])

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F4F6FA]">
      <TopBar
        bikes={bikes}
        selectedBike={selectedBike}
        onSelectBike={handleSelectBike}
        loadingBikes={loadingBikes}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {error && (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E11D48]/40 bg-[#E11D48]/10 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">
                  Backend Connection Issue
                </h2>
                <p className="text-sm text-slate-300">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#be123c]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {(loadingBikes || loadingPrediction) && !prediction && !error && (
          <div className="space-y-6">
            <div className="h-80 animate-pulse rounded-3xl border border-white/10 bg-[#141821]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-32 animate-pulse rounded-2xl border border-white/10 bg-[#141821]"
                />
              ))}
            </div>
            <div className="h-96 animate-pulse rounded-3xl border border-white/10 bg-[#141821]" />
          </div>
        )}

        {prediction && (
          <div
            className={`space-y-6 transition-opacity duration-200 ${
              loadingPrediction ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <HeroSection prediction={prediction} />
            <ScoreboardStats prediction={prediction} />
            <TelemetryChart
              history={prediction.history}
              brand={prediction.brand}
              model={prediction.model}
            />
          </div>
        )}
      </main>
    </div>
  )
}
