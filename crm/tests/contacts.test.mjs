import { test } from 'node:test'
import assert from 'node:assert/strict'
import { commentsOf, contactInfo, formatDuration, parseWhen, reminderState, REMIND_BEFORE_MS } from '../src/lib/contacts.js'

const lead = (history, extra = {}) => ({ id: '1', createdAt: '2026-12-20T10:00:00.000Z', history, ...extra })
const H = (at, o = {}) => ({ at, by: '911440588', from: 'new', to: 'no_answer', comment: '', ...o })

test('bog‘langan vaqt: javob bermagan urinish emas, haqiqiy gaplashilgan paytdagi izoh vaqti olinadi', () => {
  const l = lead([
    { at: '2026-12-20T10:00:00.000Z', by: 'sayt', from: null, to: 'new', comment: '' },
    { at: '2026-12-20T10:05:00.000Z', by: 'sayt', from: 'new', to: 'new', comment: 'Qayta ariza qoldirdi' },
    H('2026-12-20T10:40:00.000Z', { to: 'no_answer', comment: 'Javob bermadi', kind: 'contact' }),
    H('2026-12-20T11:00:00.000Z', { to: 'no_answer', kind: 'reminder', next: '2026-12-21T15:00:00.000Z' }),
    H('2026-12-21T15:02:00.000Z', { from: 'no_answer', to: 'negotiation', comment: 'Gaplashdik, narxni so‘radi', kind: 'contact' }),
    H('2026-12-21T16:00:00.000Z', { from: 'negotiation', to: 'agreed', comment: 'To‘lov qildi', kind: 'contact' }),
  ])
  const c = contactInfo(l, +new Date('2026-12-22T00:00:00Z'))
  assert.equal(c.count, 3)
  assert.equal(c.noAnswer, 1)
  assert.equal(c.talkedAt, '2026-12-21T15:02:00.000Z') // 10:40 dagi "javob bermadi" emas
  assert.equal(c.reactionMs, +new Date('2026-12-21T15:02:00Z') - +new Date('2026-12-20T10:00:00Z'))
  assert.equal(c.waitingMs, null)
  assert.deepEqual(commentsOf(l).map((h) => h.comment), ['To‘lov qildi', 'Gaplashdik, narxni so‘radi', 'Javob bermadi'])
})

test('gaplashilmagan lid: faqat javob bermagan urinishlar — kutish vaqti hisoblanadi', () => {
  const l = lead([
    { at: '2026-12-20T10:00:00.000Z', by: 'sayt', from: null, to: 'new', comment: '' },
    H('2026-12-20T11:00:00.000Z', { to: 'no_answer', comment: 'Ko‘tarmadi', kind: 'contact' }),
    H('2026-12-20T11:30:00.000Z', { from: 'no_answer', to: 'no_answer', comment: 'Yana ko‘tarmadi', kind: 'contact' }),
  ])
  const c = contactInfo(l, +new Date('2026-12-20T12:30:00Z'))
  assert.equal(c.talkedAt, null)
  assert.equal(c.noAnswer, 2)
  assert.equal(c.waitingMs, 150 * 60_000)
  assert.equal(formatDuration(c.waitingMs), '2 soat 30 daq')
  // hech kim tegmagan lid
  const fresh = contactInfo(lead([{ at: '2026-12-20T10:00:00.000Z', by: 'sayt', from: null, to: 'new', comment: '' }]), +new Date('2026-12-20T10:20:00Z'))
  assert.equal(fresh.count, 0)
  assert.equal(fresh.waitingMs, 20 * 60_000)
})

test('eslatma holatlari: 10 daqiqa oldin "soon", o‘tgach "overdue"', () => {
  const at = new Date('2026-12-21T15:00:00Z')
  const l = { nextContactAt: at.toISOString() }
  const t = (offsetMin) => reminderState(l, +at + offsetMin * 60_000)?.kind
  assert.equal(t(-180), 'today')
  assert.equal(t(-11), 'today')
  assert.equal(t(-10), 'soon')
  assert.equal(t(-1), 'soon')
  assert.equal(t(1), 'overdue')
  assert.equal(REMIND_BEFORE_MS, 600000)
  assert.equal(reminderState({}, Date.now()), null)
})

test('izohdan vaqtni ajratish', () => {
  const now = new Date(2026, 11, 21, 13, 0) // 21.12.2026 13:00 (mahalliy)
  const eq = (text, y, mo, d, h, mi) => { const r = parseWhen(text, now); assert.ok(r, text); assert.deepEqual([r.getFullYear(), r.getMonth(), r.getDate(), r.getHours(), r.getMinutes()], [y, mo, d, h, mi], text) }
  eq('Ertaga 20:00 da qo‘ng‘iroq qiling', 2026, 11, 22, 20, 0)
  eq('bugun 18.30 da aloqaga chiqaman', 2026, 11, 21, 18, 30)
  eq('indinga soat 10 da', 2026, 11, 23, 10, 0)
  eq('20:00', 2026, 11, 21, 20, 0)   // faqat soat, hali o'tmagan — bugun
  eq('09:15 da', 2026, 11, 22, 9, 15) // o'tib ketgan — ertaga
  assert.equal(parseWhen('narxni so‘radi', now), null)
  assert.equal(parseWhen('3 marta qo‘ng‘iroq qildim', now), null)
})
