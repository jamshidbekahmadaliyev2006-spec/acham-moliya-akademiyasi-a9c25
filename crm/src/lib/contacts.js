// Aloqa (qo'ng'iroq) mantiqi: bog'langan vaqt, reaksiya vaqti, izohlar, eslatmalar, izohdan vaqtni ajratish.
// Hamma narsa lid tarixidan (history) hisoblanadi — alohida maydonlar saqlanmaydi.

import { TALKED_STATUSES } from '../../shared/constants.js'

export const REMIND_BEFORE_MS = 10 * 60_000 // eslatma: aloqa vaqtidan 10 daqiqa oldin

const pad = (n) => String(n).padStart(2, '0')

/** Menejer qilgan aloqalar (sayt yozuvlari va faqat-eslatma yozuvlari hisobga olinmaydi). */
export const contactsOf = (lead) => (lead.history || []).filter((h) => h.by !== 'sayt' && h.kind !== 'reminder')

/** Izohlar, eng yangisi birinchi. */
export const commentsOf = (lead) => contactsOf(lead).filter((h) => h.comment).slice().reverse()

/** Birinchi aloqa qilingan statuslar: "Yangi" dan boshqasi (lidga albatta qo'ng'iroq qilinadi, natijasi statusda ko'rinadi). */
export const TALKED = TALKED_STATUSES

/**
 * talkedAt — menejer lid bilan BIRINCHI marta aloqa qilgan paytda yozilgan izoh/status vaqti ("javob vaqti" shundan hisoblanadi).
 * noAnswer — "Qayta aloqa" holatiga o'tkazilgan urinishlar soni.
 */
export function contactInfo(lead, now = Date.now()) {
  const list = contactsOf(lead)
  const talked = list.find((h) => TALKED.includes(h.to))
  const created = +new Date(lead.createdAt)
  return {
    count: list.length,
    last: list.at(-1)?.at || null,
    noAnswer: list.filter((h) => h.to === 'no_answer').length,
    talkedAt: talked?.at || null,
    reactionMs: talked ? Math.max(0, +new Date(talked.at) - created) : null,
    waitingMs: talked ? null : Math.max(0, now - created),
  }
}

export function formatDuration(ms) {
  const m = Math.round(ms / 60_000)
  if (m < 1) return '1 daqiqadan kam'
  if (m < 60) return `${m} daq`
  const h = Math.floor(m / 60)
  if (h < 24) return m % 60 ? `${h} soat ${m % 60} daq` : `${h} soat`
  const d = Math.floor(h / 24)
  return h % 24 ? `${d} kun ${h % 24} soat` : `${d} kun`
}

/** Reaksiya tezligi bahosi: matn har doim bor, rang faqat qo'shimcha. */
export function reactionTone(ms) {
  if (ms === null) return 'none'
  if (ms <= 15 * 60_000) return 'good'
  if (ms <= 60 * 60_000) return 'ok'
  if (ms <= 24 * 3600_000) return 'slow'
  return 'bad'
}

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** "bugun 20:00", "ertaga 09:30", "22.12, 14:00" */
export function formatWhen(iso, now = new Date()) {
  const d = new Date(iso)
  const t = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  if (sameDay(d, now)) return `bugun ${t}`
  if (sameDay(d, tomorrow)) return `ertaga ${t}`
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}, ${t}`
}

/** Eslatma holati: overdue (kechikkan) | soon (10 daq. ichida) | today | later | null */
export function reminderState(lead, now = Date.now()) {
  if (!lead.nextContactAt) return null
  const diff = +new Date(lead.nextContactAt) - now
  if (diff < 0) return { kind: 'overdue', diff }
  if (diff <= REMIND_BEFORE_MS) return { kind: 'soon', diff }
  return { kind: sameDay(new Date(lead.nextContactAt), new Date(now)) ? 'today' : 'later', diff }
}

export function reminderText(lead, now = Date.now()) {
  const st = reminderState(lead, now)
  if (!st) return ''
  const abs = Math.abs(st.diff)
  if (st.kind === 'overdue') return `${formatDuration(abs)} kechikdi`
  return `${formatDuration(abs)} qoldi`
}

// ---- datetime-local <-> ISO ----
export const toLocalInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null)

/**
 * Izohdan vaqtni ajratadi: "ertaga 20:00", "bugun 18.30", "indinga soat 10", "20:00".
 * Soat yo'q bo'lsa null. Faqat soat yozilsa: o'tmagan bo'lsa bugun, aks holda ertaga.
 * Natija — taklif; foydalanuvchi uni o'zgartirishi mumkin.
 */
export function parseWhen(text, now = new Date()) {
  const s = String(text || '').toLowerCase().replace(/[‘’`ʻ]/g, "'")
  const m = s.match(/(?:soat\s*)?\b([01]?\d|2[0-3])\s*[:.\-]\s*([0-5]\d)\b/) || s.match(/soat\s*([01]?\d|2[0-3])\b/)
  if (!m) return null
  const h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  let add = null
  if (/\bindinga\b/.test(s)) add = 2
  else if (/\bertaga\b/.test(s)) add = 1
  else if (/\bbugun\b/.test(s)) add = 0
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (add ?? 0), h, min)
  if (add === null && d <= now) d.setDate(d.getDate() + 1)
  return d
}
