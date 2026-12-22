// Sozlamalar: tariflardagi joylar soni va kunlik reklama xarajati (USD).
import { openStore, updateDocument } from './store.mjs'
import { TARIFF_KEYS, SEAT_DEFAULTS } from '../../shared/constants.js'

const DOC = 'settings'
const fallback = () => ({ seats: { ...SEAT_DEFAULTS }, spend: {} })
const DAY = /^\d{4}-\d{2}-\d{2}$/

export async function getSettings() {
  const store = await openStore('crm')
  const cur = await store.getWithEtag(DOC)
  const doc = cur?.data || fallback()
  return { seats: { ...SEAT_DEFAULTS, ...(doc.seats || {}) }, spend: doc.spend || {} }
}

/** patch: { seats?: {standart: 20, ...}, spend?: { day: 'YYYY-MM-DD', amount: son | null } } */
export async function updateSettings(patch) {
  const seats = {}
  if (patch.seats !== undefined) {
    if (!patch.seats || typeof patch.seats !== 'object') return { error: 'Joylar noto‘g‘ri', code: 400 }
    for (const [k, v] of Object.entries(patch.seats)) {
      const n = Number(v)
      if (!TARIFF_KEYS.includes(k) || !Number.isInteger(n) || n < 0 || n > 9999) return { error: 'Joylar soni noto‘g‘ri', code: 400 }
      seats[k] = n
    }
  }
  let spend = null
  if (patch.spend !== undefined) {
    const day = String(patch.spend?.day ?? '')
    const raw = patch.spend?.amount
    const amount = raw === null || raw === '' ? null : Number(raw)
    if (!DAY.test(day) || Number.isNaN(+new Date(day))) return { error: 'Sana noto‘g‘ri', code: 400 }
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 1e7)) return { error: 'Xarajat summasi noto‘g‘ri', code: 400 }
    spend = { day, amount }
  }
  const store = await openStore('crm')
  await updateDocument(store, DOC, fallback(), (doc) => {
    doc.seats = { ...SEAT_DEFAULTS, ...(doc.seats || {}), ...seats }
    doc.spend ||= {}
    if (spend) {
      if (spend.amount === null || spend.amount === 0) delete doc.spend[spend.day]
      else doc.spend[spend.day] = Math.round(spend.amount * 100) / 100
    }
    return {}
  })
  return { settings: await getSettings() }
}
