const pad = (n) => String(n).padStart(2, '0')

export function formatDateTime(iso) {
  const d = new Date(iso)
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const dayKey = (iso) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const formatPhoneView = (p) => p.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, '+998 $1 $2 $3 $4')

/** "20.12 · 21:49" (yil boshqacha bo'lsa yil ham yoziladi) */
export function formatShort(iso, now = new Date()) {
  const d = new Date(iso)
  const y = d.getFullYear() === now.getFullYear() ? '' : `.${d.getFullYear()}`
  return { date: `${pad(d.getDate())}.${pad(d.getMonth() + 1)}${y}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }
}

/** 27 000 000 → "27 mln", 1 500 000 → "1,5 mln", 450 000 → "450 ming". */
export function formatMoney(v) {
  const n = Number(v) || 0
  if (n >= 1e6) return `${(Math.round(n / 1e5) / 10).toString().replace('.', ',')} mln`
  if (n >= 1e3) return `${Math.round(n / 1e3)} ming`
  return String(n)
}
/** To'liq summa: 27 000 000 */
export const formatSom = (v) => String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
export const formatUsd = (v) => `$${(Math.round((Number(v) || 0) * 100) / 100).toLocaleString('en-US')}`
