import { createHmac, createHash, timingSafeEqual } from 'node:crypto'
import { env } from './env.mjs'

export const COOKIE = 'crm_session'
const SESSION_SECONDS = 60 * 60 * 24 * 7

const b64u = (buf) => Buffer.from(buf).toString('base64url')
const fromB64u = (s) => Buffer.from(s, 'base64url')

function secret() {
  const s = env('CRM_JWT_SECRET')
  if (s.length < 32) throw new Error('CRM_JWT_SECRET sozlanmagan yoki 32 belgidan qisqa')
  return s
}

export const DEVICE_SECONDS = 60 * 60 * 24 * 90

export function signSession(username, now = Date.now(), seconds = SESSION_SECONDS) {
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const iat = Math.floor(now / 1000)
  const payload = b64u(JSON.stringify({ sub: username, iat, exp: iat + seconds }))
  const sig = b64u(createHmac('sha256', secret()).update(`${header}.${payload}`).digest())
  return `${header}.${payload}.${sig}`
}

export function verifySession(token, now = Date.now()) {
  if (typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, payload, sig] = parts
  const expected = createHmac('sha256', secret()).update(`${header}.${payload}`).digest()
  const given = fromB64u(sig)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const body = JSON.parse(fromB64u(payload).toString('utf8'))
    if (!body.sub || typeof body.exp !== 'number' || body.exp * 1000 < now) return null
    return { username: body.sub }
  } catch {
    return null
  }
}

function parseCookies(header) {
  const out = {}
  for (const part of (header || '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

/** So'rovdagi sessiyani qaytaradi yoki null. */
export function getSession(req) {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') || '')
  if (m) {
    const s = verifySession(m[1])
    if (s) return { ...s, bearer: true }
  }
  const token = parseCookies(req.headers.get('cookie'))[COOKIE]
  return token ? verifySession(token) : null
}

export function sessionCookie(req, token, maxAge = SESSION_SECONDS) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`
}

/** Login kaliti: telefon raqam bo'lsa oxirgi 9 raqam (+998 (91) 114-05-88 → 911440588), aks holda kichik harfli matn. */
export function loginKey(raw) {
  const text = String(raw || '').trim()
  const digits = text.replace(/\D/g, '')
  if (digits && /^[\d\s()+-]+$/.test(text) && (digits.length === 9 || (digits.length === 12 && digits.startsWith('998')))) return digits.slice(-9)
  return text.toLowerCase()
}

/** Foydalanuvchilar: CRM_ADMIN_USER/PASSWORD + CRM_EXTRA_USERS="a:p;b:q" */
export function configuredUsers() {
  const users = new Map()
  const admin = env('CRM_ADMIN_USER').trim()
  const adminPass = env('CRM_ADMIN_PASSWORD')
  if (admin && adminPass) users.set(loginKey(admin), { name: admin, password: adminPass })
  for (const pair of env('CRM_EXTRA_USERS').split(';')) {
    const i = pair.indexOf(':')
    if (i > 0) {
      const name = pair.slice(0, i).trim()
      const password = pair.slice(i + 1)
      if (name && password) users.set(loginKey(name), { name, password })
    }
  }
  return users
}

const digest = (s) => createHash('sha256').update(String(s)).digest()

/** Vaqt bo'yicha bir xil taqqoslash; foydalanuvchi topilmasa ham ish hajmi teng. */
export function checkCredentials(username, password) {
  const user = configuredUsers().get(loginKey(username))
  const expected = digest(user ? user.password : '\u0000no-such-user')
  const ok = timingSafeEqual(digest(password), expected)
  return user && ok ? user.name : null
}

/** Himoyalangan so'rovlar: sessiya + CSRF sarlavhasi (o'zgartiruvchi metodlar uchun). */
export function requireSession(req, { mutating = false } = {}) {
  const session = getSession(req)
  if (!session) return { error: 'unauthorized' }
  // Bearer token brauzer tomonidan avtomatik yuborilmaydi (CSRF xavfi yo'q); cookie uchun sarlavha shart.
  if (mutating && !session.bearer && req.headers.get('x-requested-with') !== 'crm') return { error: 'csrf' }
  return { session }
}
