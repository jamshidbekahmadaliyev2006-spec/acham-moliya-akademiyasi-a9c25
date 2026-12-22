// Qo'ng'iroq yozuvlari: metadata lid ichida (lead.calls), audio alohida omborda.
import { randomUUID } from 'node:crypto'
import { openStore, updateDocument, putBlob, getBlob, delBlob } from './store.mjs'

const DOC = 'leads'
const BLOB = 'call-audio'
export const MAX_AUDIO_BYTES = 5_500_000 // Netlify funksiyasi so'rovi ~6 MB gacha
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n)
const MIME_OK = /^audio\/[a-z0-9.+-]+$/i

/** bytes — audio (yoki null: faqat metadata). key — fayl belgisi, takroriy yuklashni to'xtatadi. */
export async function addCall(leadId, { at, durationSec, key, mime, bytes, by }) {
  const when = new Date(at)
  const startedAt = Number.isNaN(+when) ? new Date() : when
  const dur = Math.max(0, Math.min(6 * 3600, Math.round(Number(durationSec) || 0)))
  const hasAudio = Boolean(bytes && bytes.length)
  if (hasAudio && bytes.length > MAX_AUDIO_BYTES) return { error: 'Fayl juda katta', code: 413 }
  const id = randomUUID()
  const safeMime = MIME_OK.test(mime || '') ? mime : 'audio/mpeg'
  const store = await openStore('crm')
  const out = await updateDocument(store, DOC, { leads: [] }, (doc) => {
    const lead = doc.leads.find((l) => l.id === leadId)
    if (!lead) return { abort: true, error: 'Lid topilmadi', code: 404 }
    lead.calls ||= []
    const k = clean(key, 200)
    if (k && lead.calls.some((c) => c.key === k)) return { abort: true, duplicate: true }
    lead.calls.push({ id, key: k || undefined, at: startedAt.toISOString(), durationSec: dur, by: clean(by, 60), hasAudio, mime: hasAudio ? safeMime : undefined, size: hasAudio ? bytes.length : 0, uploadedAt: new Date().toISOString() })
    lead.calls.sort((a, b) => b.at.localeCompare(a.at))
    return {}
  })
  if (out.duplicate) return { ok: true, duplicate: true }
  if (out.abort) return { error: out.error, code: out.code }
  if (hasAudio) await putBlob(BLOB, `${leadId}/${id}`, bytes, { mime: safeMime })
  return { ok: true, id }
}

export async function getCallAudio(leadId, callId) {
  const row = await getBlob(BLOB, `${leadId}/${callId}`)
  return row ? { bytes: row.bytes, mime: row.meta?.mime || 'audio/mpeg' } : null
}

export async function removeLeadAudio(lead) {
  for (const c of lead?.calls || []) if (c.hasAudio) await delBlob(BLOB, `${lead.id}/${c.id}`)
}
