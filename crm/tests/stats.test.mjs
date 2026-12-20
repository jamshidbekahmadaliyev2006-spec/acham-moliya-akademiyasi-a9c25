import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeStats, percents, PERIODS } from '../src/lib/stats.js'
import { STATUS_KEYS } from '../shared/constants.js'

// Deterministik tasodifiy raqamlar
let seed = 12345
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
const pick = (a) => a[Math.floor(rnd() * a.length)]
const NOW = new Date(2026, 11, 20, 14, 30)

function makeLeads(n) {
  return Array.from({ length: n }, (_, i) => ({
    id: String(i),
    status: pick(STATUS_KEYS),
    tariff: pick(['standart', 'premium', 'vip', null]),
    source: pick(['hero', 'final']),
    utm: { source: pick(['instagram', 'telegram', '']), campaign: pick(['spring', 'kanal', '']) },
    lang: 'uz',
    createdAt: new Date(NOW.getTime() - rnd() * 120 * 86400_000).toISOString(),
  }))
}
const sum = (rows) => rows.reduce((a, r) => a + r.count, 0)

test('foizlar yig‘indisi doim aniq 100', () => {
  for (const c of [[1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [5, 3, 2], [7], [0, 0, 4], [13, 13, 13, 1]]) {
    assert.equal(percents(c).reduce((a, b) => a + b, 0), 100, JSON.stringify(c))
  }
  assert.deepEqual(percents([0, 0]), [0, 0])
})

test('har bir davrda barcha bo‘laklar yig‘indisi "Jami" ga teng', () => {
  const leads = makeLeads(250)
  for (const p of PERIODS) {
    const s = computeStats(leads, p.key, NOW)
    assert.equal(sum(s.daily), s.total, `kunlik ${p.key}`)
    assert.equal(sum(s.hours), s.total, `soatlik ${p.key}`)
    for (const k of ['byStatus', 'byTariff', 'bySource', 'byCampaign', 'byLang']) {
      assert.equal(sum(s[k]), s.total, `${k} ${p.key}`)
      if (s.total) assert.equal(s[k].reduce((a, r) => a + r.pct, 0), 100, `${k} foiz ${p.key}`)
    }
    // KPI'lar status taqsimotidan kelib chiqadi
    const st = Object.fromEntries(s.byStatus.map((r) => [r.key, r.count]))
    assert.equal(s.agreed, st.agreed || 0)
    assert.equal(s.untouched, st.new || 0)
    assert.equal(s.noAnswer, st.no_answer || 0)
    assert.ok(s.today <= s.total)
  }
})

test('davr filtri: 7 kun ichidagilar 30 kundagilarning qismi, "Hammasi" hammasini oladi', () => {
  const leads = makeLeads(250)
  const t = (k) => computeStats(leads, k, NOW).total
  assert.ok(t('7') <= t('30') && t('30') <= t('90') && t('90') <= t('all'))
  assert.equal(t('all'), 250)
  // 7 kunlik grafik aynan 7 ustun
  assert.equal(computeStats(leads, '7', NOW).daily.length, 7)
  assert.equal(computeStats(leads, '30', NOW).daily.length, 30)
})

test('oldingi davr bilan taqqoslash va konversiya', () => {
  const day = (d, status = 'new') => ({ id: String(Math.random()), status, tariff: null, source: 'hero', utm: {}, lang: 'uz', createdAt: new Date(2026, 11, 20 - d, 10).toISOString() })
  // oxirgi 7 kunda 4 ta (1 tasi kelishildi), undan oldingi 7 kunda 2 ta
  const leads = [day(0), day(1), day(2, 'agreed'), day(6), day(8), day(12)]
  const s = computeStats(leads, '7', NOW)
  assert.equal(s.total, 4)
  assert.equal(s.prevTotal, 2)
  assert.equal(s.deltaPct, 100)
  assert.equal(s.conversion, 25)
  assert.equal(s.today, 1)
  assert.equal(computeStats([day(0), day(0), day(0, 'agreed')], '7', NOW).conversion, 33.3)
})

test('bo‘sh ro‘yxat xato bermaydi', () => {
  const s = computeStats([], '30', NOW)
  assert.equal(s.total, 0)
  assert.equal(s.conversion, 0)
  assert.equal(sum(s.daily), 0)
})
