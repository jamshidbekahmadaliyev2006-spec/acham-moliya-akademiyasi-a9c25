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
