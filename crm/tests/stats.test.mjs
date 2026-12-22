import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeStats, percents, PERIODS, CUSTOM, seatsSold } from '../src/lib/stats.js'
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
    const s = computeStats(leads, { key: p.key }, {}, NOW)
    assert.equal(sum(s.daily), s.total, `kunlik ${p.key}`)
    assert.equal(sum(s.hours), s.total, `soatlik ${p.key}`)
    for (const k of ['byStatus', 'byTariff', 'bySource', 'byCampaign', 'byLang']) {
      assert.equal(sum(s[k]), s.total, `${k} ${p.key}`)
      if (s.total) assert.equal(s[k].reduce((a, r) => a + r.pct, 0), 100, `${k} foiz ${p.key}`)
    }
    // KPI'lar status taqsimotidan kelib chiqadi
    const st = Object.fromEntries(s.byStatus.map((r) => [r.key, r.count]))
    assert.equal(s.sold, st.sold || 0)
    assert.equal(s.untouched, st.new || 0)
    assert.equal(s.noAnswer, st.no_answer || 0)
    assert.ok(s.today <= s.total)
  }
})

test('davr filtri: 7 kun ichidagilar 30 kundagilarning qismi, "Hammasi" hammasini oladi', () => {
  const leads = makeLeads(250)
  const t = (k) => computeStats(leads, { key: k }, {}, NOW).total
  assert.ok(t('7') <= t('30') && t('30') <= t('90') && t('90') <= t('all'))
  assert.equal(t('all'), 250)
  // 7 kunlik grafik aynan 7 ustun
  assert.equal(computeStats(leads, { key: '7' }, {}, NOW).daily.length, 7)
  assert.equal(computeStats(leads, { key: '30' }, {}, NOW).daily.length, 30)
})

test('oldingi davr bilan taqqoslash va konversiya', () => {
  const day = (d, status = 'new') => ({ id: String(Math.random()), status, tariff: null, source: 'hero', utm: {}, lang: 'uz', createdAt: new Date(2026, 11, 20 - d, 10).toISOString() })
  // oxirgi 7 kunda 4 ta (1 tasi kelishildi), undan oldingi 7 kunda 2 ta
  const leads = [day(0), day(1), day(2, 'sold'), day(6), day(8), day(12)]
  const s = computeStats(leads, { key: '7' }, {}, NOW)
  assert.equal(s.total, 4)
  assert.equal(s.prevTotal, 2)
  assert.equal(s.deltaPct, 100)
  assert.equal(s.conversion, 25)
  assert.equal(s.today, 1)
  assert.equal(computeStats([day(0), day(0), day(0, 'sold')], { key: '7' }, {}, NOW).conversion, 33.3)
})

test('bo‘sh ro‘yxat xato bermaydi', () => {
  const s = computeStats([], { key: '30' }, {}, NOW)
  assert.equal(s.total, 0)
  assert.equal(s.conversion, 0)
  assert.equal(sum(s.daily), 0)
})

const mk = (over) => ({ id: String(Math.random()), status: 'new', tariff: null, source: 'sayt', utm: {}, lang: 'uz', createdAt: new Date(2026, 11, 20, 10).toISOString(), history: [{ at: new Date(2026, 11, 20, 10).toISOString(), by: 'sayt', from: null, to: 'new', comment: '' }], ...over })
const step = (to, min = 10) => ({ at: new Date(2026, 11, 20, 10, min).toISOString(), by: 'Sardor', from: 'new', to, comment: 'x', kind: 'contact' })

