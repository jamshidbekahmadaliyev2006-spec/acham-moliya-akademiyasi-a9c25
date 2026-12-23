// Lidlar bo'yicha biznes mantiq: tekshirish, yaratish, yangilash, o'chirish.
import { randomUUID } from 'node:crypto'
import { openStore, updateDocument } from './store.mjs'
import { removeLeadAudio } from './calls.mjs'
import { MANUAL_SOURCE_KEYS, STATUS_KEYS, STATUS_LABEL, TARIFF_KEYS, LIMITS, FINAL_STATUSES, SIZE_KEYS, WHO_KEYS, fixStatus, normalizeLead } from '../../shared/constants.js'

const DOC = 'leads'
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n)

/** +998XXXXXXXXX ko'rinishiga keltiradi; yaroqsiz bo'lsa null. */
export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '')
  const local = digits.length === 12 && digits.startsWith('998') ? digits.slice(3) : digits.length === 9 ? digits : null
  return local ? `+998${local}` : null
}

export function parseNewLead(input) {
  const name = clip(input.name, LIMITS.name)
  const phone = normalizePhone(input.phone)
  if (name.length < 2) return { error: 'Ismni kiriting' }
  if (!phone) return { error: 'Telefon raqam noto‘g‘ri' }
  const tariff = TARIFF_KEYS.includes(input.tariff) ? input.tariff : null
  return {
    value: {
      name,
      phone,
      tariff,
      source: clip(input.source, LIMITS.source) || 'sayt',
      utm: {
        source: clip(input.utm_source, LIMITS.utm),
        medium: clip(input.utm_medium, LIMITS.utm),
        campaign: clip(input.utm_campaign, LIMITS.utm),
      },
      lang: clip(input.lang, 5).toLowerCase() || 'uz',
      // Reklama kreativi (Facebook e'lon ID'si yoki utm_content) va saralash savollari — hammasi ixtiyoriy.
      creative: clip(input.creative || input.ad_id || input.utm_content, LIMITS.utm) || null,
      companySize: SIZE_KEYS.includes(input.company_size ?? input.companySize) ? input.company_size ?? input.companySize : null,
      who: WHO_KEYS.includes(input.who) ? input.who : null,
    },
  }
}

const emptyDoc = () => ({ leads: [] })

/** Yangi lid; xuddi shu telefon raqam bo'lsa — yangi lid ochilmaydi, tarixga yoziladi. */
export function parseManualLead(input) {
  const parsed = parseNewLead({ ...input, source: undefined })
  if (parsed.error) return parsed
  const source = MANUAL_SOURCE_KEYS.includes(input.source) ? input.source : 'boshqa'
  return { value: { ...parsed.value, source }, comment: clip(input.comment, 500) }
}

/** opts.by — kim qo'shdi (qo'lda bo'lsa operator nomi), opts.comment — ixtiyoriy izoh. */
export async function createLead(parsed, now = new Date(), opts = {}) {
  const by = opts.by || 'sayt'
  const comment = opts.comment || ''
  const store = await openStore('crm')
  const at = now.toISOString()
  const out = await updateDocument(store, DOC, emptyDoc(), (doc) => {
    const existing = doc.leads.find((l) => l.phone === parsed.phone)
    if (existing) {
      existing.repeatCount = (existing.repeatCount || 0) + 1
      existing.updatedAt = at
      existing.history.push({ at, by, from: existing.status, to: existing.status, comment: opts.by ? ['Qayta murojaat (qo‘lda qo‘shildi)', comment].filter(Boolean).join('. ') : 'Qayta ariza qoldirdi' })
      return { id: existing.id, duplicate: true }
    }
    const lead = {
      id: randomUUID(),
      ...parsed,
      status: 'new',
      createdAt: at,
      updatedAt: at,
      repeatCount: 0,
      lastComment: comment || null,
      history: [{ at, by, from: null, to: 'new', comment }],
    }
    doc.leads.push(lead)
    return { id: lead.id, duplicate: false }
  })
  return { id: out.id, duplicate: out.duplicate }
}

export async function listLeads() {
  const store = await openStore('crm')
  const cur = await store.getWithEtag(DOC)
  const leads = cur?.data?.leads || []
  return leads.map(normalizeLead).slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}


