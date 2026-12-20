// Faqat lokal ko'rish uchun demo lidlar (xotira saqlashga).
import { openStore, updateDocument } from '../netlify/lib/store.mjs'
import { randomUUID } from 'node:crypto'

const NAMES = ['Aziza Karimova', 'Bobur Yusupov', 'Dilnoza Rahimova', 'Sardor Aliyev', 'Madina Tursunova', 'Jasur Ergashev', 'Nodira Saidova', 'Otabek Qodirov', 'Shahlo Mirzayeva', 'Rustam Hasanov', 'Zilola Abdullayeva', 'Anvar Sobirov']
const STATUS = ['new', 'new', 'new', 'called', 'no_answer', 'negotiation', 'agreed', 'rejected', 'called', 'new']
const TARIFFS = ['standart', 'premium', 'vip', null]
const SOURCES = [['sayt', 'instagram', 'spring'], ['sayt', 'telegram', 'kanal'], ['hero', 'google', 'brend']]

export async function seed() {
  const store = await openStore('crm')
  const now = Date.now()
  await updateDocument(store, 'leads', { leads: [] }, (doc) => {
    NAMES.forEach((name, i) => {
      const at = new Date(now - i * 7.3 * 3600_000).toISOString()
      const [source, medium, campaign] = SOURCES[i % 3]
      const status = STATUS[i % STATUS.length]
      doc.leads.push({
        id: randomUUID(),
        name,
        phone: `+99890${String(1234000 + i * 137).padStart(7, '0')}`,
        tariff: TARIFFS[i % 4],
        source,
        utm: { source: medium, medium: '', campaign },
        lang: 'uz',
        status,
        createdAt: at,
        updatedAt: at,
        repeatCount: i % 5 === 0 ? 1 : 0,
        lastComment: status === 'new' ? null : { text: 'Ertaga soat 15:00 da qayta qo‘ng‘iroq qilamiz', at, by: 'admin' },
        history: [{ at, by: 'sayt', from: null, to: 'new', comment: '' }],
      })
    })
    return {}
  })
}
