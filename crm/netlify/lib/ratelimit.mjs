import { createHash } from 'node:crypto'
import { openStore, updateDocument } from './store.mjs'

const hash = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 32)

/**
 * Oynali hisoblagich. `hit(true)` urinishni hisoblaydi va ruxsat berilganini qaytaradi.
 * scope: 'login' | 'lead', id: IP (+ login nomi).
 */
export async function rateLimit({ scope, id, max, windowMs, now = Date.now() }) {
  const store = await openStore('ratelimit')
  const key = `${scope}-${hash(id)}`
  const out = await updateDocument(store, key, { hits: [] }, (doc) => {
    doc.hits = doc.hits.filter((t) => now - t < windowMs)
    if (doc.hits.length >= max) return { abort: true, allowed: false, retryAfter: Math.ceil((windowMs - (now - doc.hits[0])) / 1000) }
    doc.hits.push(now)
    return { allowed: true }
  })
  return { allowed: out.allowed, retryAfter: out.retryAfter || 0 }
}

/** Muvaffaqiyatli kirishdan keyin hisoblagichni tozalash. */
export async function resetLimit({ scope, id }) {
  const store = await openStore('ratelimit')
  const key = `${scope}-${hash(id)}`
  await updateDocument(store, key, { hits: [] }, (doc) => {
    doc.hits = []
  })
}
