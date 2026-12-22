// GET /api/settings — joylar soni va reklama xarajatlari; PUT /api/settings — o'zgartirish (sessiya kerak)
import { requireSession } from '../lib/auth.mjs'
import { json, fail, readJson } from '../lib/http.mjs'
import { getSettings, updateSettings } from '../lib/settings.mjs'

export default async function handler(req) {
  const auth = requireSession(req, { mutating: req.method !== 'GET' })
  if (auth.error === 'unauthorized') return fail(401, 'Kirish talab etiladi')
  if (auth.error) return fail(403, 'Ruxsat yo‘q')

  if (req.method === 'GET') return json({ settings: await getSettings() })
  if (req.method === 'PUT') {
    const body = await readJson(req)
    if (!body) return fail(400, 'So‘rov noto‘g‘ri')
    const res = await updateSettings(body)
    return res.error ? fail(res.code, res.error) : json({ settings: res.settings })
  }
  return fail(405, 'Metod qo‘llanmaydi')
}

export const config = { path: '/api/settings' }
