export const API_BASE_URL = 'http://127.0.0.1:8000'

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatINR(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  return inrFormatter.format(Math.round(Number(value)))
}

export function formatMonthLabel(dateStr) {
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
}

export function formatFullMonthLabel(dateStr) {
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export function getStatusMeta(status, score) {
  if (status === 'BUY_NOW' || (typeof score === 'number' && score >= 80)) {
    return {
      label: 'BUY NOW',
      color: '#22C55E',
      pillClass: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
      glowClass: 'shadow-[0_0_24px_rgba(34,197,94,0.22)]',
      adviceClass:
        'border-l-[#22C55E] bg-[#22C55E]/10 shadow-[0_0_20px_rgba(34,197,94,0.2)]',
      iconColorClass: 'text-[#22C55E]',
    }
  }

  if (status === 'FAIR_PRICE' || (typeof score === 'number' && score >= 60)) {
    return {
      label: status === 'FAIR_PRICE' ? 'FAIR PRICE' : 'WAIT',
      color: '#F59E0B',
      pillClass: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
      glowClass: 'shadow-[0_0_24px_rgba(245,158,11,0.22)]',
      adviceClass:
        'border-l-[#F59E0B] bg-[#F59E0B]/10 shadow-[0_0_20px_rgba(245,158,11,0.2)]',
      iconColorClass: 'text-[#F59E0B]',
    }
  }

  return {
    label: 'WAIT',
    color: '#E11D48',
    pillClass: 'bg-[#E11D48]/15 text-[#E11D48] border-[#E11D48]/40',
    glowClass: 'shadow-[0_0_24px_rgba(225,29,72,0.22)]',
    adviceClass:
      'border-l-[#E11D48] bg-[#E11D48]/10 shadow-[0_0_20px_rgba(225,29,72,0.2)]',
    iconColorClass: 'text-[#E11D48]',
  }
}

export function getBikeImagePath(brand, model) {
  const key = `${brand ?? ''} ${model ?? ''}`.trim().toLowerCase()
  if (key === 'bajaj pulsar ns200') {
    return '/images/ns200.png'
  }
  const slug = (model ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug ? `/images/${slug}.png` : ''
}
