// POST /api/calls/:leadId           — yozuv yuklash (xom audio tanasi; sarlavhalar: x-call-at, x-call-duration, x-call-key)
// GET  /api/calls/:leadId/:callId   — audioni eshitish (sessiya kerak, Range qo'llanadi)
import { requireSession } from '../lib/auth.mjs'
import { fail, json } from '../lib/http.mjs'
import { addCall, getCallAudio, MAX_AUDIO_BYTES } from '../lib/calls.mjs'

export default async function handler(req) {
  const parts = new URL(req.url).pathname.replace(/\/+$/, '').split('/') // ['', 'api', 'calls', leadId, callId?]
  const leadId = parts[3]
  const callId = parts[4]
  if (!leadId) return fail(404, 'Topilmadi')

  const mutating = req.method !== 'GET'
  const auth = requireSession(req, { mutating })
  if (auth.error === 'unauthorized') return fail(401, 'Kirish talab etiladi')
  if (auth.error) return fail(403, 'Ruxsat yo‘q')

  if (req.method === 'POST' && !callId) {
    const bytes = Buffer.from(await req.arrayBuffer())
    if (bytes.length > MAX_AUDIO_BYTES) return fail(413, 'Fayl juda katta')
    const res = await addCall(leadId, {
      at: req.headers.get('x-call-at'),
      durationSec: req.headers.get('x-call-duration'),
      key: req.headers.get('x-call-key'),
      mime: req.headers.get('content-type'),
      bytes: req.headers.get('x-call-nofile') === '1' ? null : bytes,
      by: auth.session.username,
    })
    return res.error ? fail(res.code, res.error) : json(res, 201)
  }

  if (req.method === 'GET' && callId) {
    const row = await getCallAudio(leadId, callId)
    if (!row) return fail(404, 'Yozuv topilmadi')
    const total = row.bytes.length
    const headers = { 'content-type': row.mime, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3600' }
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '')
    if (m && (m[1] || m[2])) {
      let start = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]))
      let end = m[1] && m[2] ? Number(m[2]) : total - 1
      end = Math.min(end, total - 1)
      if (start > end || start >= total) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } })
      return new Response(row.bytes.subarray(start, end + 1), { status: 206, headers: { ...headers, 'content-range': `bytes ${start}-${end}/${total}`, 'content-length': String(end - start + 1) } })
    }
    return new Response(row.bytes, { status: 200, headers: { ...headers, 'content-length': String(total) } })
  }

  return fail(405, 'Metod qo‘llanmaydi')
}

export const config = { path: ['/api/calls/:leadId', '/api/calls/:leadId/:callId'] }
