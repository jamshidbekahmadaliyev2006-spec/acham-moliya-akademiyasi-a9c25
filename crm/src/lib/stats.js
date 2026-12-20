import { STATUSES, TARIFFS } from '../../shared/constants.js'
import { dayKey } from './format.js'

export const PERIODS = [
  { key: '7', label: '7 kun', days: 7 },
  { key: '30', label: '30 kun', days: 30 },
  { key: '90', label: '90 kun', days: 90 },
  { key: 'all', label: 'Hammasi', days: null },
]

const countBy = (items, fn) => {
  const m = new Map()
  for (const it of items) {
    const k = fn(it)
    m.set(k, (m.get(k) || 0) + 1)
  }
  return m
}
/** Foizlarni butun songa shunday yaxlitlaydiki, yig'indisi aniq 100 bo'ladi (eng katta qoldiq usuli). */
export function percents(counts) {
  const total = counts.reduce((a, b) => a + b, 0)
  if (!total) return counts.map(() => 0)
  const raw = counts.map((n) => (n / total) * 100)
  const out = raw.map(Math.floor)
  let left = 100 - out.reduce((a, b) => a + b, 0)
  raw
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, left)
    .forEach(([, i]) => out[i]++)
  return out
}

const rows = (map, total, labelOf = (k) => k) => {
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
  const pcts = percents(sorted.map(([, n]) => n))
  return sorted.map(([k, n], i) => ({ key: k, label: labelOf(k), count: n, pct: pcts[i] }))
}

export function computeStats(leads, periodKey, now = new Date()) {
  const period = PERIODS.find((p) => p.key === periodKey)
  const from = period.days ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - (period.days - 1)) : null
  const items = from ? leads.filter((l) => new Date(l.createdAt) >= from) : leads
  const total = items.length
  const today = dayKey(now.toISOString())

  const start = from || (items.length ? new Date(Math.min(...items.map((l) => +new Date(l.createdAt)))) : now)
  const byDay = countBy(items, (l) => dayKey(l.createdAt))
  const latest = items.length ? new Date(Math.max(...items.map((l) => +new Date(l.createdAt)))) : now
  const end = latest > now ? latest : now
  const daily = []
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= end; d.setDate(d.getDate() + 1)) {
    const key = dayKey(d.toISOString())
    daily.push({ key, label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`, count: byDay.get(key) || 0 })
  }

  // Oldingi shunday davr (taqqoslash uchun) va soatlar bo'yicha taqsimot
  let prevTotal = null
  if (period.days) {
    const prevFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate() - period.days)
    prevTotal = leads.filter((l) => new Date(l.createdAt) >= prevFrom && new Date(l.createdAt) < from).length
  }
  const hours = Array.from({ length: 24 }, (_, h) => ({ key: h, label: `${String(h).padStart(2, '0')}:00`, count: 0 }))
  for (const l of items) hours[new Date(l.createdAt).getHours()].count++

  const agreed = items.filter((l) => l.status === 'agreed').length
  const tariffLabel = Object.fromEntries(TARIFFS.map((t) => [t.key, t.label]))
  const statusLabel = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]))
  return {
    total,
    today: items.filter((l) => dayKey(l.createdAt) === today).length,
    agreed,
    conversion: total ? Math.round((agreed / total) * 1000) / 10 : 0,
    untouched: items.filter((l) => l.status === 'new').length,
    noAnswer: items.filter((l) => l.status === 'no_answer').length,
    daily,
    hours,
    prevTotal,
    deltaPct: prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null,
    byStatus: rows(countBy(items, (l) => l.status), total, (k) => statusLabel[k]),
    byTariff: rows(countBy(items, (l) => l.tariff || 'none'), total, (k) => tariffLabel[k] || 'Tanlanmagan'),
    bySource: rows(countBy(items, (l) => l.utm?.source || l.source || '—'), total),
    byCampaign: rows(countBy(items, (l) => l.utm?.campaign || '—'), total),
    byLang: rows(countBy(items, (l) => (l.lang || 'uz').toUpperCase()), total),
  }
}
