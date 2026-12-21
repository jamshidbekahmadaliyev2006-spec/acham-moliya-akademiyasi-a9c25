import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.CRM_STORE = 'memory'
process.env.CRM_ADMIN_USER = '911440588'
process.env.CRM_ADMIN_PASSWORD = 'test-parol-123'
process.env.CRM_JWT_SECRET = 'test-uchun-uzun-maxfiy-qator-0123456789abcdef'
process.env.CRM_ALLOWED_ORIGINS = 'https://landing.example'

const auth = (await import('../netlify/functions/auth.mjs')).default
const leads = (await import('../netlify/functions/leads.mjs')).default
const { __resetMemoryStore } = await import('../netlify/lib/store.mjs')

const BASE = 'https://crm.example'
const call = (fn, path, { method = 'GET', body, headers = {}, ip = '1.1.1.1' } = {}) =>
  fn(new Request(BASE + path, { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers }), { ip })

async function login(ip) {
  const r = await call(auth, '/api/auth/login', { method: 'POST', body: { username: '+998 (91) 144-05-88', password: 'test-parol-123' }, headers: { 'x-requested-with': 'crm' }, ip })
  assert.equal(r.status, 200)
  return r.headers.get('set-cookie').split(';')[0]
}
const write = (cookie) => ({ cookie, 'x-requested-with': 'crm' })

beforeEach(() => __resetMemoryStore())

test('login: noto‘g‘ri parol 401, to‘g‘ri parol cookie beradi', async () => {
  const bad = await call(auth, '/api/auth/login', { method: 'POST', body: { username: '911440588', password: 'x' }, headers: { 'x-requested-with': 'crm' } })
  assert.equal(bad.status, 401)
  const cookie = await login()
  assert.match(cookie, /^crm_session=/)
  const me = await call(auth, '/api/auth/me', { headers: { cookie } })
  assert.equal((await me.json()).user, '911440588')
})

test('login: ketma-ket xatolar bloklamaydi, keyin to‘g‘ri parol kiradi', async () => {
  for (let i = 0; i < 3; i++) {
    const r = await call(auth, '/api/auth/login', { method: 'POST', body: { username: '911440588', password: 'x' }, headers: { 'x-requested-with': 'crm' }, ip: '9.9.9.9' })
    assert.equal(r.status, 401)
  }
  assert.match(await login('9.9.9.9'), /^crm_session=/)
})

test('lidlar ro‘yxati sessiyasiz 401', async () => {
  assert.equal((await call(leads, '/api/leads')).status, 401)
})

test('ommaviy ariza: yaratadi, CORS beradi, text/plain ham ishlaydi', async () => {
  const r = await call(leads, '/api/leads', {
    method: 'POST',
    headers: { origin: 'https://landing.example', 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ name: 'Ali Valiyev', phone: '+998 90 123 45 67', source: 'hero', utm_campaign: 'spring' }),
  })
  assert.equal(r.status, 201)
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://landing.example')
  const cookie = await login('2.2.2.2')
  const list = await (await call(leads, '/api/leads', { headers: { cookie } })).json()
  assert.equal(list.leads.length, 1)
  assert.equal(list.leads[0].phone, '+998901234567')
  assert.equal(list.leads[0].utm.campaign, 'spring')
})

test('begona origin uchun CORS sarlavhasi yo‘q', async () => {
  const r = await call(leads, '/api/leads', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })
  assert.equal(r.headers.get('access-control-allow-origin'), null)
})

test('tekshiruv: qisqa ism va noto‘g‘ri telefon 400', async () => {
  assert.equal((await call(leads, '/api/leads', { method: 'POST', body: { name: 'A', phone: '+998901234567' } })).status, 400)
  assert.equal((await call(leads, '/api/leads', { method: 'POST', body: { name: 'Ali', phone: '123' } })).status, 400)
})

test('honeypot: saqlanmaydi', async () => {
  await call(leads, '/api/leads', { method: 'POST', body: { name: 'Bot Bot', phone: '+998901234567', company: 'spam' } })
  const cookie = await login('3.3.3.3')
  assert.equal((await (await call(leads, '/api/leads', { headers: { cookie } })).json()).leads.length, 0)
})

test('takroriy telefon: yangi lid emas, tarixga yoziladi', async () => {
  const post = () => call(leads, '/api/leads', { method: 'POST', body: { name: 'Ali Valiyev', phone: '901234567' } })
  await post()
  const second = await (await post()).json()
  assert.equal(second.duplicate, true)
  const cookie = await login('4.4.4.4')
  const { leads: list } = await (await call(leads, '/api/leads', { headers: { cookie } })).json()
  assert.equal(list.length, 1)
  assert.equal(list[0].repeatCount, 1)
  assert.equal(list[0].history.length, 2)
})

