import { STATUS_LABEL, TARIFF_LABEL } from '../../shared/constants.js'
import { formatDateTime } from './format.js'

const cell = (v) => {
  let s = String(v ?? '')
  if (/^[=+\-@]/.test(s)) s = `'${s}` // Excel formulalaridan himoya
  return `"${s.replace(/"/g, '""')}"`
}

export function leadsToCsv(leads) {
  const head = ['Ism', 'Telefon', 'Status', 'Tarif', 'Manba', 'Kampaniya', 'Kelgan', 'Oxirgi izoh']
  const rows = leads.map((l) => [
    l.name, l.phone, STATUS_LABEL[l.status], TARIFF_LABEL[l.tariff] || '', l.utm?.source || l.source, l.utm?.campaign || '',
    formatDateTime(l.createdAt), l.lastComment?.text || '',
  ])
  return '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
}

export function downloadCsv(leads) {
  const blob = new Blob([leadsToCsv(leads)], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `leadlar-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
