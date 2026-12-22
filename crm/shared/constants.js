// Frontend va backend uchun umumiy konstantalar.

export const STATUSES = [
  { key: 'new', label: 'Yangi' },
  { key: 'called', label: "Qo'ng'iroq qilindi" },
  { key: 'no_answer', label: 'Javob bermadi' },
  { key: 'negotiation', label: 'Muzokara' },
  { key: 'agreed', label: 'Kelishildi' },
  { key: 'payment', label: 'To‘lov kutilmoqda' },
  { key: 'sold', label: 'Sotildi' },
  { key: 'rejected', label: 'Rad etdi' },
  { key: 'next_stream', label: 'Keyingi oqim' },
]
/** Yakuniy statuslar: keyingi aloqa eslatmasi kerak emas, o'z-o'zidan o'chadi. */
export const FINAL_STATUSES = ['agreed', 'sold', 'rejected', 'next_stream']
/** "Mijoz bilan gaplashilgan" hisoblanadigan statuslar (Yangi va Javob bermadi — yo'q). */
export const TALKED_STATUSES = ['called', 'negotiation', 'agreed', 'payment', 'sold', 'rejected', 'next_stream']
/** Voronka: lid shu statuslardan biriga yetgan bo'lsa, tegishli bosqichdan o'tgan hisoblanadi. */
export const FUNNEL_REACHED = {
  contacted: TALKED_STATUSES,
  negotiation: ['negotiation', 'agreed', 'payment', 'sold'],
  payment: ['payment', 'sold'],
  sold: ['sold'],
}
export const STATUS_KEYS = STATUSES.map((s) => s.key)
export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]))

export const TARIFFS = [
  { key: 'standart', label: 'Standart' },
  { key: 'premium', label: 'Premium' },
  { key: 'vip', label: 'VIP' },
]
export const TARIFF_KEYS = TARIFFS.map((t) => t.key)
export const TARIFF_LABEL = Object.fromEntries(TARIFFS.map((t) => [t.key, t.label]))

export const SIZES = [
  { key: '1-5', label: '1–5 xodim' },
  { key: '6-20', label: '6–20 xodim' },
  { key: '21-50', label: '21–50 xodim' },
  { key: '50+', label: '50+ xodim' },
]
// boshqa kalitlar (oldin yig‘ilgan lidlar uchun) — tanlovda ko‘rinmaydi, lekin o‘qiladi
const SIZES_EXTRA = [
  { key: '1-20', label: '1–20 xodim' },
  { key: '20-40', label: '20–40 xodim' },
  { key: '40-60', label: '40–60 xodim' },
  { key: '60+', label: '60 dan yuqori' },
]
export const SIZE_KEYS = [...SIZES, ...SIZES_EXTRA].map((s) => s.key)
export const SIZE_LABEL = Object.fromEntries([...SIZES, ...SIZES_EXTRA].map((s) => [s.key, s.label]))

export const WHO = [
  { key: 'ozim', label: 'O‘zim' },
  { key: 'ozim_va_moliyachi', label: 'O‘zim + moliyachi' },
  { key: 'xodim', label: 'Faqat xodim' },
]
const WHO_EXTRA = [
  { key: 'ozim_va_xodim', label: 'O‘zim + xodimim' },
  { key: 'boshqa', label: 'Boshqa' },
]
export const WHO_KEYS = [...WHO, ...WHO_EXTRA].map((w) => w.key)
export const WHO_LABEL = Object.fromEntries([...WHO, ...WHO_EXTRA].map((w) => [w.key, w.label]))

export const REJECT_REASONS = ['Narx qimmat', 'Vaqti to‘g‘ri kelmadi', 'Qiziqmadi', 'Keyingi oqimda', 'Joylashuv uzoq']

/** Tezkor izohlar: bosilsa izohga yoziladi; `status` bo'lsa shu status ham tanlanadi. */
export const QUICK_COMMENTS = [
  { text: 'Ko‘tarmadi', status: 'no_answer' },
  { text: 'Band, keyin qo‘ng‘iroq qiling' },
  { text: 'Narx so‘radi' },
  { text: 'O‘ylab ko‘radi' },
  { text: 'Telegram yubordim' },
]

/** Har bir tarifdagi joylar soni (Sozlamalarda o'zgartiriladi). */
export const SEAT_DEFAULTS = { standart: 20, premium: 12, vip: 10 }

export const LIMITS = { name: 60, comment: 1000, source: 40, utm: 100, reason: 60, amount: 1e12 }

// Status ranglari — butun ilovada (filtrlar, kartochkalar, diagrammalar, Excel) bir xil ma'noni beradi.
export const STATUS_COLOR = {
  new: '#2563eb',
  called: '#0d9488',
  no_answer: '#b45309',
  negotiation: '#7c3aed',
  agreed: '#16a34a',
  payment: '#d97706',
  sold: '#15803d',
  rejected: '#dc2626',
  next_stream: '#64748b',
}
