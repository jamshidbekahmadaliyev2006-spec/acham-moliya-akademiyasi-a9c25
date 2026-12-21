// /api/auth/login | /api/auth/logout | /api/auth/me
import { checkCredentials, signSession, sessionCookie, getSession, DEVICE_SECONDS } from '../lib/auth.mjs'
import { json, fail, readJson } from '../lib/http.mjs'

// Vaqt bilan bloklash yo'q. Har bir xato urinishdan keyin qisqa kutish parolni tez-tez sinab ko'rishni sekinlashtiradi.
const FAIL_DELAY_MS = 1000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export default async function handler(req, context) {
  const action = new URL(req.url).pathname.replace(/\/+$/, '').split('/').pop()

  if (action === 'me' && req.method === 'GET') {
    const s = getSession(req)
    return s ? json({ user: s.username }) : fail(401, 'Kirish talab etiladi')
  }

  if (action === 'logout' && req.method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie(req, '', 0) })
  }

  if (action === 'login' && req.method === 'POST') {
    if (req.headers.get('x-requested-with') !== 'crm') return fail(403, 'Ruxsat yo‘q')
    const body = await readJson(req)
    if (!body) return fail(400, 'So‘rov noto‘g‘ri')
    const user = checkCredentials(body.username, body.password)
    if (!user) {
      await sleep(FAIL_DELAY_MS)
      return fail(401, 'Login yoki parol noto‘g‘ri')
    }
    if (body.device === true) {
      // Mobil ilova: cookie o'rniga 90 kunlik token (ilova uni xavfsiz xotirada saqlaydi).
      return json({ user, token: signSession(user, Date.now(), DEVICE_SECONDS) })
    }
    return json({ user }, 200, { 'set-cookie': sessionCookie(req, signSession(user)) })
  }

  return fail(404, 'Topilmadi')
}

export const config = { path: ['/api/auth/login', '/api/auth/logout', '/api/auth/me'] }
