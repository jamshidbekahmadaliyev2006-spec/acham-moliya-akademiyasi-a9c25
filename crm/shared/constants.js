// Frontend va backend uchun umumiy konstantalar.

export const STATUSES = [
  { key: 'new', label: 'Yangi' },
  { key: 'called', label: "Qo'ng'iroq qilindi" },
  { key: 'no_answer', label: 'Javob bermadi' },
  { key: 'negotiation', label: 'Muzokara' },
  { key: 'agreed', label: 'Kelishildi' },
  { key: 'rejected', label: 'Rad etdi' },
]
export const STATUS_KEYS = STATUSES.map((s) => s.key)
export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]))

export const TARIFFS = [
  { key: 'standart', label: 'Standart' },
  { key: 'premium', label: 'Premium' },
  { key: 'vip', label: 'VIP' },
]
export const TARIFF_KEYS = TARIFFS.map((t) => t.key)
export const TARIFF_LABEL = Object.fromEntries(TARIFFS.map((t) => [t.key, t.label]))

export const LIMITS = { name: 60, comment: 1000, source: 40, utm: 100 }

// Status ranglari — butun ilovada (filtrlar, kartochkalar, diagrammalar, Excel) bir xil ma'noni beradi.
export const STATUS_COLOR = {
  new: '#2563eb',
  called: '#0d9488',
  no_answer: '#b45309',
  negotiation: '#7c3aed',
  agreed: '#16a34a',
  rejected: '#dc2626',
}