/**
 * patch: { status?, comment?, tariff?, nextContactAt?, amount?, rejectReason? }
 * - amount: so'mdagi summa (null = o'chirish); rejectReason: rad etish sababi (faqat "Rad etdi" statusida saqlanadi);
 * - operator (owner): lid bilan birinchi aloqa qilgan foydalanuvchi o'zi biriktiriladi;
 * - status o'zgarmasdan ham faqat izoh yozish mumkin (har bir qo'ng'iroq natijasi tarixda alohida qoladi);
 * - nextContactAt: ISO vaqt = keyingi aloqa eslatmasi, null = eslatmani o'chirish;
 * - "Sotildi"/"Rad etdi"/"Keyingi oqim" bo'lsa eslatma o'z-o'zidan o'chadi.
 * Tarix yozuvi: kind 'contact' (status/izoh) yoki 'reminder' (faqat eslatma qo'yildi) — "bog'langan vaqt" faqat 'contact' dan hisoblanadi.
 */
export async function updateLead(id, patch, by, now = new Date()) {
  if (patch.status !== undefined) patch = { ...patch, status: fixStatus(patch.status) } // eski ilovalar "called/agreed" yuborsa ham qabul qilinadi
  if (patch.status !== undefined && !STATUS_KEYS.includes(patch.status)) return { error: 'Status noto‘g‘ri', code: 400 }
  if (patch.tariff !== undefined && patch.tariff !== null && !TARIFF_KEYS.includes(patch.tariff)) return { error: 'Tarif noto‘g‘ri', code: 400 }
  let next // undefined = tegilmaydi, null = o'chirish, string = ISO
  if (patch.nextContactAt !== undefined) {
    if (patch.nextContactAt === null || patch.nextContactAt === '') next = null
    else {
      const d = new Date(patch.nextContactAt)
      if (Number.isNaN(+d)) return { error: 'Keyingi aloqa vaqti noto‘g‘ri', code: 400 }
      next = d.toISOString()
    }
  }
  let amount // undefined = tegilmaydi, null = o'chirish, son = summa
  if (patch.amount !== undefined) {
    if (patch.amount === null || patch.amount === '') amount = null
    else {
      amount = Math.round(Number(patch.amount))
      if (!Number.isFinite(amount) || amount < 0 || amount > LIMITS.amount) return { error: 'Summa noto‘g‘ri', code: 400 }
    }
  }
  const reason = patch.rejectReason === undefined ? undefined : clip(patch.rejectReason, LIMITS.reason)
  const comment = patch.comment === undefined ? undefined : clip(patch.comment, LIMITS.comment)
  const at = now.toISOString()
  const store = await openStore('crm')
  const out = await updateDocument(store, DOC, emptyDoc(), (doc) => {
    const lead = doc.leads.find((l) => l.id === id)
    if (!lead) return { abort: true, error: 'Lid topilmadi', code: 404 }
    const from = fixStatus(lead.status)
    const prevNext = lead.nextContactAt || null
    if (patch.status !== undefined) lead.status = patch.status
    if (patch.tariff !== undefined) lead.tariff = patch.tariff
    if (amount !== undefined) {
      if (amount === null) delete lead.amount
      else lead.amount = amount
    }
    if (reason !== undefined) {
      if (reason) lead.rejectReason = reason
      else delete lead.rejectReason
    }
    if (lead.status !== 'rejected') delete lead.rejectReason

    if (next !== undefined) {
      lead.nextContactAt = next
      lead.nextContactNote = next ? comment || (next === prevNext ? lead.nextContactNote || '' : '') : ''
      if (!next) { delete lead.nextContactAt; delete lead.nextContactNote }
    }
    if (FINAL_STATUSES.includes(lead.status)) { delete lead.nextContactAt; delete lead.nextContactNote }
    const scheduled = lead.nextContactAt && lead.nextContactAt !== prevNext ? lead.nextContactAt : null

    const isContact = patch.status !== undefined || Boolean(comment)
    if (isContact && !lead.owner && by && by !== 'sayt') lead.owner = by
    if (isContact || scheduled) {
      const entry = { at, by, from, to: lead.status, comment: comment || '', kind: isContact ? 'contact' : 'reminder' }
      if (scheduled) entry.next = scheduled
      lead.history.push(entry)
    }
    if (comment) lead.lastComment = { text: comment, at, by }
    lead.updatedAt = at
    return { lead }
  })
  return out.abort ? { error: out.error, code: out.code } : { lead: normalizeLead(out.lead) }
}

export async function deleteLead(id) {
  let removed = null
  const store = await openStore('crm')
  const out = await updateDocument(store, DOC, emptyDoc(), (doc) => {
    const i = doc.leads.findIndex((l) => l.id === id)
    if (i < 0) return { abort: true, error: 'Lid topilmadi', code: 404 }
    removed = doc.leads[i]
    doc.leads.splice(i, 1)
    return {}
  })
  if (!out.abort && removed) await removeLeadAudio(removed).catch(() => {})
  return out.abort ? { error: out.error, code: out.code } : { ok: true }
}

export { STATUS_LABEL }
