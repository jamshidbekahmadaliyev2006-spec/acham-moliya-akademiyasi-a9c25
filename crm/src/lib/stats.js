import { STATUSES, TARIFFS, SIZES, WHO, FUNNEL_REACHED } from '../../shared/constants.js'
import { dayKey } from './format.js'
import { contactInfo } from './contacts.js'

export const PERIODS = [
  { key: 'today', label: 'Bugun', days: 1 },
  { key: '7', label: '7 kun', days: 7 },
  { key: '30', label: '30 kun', days: 30 },
  { key: '90', label: '90 kun', days: 90 },
  { key: 'all', label: 'Hammasi', days: null },
]
export const CUSTOM = 'custom'

const DAY_MS = 86_400_000
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
/** 'YYYY-MM-DD' → mahalliy kun boshi */
const parseDay = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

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

const rows = (map, labelOf = (k) => k) => {
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
  const pcts = percents(sorted.map(([, n]) => n))
  return sorted.map(([k, n], i) => ({ key: k, label: labelOf(k), count: n, pct: pcts[i] }))
}

/** Lid shu statuslardan biriga hozir yoki tarixda yetganmi (voronka bosqichi uchun). */
const reached = (lead, set) => set.includes(lead.status) || (lead.history || []).some((h) => set.includes(h.to))

const sum = (items, fn) => items.reduce((a, l) => a + (fn(l) || 0), 0)

/** Tanlangan davr: { from: Date|null, to: Date|null (kun oxirigacha), days: son|null } */
export function resolveRange(range, now = new Date()) {
  if (range.key === CUSTOM && range.from) {
    const from = parseDay(range.from)
    const to = parseDay(range.to || range.from)
    if (to < from) return resolveRange({ ...range, from: range.to, to: range.from }, now)
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1)
    return { from, to: end, days: Math.round((end - from) / DAY_MS) }
  }
  const p = PERIODS.find((x) => x.key === range.key) || PERIODS[2]
  const today = startOfDay(now)
  return { from: p.days ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - (p.days - 1)) : null, to: null, days: p.days }
}

export const rangeLabel = (range) =>
  range.key === CUSTOM ? (range.from === (range.to || range.from) ? range.from : `${range.from} — ${range.to}`) : PERIODS.find((p) => p.key === range.key)?.label || ''

/**
 * Statistika. leads — barcha lidlar; spend — { 'YYYY-MM-DD': USD }.
 * Lidlar kelgan kuni bo'yicha davrga kiradi (sotuv ham lid kelgan davrga yoziladi — kreativ/kampaniya hisobi shunda to'g'ri chiqadi).
 */
