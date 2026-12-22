import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeLead, fixStatus, STATUSES } from '../shared/constants.js'

test('eski statuslar: Qo‘ng‘iroq qilindi → Qayta aloqa, Kelishildi → To‘lov kutilmoqda (status va tarix)', () => {
  assert.equal(fixStatus('called'), 'no_answer')
  assert.equal(fixStatus('agreed'), 'payment')
  assert.equal(fixStatus('sold'), 'sold')
  const l = normalizeLead({ status: 'agreed', history: [{ from: 'new', to: 'called' }, { from: 'called', to: 'agreed' }] })
  assert.equal(l.status, 'payment')
  assert.deepEqual(l.history.map((h) => [h.from, h.to]), [['new', 'no_answer'], ['no_answer', 'payment']])
})

test('statuslar ro‘yxati: 7 ta, Qayta aloqa nomi bilan', () => {
  assert.deepEqual(STATUSES.map((s) => s.label), ['Yangi', 'Qayta aloqa', 'Muzokara', 'To‘lov kutilmoqda', 'Sotildi', 'Rad etdi', 'Keyingi oqim'])
})
