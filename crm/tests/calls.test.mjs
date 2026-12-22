import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.CRM_STORE = 'memory'
process.env.CRM_ADMIN_USER = '911440588'
process.env.CRM_ADMIN_PASSWORD = 'test-parol-123'
process.env.CRM_JWT_SECRET = 'test-uchun-uzun-maxfiy-qator-0123456789abcdef'

const auth = (await import('../netlify/functions/auth.mjs')).default
const leads = (await import('../netlify/functions/leads.mjs')).default
const calls = (await import('../netlify/functions/calls.mjs')).default
const { createLead, parseNewLead } = await import('../netlify/lib/leads.mjs')
const { __resetMemoryStore } = await import('../netlify/lib/store.mjs')

const BASE = 'https://crm.example'
const req = (fn, path, init = {}) => fn(new Request(BASE + path, init), { ip: '1.1.1.1' })
async function login() {
  const r = await req(auth, '/api/auth/login', { method: 'POST', body: JSON.stringify({ username: '911440588', password: 'test-parol-123' }), headers: { 'x-requested-with': 'crm' } })
  return r.headers.get('set-cookie').split(';')[0]
}
const w = (cookie, extra = {}) => ({ cookie, 'x-requested-with': 'crm', ...extra })

beforeEach(() => __resetMemoryStore())

async function newLead() {
  await createLead(parseNewLead({ name: 'Ali Valiyev', phone: '+998901234567' }).value)
  const cookie = await login()
  const list = await (await req(leads, '/api/leads', { headers: { cookie } })).json()
  return { cookie, id: list.leads[0].id }
}

test('yozuv yuklash, ro‘yxatda ko‘rinish, eshitish va Range', async () => {
  const { cookie, id } = await newLead()
  const audio = Buffer.from('0123456789abcdefghij')
  const up = await req(calls, `/api/calls/${id}`, { method: 'POST', body: audio, headers: w(cookie, { 'content-type': 'audio/mp4', 'x-call-at': '2026-12-23T10:00:00Z', 'x-call-duration': '125', 'x-call-key': 'rec1.m4a|20' }) })
  assert.equal(up.status, 201)
  const callId = (await up.json()).id
  const list = await (await req(leads, '/api/leads', { headers: { cookie } })).json()
  const c = list.leads[0].calls[0]
  assert.equal(c.durationSec, 125); assert.equal(c.hasAudio, true); assert.equal(c.by, '911440588')
  const full = await req(calls, `/api/calls/${id}/${callId}`, { headers: { cookie } })
  assert.equal(full.status, 200); assert.equal(full.headers.get('content-type'), 'audio/mp4')
  assert.equal(Buffer.from(await full.arrayBuffer()).toString(), audio.toString())
  const part = await req(calls, `/api/calls/${id}/${callId}`, { headers: { cookie, range: 'bytes=5-9' } })
  assert.equal(part.status, 206); assert.equal(await part.text(), '56789')
  assert.equal(part.headers.get('content-range'), 'bytes 5-9/20')
})

test('takroriy kalit ikki marta saqlanmaydi; faqat metadata ham mumkin', async () => {
  const { cookie, id } = await newLead()
  const h = w(cookie, { 'content-type': 'audio/mpeg', 'x-call-at': '2026-12-23T10:00:00Z', 'x-call-duration': '30', 'x-call-key': 'same' })
  await req(calls, `/api/calls/${id}`, { method: 'POST', body: Buffer.from('abc'), headers: h })
  const again = await req(calls, `/api/calls/${id}`, { method: 'POST', body: Buffer.from('abc'), headers: h })
  assert.equal((await again.json()).duplicate, true)
  await req(calls, `/api/calls/${id}`, { method: 'POST', body: Buffer.from(''), headers: { ...h, 'x-call-key': 'meta', 'x-call-nofile': '1' } })
  const list = await (await req(leads, '/api/leads', { headers: { cookie } })).json()
  assert.equal(list.leads[0].calls.length, 2)
  assert.equal(list.leads[0].calls.filter((c) => !c.hasAudio).length, 1)
})

test('sessiyasiz yuklash va eshitish mumkin emas; lid o‘chsa audio ham o‘chadi', async () => {
  const { cookie, id } = await newLead()
  assert.equal((await req(calls, `/api/calls/${id}`, { method: 'POST', body: Buffer.from('x') })).status, 401)
  const up = await req(calls, `/api/calls/${id}`, { method: 'POST', body: Buffer.from('xyz'), headers: w(cookie, { 'content-type': 'audio/mpeg', 'x-call-at': '2026-12-23T10:00:00Z' }) })
  const callId = (await up.json()).id
  assert.equal((await req(calls, `/api/calls/${id}/${callId}`)).status, 401)
  assert.equal((await req(leads, `/api/leads/${id}`, { method: 'DELETE', headers: w(cookie) })).status, 200)
  assert.equal((await req(calls, `/api/calls/${id}/${callId}`, { headers: { cookie } })).status, 404)
})
