// Faqat lokal ko'rish uchun demo lidlar (xotira saqlashga).
import { openStore, updateDocument } from '../netlify/lib/store.mjs'
import { randomUUID } from 'node:crypto'

const NAMES = ['Aziza Karimova', 'Bobur Yusupov', 'Dilnoza Rahimova', 'Sardor Aliyev', 'Madina Tursunova', 'Jasur Ergashev', 'Nodira Saidova', 'Otabek Qodirov', 'Shahlo Mirzayeva', 'Rustam Hasanov', 'Zilola Abdullayeva', 'Anvar Sobirov']
const STATUS = ['new', 'new', 'sold', 'called', 'no_answer', 'negotiation', 'payment', 'rejected', 'sold', 'new', 'next_stream', 'sold']
const CREATIVES = ['reel-02 Oylik foydangiz', 'reel-04 Nega bu kurs', 'reel-07 Excelda 8 ta fayl', null]
const SIZES = ['20-40', '40-60', '1-20', '60+']
const WHOS = ['ozim', 'ozim_va_xodim', 'xodim', 'boshqa']
const REASONS = ['Narx qimmat', 'Vaqti to‘g‘ri kelmadi']
const PRICE = { standart: 5_000_000, premium: 11_000_000, vip: 27_000_000 }
const TARIFFS = ['standart', 'premium', 'vip', null]
const SOURCES = [['sayt', 'instagram', 'spring'], ['sayt', 'telegram', 'kanal'], ['hero', 'google', 'brend']]

export async function seed() {
  const store = await openStore('crm')
  const now = Date.now()
  await updateDocument(store, 'settings', { seats: { standart: 20, premium: 12, vip: 10 }, spend: {} }, (doc) => {
    for (let d = 0; d < 12; d++) doc.spend[new Date(now - d * 86_400_000).toISOString().slice(0, 10)] = 12 + ((d * 7) % 9)
    return {}
  })
  await updateDocument(store, 'leads', { leads: [] }, (doc) => {
    NAMES.forEach((name, i) => {
      const at = new Date(now - i * 7.3 * 3600_000).toISOString()
      const [source, medium, campaign] = SOURCES[i % 3]
      const status = STATUS[i % STATUS.length]
      doc.leads.push({
        id: randomUUID(),
        name,
        phone: `+99890${String(1234000 + i * 137).padStart(7, '0')}`,
        tariff: TARIFFS[i % 3],
        source,
        utm: { source: medium, medium: '', campaign },
        lang: 'uz',
        status,
        createdAt: at,
        updatedAt: at,
        repeatCount: i % 5 === 0 ? 1 : 0,
        lastComment: status === 'new' ? null : { text: 'Ertaga soat 15:00 da qayta qo‘ng‘iroq qilamiz', at, by: 'admin' },
        creative: CREATIVES[i % 4],
        companySize: SIZES[i % 4],
        who: WHOS[i % 3],
        ...(status === 'sold' || status === 'payment' ? { amount: PRICE[TARIFFS[i % 3]] } : {}),
        ...(status === 'rejected' ? { rejectReason: REASONS[i % 2] } : {}),
        ...(status !== 'new' ? { owner: 'Sardor' } : {}),
        history: [
          { at, by: 'sayt', from: null, to: 'new', comment: '' },
          ...(status !== 'new' ? [{ at: new Date(+new Date(at) + (8 + i * 3) * 60_000).toISOString(), by: 'Sardor', from: 'new', to: status, comment: 'Gaplashildi', kind: 'contact' }] : []),
        ],
      })
    })
    return {}
  })
}