export function computeStats(leads, range, spend = {}, now = new Date()) {
  const { from, to, days } = resolveRange(range, now)
  const inRange = (l) => {
    const t = new Date(l.createdAt)
    return (!from || t >= from) && (!to || t < to)
  }
  const items = leads.filter(inRange)
  const total = items.length
  const today = dayKey(now.toISOString())

  const start = from || (items.length ? new Date(Math.min(...items.map((l) => +new Date(l.createdAt)))) : now)
  const byDay = countBy(items, (l) => dayKey(l.createdAt))
  const soldByDay = countBy(items.filter((l) => l.status === 'sold'), (l) => dayKey(l.createdAt))
  const latest = items.length ? new Date(Math.max(...items.map((l) => +new Date(l.createdAt)))) : now
  const end = to ? new Date(to.getTime() - DAY_MS) : latest > now ? latest : now
  const daily = []
  for (let d = startOfDay(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = dayKey(d.toISOString())
    daily.push({ key, label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`, count: byDay.get(key) || 0, sub: soldByDay.get(key) || 0 })
  }

  // Oldingi xuddi shunday davr (taqqoslash uchun)
  let prevTotal = null
  if (days && from) {
    const prevFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate() - days)
    prevTotal = leads.filter((l) => new Date(l.createdAt) >= prevFrom && new Date(l.createdAt) < from).length
  }
  const hours = Array.from({ length: 24 }, (_, h) => ({ key: h, label: `${String(h).padStart(2, '0')}:00`, count: 0 }))
  for (const l of items) hours[new Date(l.createdAt).getHours()].count++

  const sold = items.filter((l) => l.status === 'sold')
  const pending = items.filter((l) => l.status === 'payment')
  const revenue = sum(sold, (l) => l.amount)
  const expected = sum(pending, (l) => l.amount)

  // O'rtacha javob vaqti: lid kelgandan birinchi haqiqiy gaplashuvgacha
  const reacts = items.map((l) => contactInfo(l, +now).reactionMs).filter((v) => v !== null)
  const avgReactionMs = reacts.length ? reacts.reduce((a, b) => a + b, 0) / reacts.length : null

  // Reklama xarajati: davr ichidagi kunlar yig'indisi
  const fromKey = from ? dayKey(from.toISOString()) : ''
  const toKey = to ? dayKey(new Date(to.getTime() - DAY_MS).toISOString()) : dayKey(now.toISOString())
  const spendTotal = Object.entries(spend).reduce((a, [k, v]) => (k >= fromKey && k <= toKey ? a + Number(v || 0) : a), 0)

  const tariffLabel = Object.fromEntries(TARIFFS.map((t) => [t.key, t.label]))
  const statusLabel = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]))
  const sizeLabel = Object.fromEntries(SIZES.map((s) => [s.key, s.label]))
  const whoLabel = Object.fromEntries(WHO.map((w) => [w.key, w.label]))

  // Kreativ bo'yicha jadval
  const byCreativeMap = new Map()
  for (const l of items) {
    const k = l.creative || ''
    const row = byCreativeMap.get(k) || { key: k, label: k || 'Belgilanmagan', leads: 0, sold: 0, sum: 0 }
    row.leads++
    if (l.status === 'sold') { row.sold++; row.sum += l.amount || 0 }
    byCreativeMap.set(k, row)
  }
  const creatives = [...byCreativeMap.values()].sort((a, b) => b.sum - a.sum || b.sold - a.sold || b.leads - a.leads)

  // Tarif bo'yicha sotuv
  const salesByTariff = new Map()
  for (const l of sold) {
    const k = l.tariff || 'none'
    const row = salesByTariff.get(k) || { key: k, label: tariffLabel[k] || 'Tarifsiz', count: 0, sum: 0 }
    row.count++
    row.sum += l.amount || 0
    salesByTariff.set(k, row)
  }

  // Voronka
  const stages = [
    ['Lid', total],
    ['Bog‘lanildi', items.filter((l) => reached(l, FUNNEL_REACHED.contacted)).length],
    ['Muzokara', items.filter((l) => reached(l, FUNNEL_REACHED.negotiation)).length],
    ['To‘lov kutilmoqda', items.filter((l) => reached(l, FUNNEL_REACHED.payment)).length],
    ['Sotildi', items.filter((l) => reached(l, FUNNEL_REACHED.sold)).length],
  ]
  const funnel = stages.map(([label, count], i) => ({ key: label, label, count, pct: total ? Math.round((count / total) * 100) : 0, passed: i && stages[i - 1][1] ? Math.round((count / stages[i - 1][1]) * 100) : null }))

  const defined = (arr, fn, labelOf) => rows(countBy(arr.filter((l) => fn(l)), fn), labelOf)
  return {
    total,
    today: items.filter((l) => dayKey(l.createdAt) === today).length,
    sold: sold.length,
    conversion: total ? Math.round((sold.length / total) * 1000) / 10 : 0,
    revenue,
    expected,
    pendingCount: pending.length,
    untouched: items.filter((l) => l.status === 'new').length,
    noAnswer: items.filter((l) => l.status === 'no_answer').length,
    avgReactionMs,
    spend: spendTotal,
    cpl: spendTotal && total ? spendTotal / total : null,
    cac: spendTotal && sold.length ? spendTotal / sold.length : null,
    daily,
    hours,
    prevTotal,
    deltaPct: prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null,
    funnel,
    creatives,
    hasCreatives: creatives.some((c) => c.key),
    salesByTariff: [...salesByTariff.values()].sort((a, b) => b.sum - a.sum),
    byStatus: rows(countBy(items, (l) => l.status), (k) => statusLabel[k]),
    byTariff: rows(countBy(items, (l) => l.tariff || 'none'), (k) => tariffLabel[k] || 'Tanlanmagan'),
    bySource: rows(countBy(items, (l) => l.utm?.source || l.source || '—')),
    byCampaign: rows(countBy(items, (l) => l.utm?.campaign || '—')),
    byLang: rows(countBy(items, (l) => (l.lang || 'uz').toUpperCase())),
    bySize: defined(items, (l) => l.companySize, (k) => sizeLabel[k] || k),
    byWho: defined(items, (l) => l.who, (k) => whoLabel[k] || k),
    byReject: rows(countBy(items.filter((l) => l.status === 'rejected'), (l) => l.rejectReason || 'Sabab ko‘rsatilmagan')),
    byOperator: defined(items, (l) => l.owner),
  }
}

/** Tariflar bo'yicha sotilgan joylar (barcha vaqt, davrdan qat'i nazar). */
export const seatsSold = (leads) => {
  const out = Object.fromEntries(TARIFFS.map((t) => [t.key, 0]))
  for (const l of leads) if (l.status === 'sold' && l.tariff in out) out[l.tariff]++
  return out
}