test('pul: tushum faqat Sotildi, kutilayotgan faqat To‘lov kutilmoqda; kreativ va tarif jadvali', () => {
  const leads = [
    mk({ status: 'sold', tariff: 'vip', amount: 27_000_000, creative: 'reel-02', history: [step('no_answer'), step('sold', 40)] }),
    mk({ status: 'sold', tariff: 'standart', amount: 5_000_000, creative: 'reel-02', history: [step('sold')] }),
    mk({ status: 'payment', tariff: 'premium', amount: 11_000_000, creative: 'reel-04', history: [step('payment')] }),
    mk({ status: 'rejected', rejectReason: 'Narx qimmat', creative: 'reel-04', history: [step('rejected')] }),
    mk({ status: 'new' }),
  ]
  const s = computeStats(leads, { key: '7' }, {}, NOW)
  assert.equal(s.sold, 2)
  assert.equal(s.revenue, 32_000_000)
  assert.equal(s.expected, 11_000_000)
  assert.equal(s.conversion, 40)
  const c02 = s.creatives.find((c) => c.key === 'reel-02')
  assert.deepEqual([c02.leads, c02.sold, c02.sum], [2, 2, 32_000_000])
  assert.equal(s.creatives.find((c) => c.key === '').label, 'Belgilanmagan')
  assert.deepEqual(s.salesByTariff.map((t) => [t.key, t.count, t.sum]), [['vip', 1, 27_000_000], ['standart', 1, 5_000_000]])
  assert.deepEqual(s.byReject.map((r) => [r.label, r.count]), [['Narx qimmat', 1]])
  assert.ok(s.hasCreatives)
  assert.equal(computeStats([mk({})], { key: '7' }, {}, NOW).hasCreatives, false)
  // javob vaqti: 10 va 10 daqiqa -> o'rtacha 10 daqiqa (faqat gaplashilganlar)
  assert.equal(Math.round(s.avgReactionMs / 60_000), 10)
})

test('voronka har bosqichda kamayadi yoki teng qoladi', () => {
  const leads = [
    mk({ status: 'sold', history: [step('no_answer'), step('negotiation', 20), step('payment', 30), step('sold', 40)] }),
    mk({ status: 'payment', history: [step('negotiation'), step('payment', 20)] }),
    mk({ status: 'negotiation', history: [step('negotiation')] }),
    mk({ status: 'rejected', history: [step('no_answer'), step('rejected', 20)] }),
    mk({ status: 'no_answer', history: [step('no_answer')] }),
    mk({}),
  ]
  const f = computeStats(leads, { key: '7' }, {}, NOW).funnel
  assert.deepEqual(f.map((r) => r.count), [6, 5, 3, 2, 1])
  for (let i = 1; i < f.length; i++) assert.ok(f[i].count <= f[i - 1].count)
})

test('reklama xarajati: davr kunlari yig‘indisi, lid va mijoz narxi; oraliq filtri', () => {
  const leads = [mk({ status: 'sold', amount: 1 }), mk({}), mk({}), mk({ createdAt: new Date(2026, 11, 1, 10).toISOString() })]
  const spend = { '2026-12-20': 30, '2026-12-19': 20, '2026-11-01': 999 }
  const week = computeStats(leads, { key: '7' }, spend, NOW)
  assert.equal(week.total, 3)
  assert.equal(week.spend, 50)
  assert.equal(Math.round(week.cpl * 100) / 100, 16.67)
  assert.equal(week.cac, 50)
  assert.equal(computeStats(leads, { key: 'all' }, spend, NOW).spend, 1049)
  assert.equal(computeStats(leads, { key: '7' }, {}, NOW).cpl, null)
  // sana oralig'i: faqat 1-dekabr
  const one = computeStats(leads, { key: CUSTOM, from: '2026-12-01', to: '2026-12-01' }, spend, NOW)
  assert.equal(one.total, 1)
  assert.equal(one.daily.length, 1)
  assert.equal(computeStats(leads, { key: 'today' }, spend, NOW).total, 3)
  // teskari kiritilgan oraliq ham ishlaydi
  assert.equal(computeStats(leads, { key: CUSTOM, from: '2026-12-20', to: '2026-12-01' }, spend, NOW).total, 4)
})

test('joylar: faqat Sotildi hisoblanadi', () => {
  const s = seatsSold([mk({ status: 'sold', tariff: 'vip' }), mk({ status: 'sold', tariff: 'vip' }), mk({ status: 'payment', tariff: 'vip' }), mk({ status: 'sold', tariff: null })])
  assert.deepEqual(s, { standart: 0, premium: 0, vip: 2 })
})
