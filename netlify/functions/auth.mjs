// /api/auth/login | /api/auth/logout | /api/auth/me
import { checkCredentials, signSession, sessionCookie, getSession } from '../lib/auth.mjs'
import { json, fail, readJson, clientIp } from '../lib/http.mjs'
import { rateLimit, resetLimit } from '../lib/ratelimit.mjs'

const LOGIN_MAX = 5
const LOGIN_WINDOW_MS = 15 * 60 * 1000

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
    const ip = clientIp(req, context)
    const rl = await rateLimit({ scope: 'login', id: ip, max: LOGIN_MAX, windowMs: LOGIN_WINDOW_MS })
    if (!rl.allowed) {
      return fail(429, `Juda ko‘p urinish. ${Math.ceil(rl.retryAfter / 60)} daqiqadan keyin qayta urining`, { 'retry-after': String(rl.retryAfter) })
    }
    const user = checkCredentials(body.username, body.password)
    if (!user) return fail(401, 'Login yoki parol noto‘g‘ri')
    await resetLimit({ scope: 'login', id: ip })
    return json({ user }, 200, { 'set-cookie': sessionCookie(req, signSession(user)) })
  }

  return fail(404, 'Topilmadi')
}

export const config = { path: ['/api/auth/login', '/api/auth/logout', '/api/auth/me'] }
