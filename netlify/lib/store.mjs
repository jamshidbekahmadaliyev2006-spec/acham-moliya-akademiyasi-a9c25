// Saqlash qatlami. Prod: Netlify Blobs (shartli yozish bilan). Test/lokal: xotira (CRM_STORE=memory).
import { env } from './env.mjs'

const memory = new Map() // `${store}/${key}` -> { value, etag }
let etagCounter = 0

function memoryStore(name) {
  const k = (key) => `${name}/${key}`
  return {
    async getWithEtag(key) {
      const row = memory.get(k(key))
      return row ? { data: structuredClone(row.value), etag: row.etag } : null
    },
    async set(key, value, { onlyIfMatch, onlyIfNew } = {}) {
      const row = memory.get(k(key))
      if (onlyIfNew && row) return { modified: false }
      if (onlyIfMatch !== undefined && (!row || row.etag !== onlyIfMatch)) return { modified: false }
      const etag = `e${++etagCounter}`
      memory.set(k(key), { value: structuredClone(value), etag })
      return { modified: true, etag }
    },
  }
}

function blobsStore(name, getStore) {
  const store = getStore({ name, consistency: 'strong' })
  return {
    async getWithEtag(key) {
      const res = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' })
      return res ? { data: res.data, etag: res.etag } : null
    },
    async set(key, value, opts = {}) {
      const options = {}
      if (opts.onlyIfNew) options.onlyIfNew = true
      if (opts.onlyIfMatch !== undefined) options.onlyIfMatch = opts.onlyIfMatch
      const res = await store.set(key, JSON.stringify(value), options)
      return { modified: res?.modified !== false, etag: res?.etag }
    },
  }
}

export async function openStore(name) {
  if (env('CRM_STORE') === 'memory') return memoryStore(name)
  const { getStore } = await import('@netlify/blobs')
  return blobsStore(name, getStore)
}

/** Optimistik bir-vaqtlilik: o'qi -> o'zgartir -> shartli yoz, to'qnashuvda qayta urin. */
export async function updateDocument(store, key, fallback, mutate, attempts = 6) {
  for (let i = 0; i < attempts; i++) {
    const cur = await store.getWithEtag(key)
    const draft = cur ? cur.data : structuredClone(fallback)
    const result = await mutate(draft)
    if (result?.abort) return result
    const res = cur
      ? await store.set(key, draft, { onlyIfMatch: cur.etag })
      : await store.set(key, draft, { onlyIfNew: true })
    if (res.modified) return { ...result, doc: draft }
  }
  throw new Error('Saqlashda to‘qnashuv: qayta urinib ko‘ring')
}

export function __resetMemoryStore() {
  memory.clear()
}
