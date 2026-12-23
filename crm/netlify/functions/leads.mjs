// POST /api/leads            — ommaviy (landing formasi)
// GET  /api/leads            — ro'yxat (sessiya kerak)
// PATCH/DELETE /api/leads/:id — o'zgartirish/o'chirish (sessiya kerak)
import { requireSession } from '../lib/auth.mjs'
import { json, fail, readJson, clientIp, corsHeaders } from '../lib/http.mjs'
import { rateLimit } from '../lib/ratelimit.mjs'
import { parseNewLead, parseManualLead, createLead, listLeads, updateLead, deleteLead } from '../lib/leads.mjs'

const LEAD_MAX_PER_HOUR = 10

export default async function handler(req, context) {
  const url = new URL(req.url)
  const id = url.pathname.replace(/\/+$/, '').split('/')[3] // ['', 'api', 'leads', id]
  const cors = corsHeaders(req)

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

  // --- Qo'lda lid qo'shish (CRM ichidan, sessiya bilan) ---
  // Landing bu sarlavhani yubormaydi, shuning uchun ommaviy forma yo'li o'zgarmaydi.
  if (req.method === 'POST' && !id && req.headers.get('x-requested-with') === 'crm') {
    const auth = requireSession(req, { mutating: true })
    if (auth.error === 'unauthorized') return fail(401, 'Kirish talab etiladi', cors)
    if (auth.error) return fail(403, 'Ruxsat yo‘q', cors)
    const body = await readJson(req)
    if (!body) return fail(400, 'So‘rov noto‘g‘ri', cors)
    const parsed = parseManualLead(body)
    if (parsed.error) return fail(400, parsed.error, cors)
    const res = await createLead(parsed.value, new Date(), { by: auth.session.username, comment: parsed.comment })
    return json({ ok: true, duplicate: res.duplicate, id: res.id }, 201, cors)
  }

  // --- Ommaviy: yangi ariza ---
  if (req.method === 'POST' && !id) {
    // Landing JSON'ni text/plain bilan yuboradi (preflight bo'lmasligi uchun) — ikkalasi ham o'qiladi.
    const body = await readJson(req)
    if (!body) return fail(400, 'So‘rov noto‘g‘ri', cors)
    if (body.company) return json({ ok: true }, 200, cors) // honeypot: botga muvaffaqiyat ko'rsatamiz, saqlamaymiz
    const rl = await rateLimit({ scope: 'lead', id: clientIp(req, context), max: LEAD_MAX_PER_HOUR, windowMs: 3600_000 })
    if (!rl.allowed) return fail(429, 'Juda ko‘p so‘rov', { ...cors, 'retry-after': String(rl.retryAfter) })
    const parsed = parseNewLead(body)
    if (parsed.error) return fail(400, parsed.error, cors)
    const res = await createLead(parsed.value)
    return json({ ok: true, duplicate: res.duplicate }, 201, cors)
  }

  // --- Quyidagilar faqat tizimga kirganlar uchun ---
  const mutating = req.method !== 'GET'
  const auth = requireSession(req, { mutating })
  if (auth.error === 'unauthorized') return fail(401, 'Kirish talab etiladi')
  if (auth.error) return fail(403, 'Ruxsat yo‘q')

  if (req.method === 'GET' && !id) return json({ leads: await listLeads() })

  if (req.method === 'PATCH' && id) {
    const body = await readJson(req)
    if (!body) return fail(400, 'So‘rov noto‘g‘ri')
    const res = await updateLead(id, body, auth.session.username)
    return res.error ? fail(res.code, res.error) : json({ lead: res.lead })
  }

  if (req.method === 'DELETE' && id) {
    const res = await deleteLead(id)
    return res.error ? fail(res.code, res.error) : json({ ok: true })
  }

  return fail(405, 'Metod qo‘llanmaydi')
}

export const config = { path: ['/api/leads', '/api/leads/:id'] }