test('status o‘zgartirish, izoh, CSRF himoyasi, o‘chirish', async () => {
  await call(leads, '/api/leads', { method: 'POST', body: { name: 'Ali Valiyev', phone: '901234567' } })
  const cookie = await login('5.5.5.5')
  const { leads: list } = await (await call(leads, '/api/leads', { headers: { cookie } })).json()
  const id = list[0].id

  const noCsrf = await call(leads, `/api/leads/${id}`, { method: 'PATCH', body: { status: 'called' }, headers: { cookie } })
  assert.equal(noCsrf.status, 403)

  const bad = await call(leads, `/api/leads/${id}`, { method: 'PATCH', body: { status: 'nope' }, headers: write(cookie) })
  assert.equal(bad.status, 400)

  const ok = await call(leads, `/api/leads/${id}`, { method: 'PATCH', body: { status: 'called', comment: 'Ertaga qo‘ng‘iroq' }, headers: write(cookie) })
  const { lead } = await ok.json()
  assert.equal(lead.status, 'called')
  assert.equal(lead.lastComment.text, 'Ertaga qo‘ng‘iroq')
  assert.equal(lead.history.at(-1).from, 'new')

  assert.equal((await call(leads, `/api/leads/${id}`, { method: 'DELETE', headers: write(cookie) })).status, 200)
  assert.equal((await call(leads, `/api/leads/${id}`, { method: 'DELETE', headers: write(cookie) })).status, 404)
})

test('soxta/muddati o‘tgan token qabul qilinmaydi', async () => {
  const r = await call(leads, '/api/leads', { headers: { cookie: 'crm_session=a.b.c' } })
  assert.equal(r.status, 401)
})

test('bir necha qo‘ng‘iroq: izohlar statussiz ham tarixda saqlanadi, eslatma qo‘yiladi va o‘chadi', async () => {
  await call(leads, '/api/leads', { method: 'POST', body: { name: 'Ali Valiyev', phone: '901234567' } })
  const cookie = await login('6.6.6.6')
  const get = async () => (await (await call(leads, '/api/leads', { headers: { cookie } })).json()).leads[0]
  const patch = async (id, body, now) => call(leads, `/api/leads/${id}`, { method: 'PATCH', body, headers: write(cookie) })
  const id = (await get()).id
  const next = '2026-12-22T15:00:00.000Z'

  // 1-qo'ng'iroq: javob bermadi + eslatma
  let r = await (await patch(id, { status: 'no_answer', comment: 'Ertaga 20:00 da qo‘ng‘iroq qiling', nextContactAt: next })).json()
  assert.equal(r.lead.nextContactAt, next)
  assert.equal(r.lead.nextContactNote, 'Ertaga 20:00 da qo‘ng‘iroq qiling')
  // 2-qo'ng'iroq: status o'sha-o'sha, faqat izoh — eslatma o'chiriladi
  r = await (await patch(id, { comment: 'Yana narx so‘radi', nextContactAt: null })).json()
  assert.equal(r.lead.status, 'no_answer')
  assert.equal(r.lead.nextContactAt, undefined)
  // 3-qo'ng'iroq: yana izoh
  await patch(id, { status: 'negotiation', comment: 'Premiumni xohlayapti', nextContactAt: next })
  const lead = await get()
  const comments = lead.history.filter((h) => h.comment && h.by !== 'sayt')
  assert.deepEqual(comments.map((h) => h.comment), ['Ertaga 20:00 da qo‘ng‘iroq qiling', 'Yana narx so‘radi', 'Premiumni xohlayapti'])
  assert.ok(comments.every((h) => h.kind === 'contact'))
  assert.equal(lead.nextContactAt, next)

  // faqat eslatma qo'yish — 'reminder' yozuvi, "bog'langan" hisobiga kirmaydi
  await patch(id, { nextContactAt: '2026-12-23T05:00:00.000Z' })
  assert.equal((await get()).history.at(-1).kind, 'reminder')

  // noto'g'ri vaqt rad etiladi
  assert.equal((await patch(id, { nextContactAt: 'ertaga' })).status, 400)

  // yakuniy status eslatmani o'chiradi
  r = await (await patch(id, { status: 'agreed', comment: 'To‘lov qildi' })).json()
  assert.equal(r.lead.nextContactAt, undefined)
})

test('mobil ilova: device login token beradi, Bearer bilan o‘qish/yozish ishlaydi, CSRF sarlavhasiz', async () => {
  const r = await call(auth, '/api/auth/login', { method: 'POST', body: { username: '911440588', password: 'test-parol-123', device: true }, headers: { 'x-requested-with': 'crm' }, ip: '5.5.5.5' })
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('set-cookie'), null)
  const { token } = await r.json()
  assert.ok(token)
  const bearer = { authorization: `Bearer ${token}` }
  assert.equal((await call(leads, '/api/leads', { headers: bearer })).status, 200)
  assert.equal((await call(leads, '/api/leads', { headers: { authorization: 'Bearer yaroqsiz.token.x' } })).status, 401)
  await call(leads, '/api/leads', { method: 'POST', body: { name: 'Ali Valiyev', phone: '+998901234567' } })
  const list = await (await call(leads, '/api/leads', { headers: bearer })).json()
  const patch = await call(leads, `/api/leads/${list.leads[0].id}`, { method: 'PATCH', body: { status: 'called', comment: 'gaplashdik' }, headers: bearer })
  assert.equal(patch.status, 200)
})
