import { STATUSES, STATUS_LABEL, TARIFF_LABEL, SIZE_LABEL, WHO_LABEL } from '../../shared/constants.js'
import { formatPhoneView } from './format.js'

// Aqcham ranglari va status ranglari (ARGB)
const NAVY = 'FF14102B'
const LAV = 'FFF0ECFA'
const STATUS_COLORS = {
  new: ['FFDBEAFE', 'FF1D4ED8'],
  called: ['FFCCFBF1', 'FF0F766E'],
  no_answer: ['FFFEF3C7', 'FF92400E'],
  negotiation: ['FFEDE9FE', 'FF6D28D9'],
  agreed: ['FFDCFCE7', 'FF15803D'],
  payment: ['FFFEF3C7', 'FFB45309'],
  sold: ['FFBBF7D0', 'FF166534'],
  next_stream: ['FFE2E8F0', 'FF475569'],
  rejected: ['FFFEE2E2', 'FFB91C1C'],
}
const thin = { style: 'thin', color: { argb: 'FFE6E1F2' } }
const border = { top: thin, left: thin, bottom: thin, right: thin }
const FONT = 'Calibri'

/** Excel sanani vaqt mintaqasiz saqlaydi: mahalliy soatni ko'rsatish uchun UTC'ga siljitamiz. */
const asLocalWallClock = (iso) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
}

/** Lidlardan chiroyli Excel kitobi yasaydi (ExcelJS Workbook qaytaradi). */
export async function buildWorkbook(leads) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Aqcham CRM'
  wb.created = new Date()

  // ---------- 1-varaq: Leadlar ----------
  const ws = wb.addWorksheet('Leadlar', { views: [{ state: 'frozen', ySplit: 3, showGridLines: false }] })
  ws.columns = [
    { key: 'n', width: 5 },
    { key: 'name', width: 26 },
    { key: 'phone', width: 20 },
    { key: 'status', width: 19 },
    { key: 'tariff', width: 12 },
    { key: 'source', width: 14 },
    { key: 'campaign', width: 16 },
    { key: 'creative', width: 22 },
    { key: 'size', width: 14 },
    { key: 'who', width: 18 },
    { key: 'amount', width: 16 },
    { key: 'reason', width: 22 },
    { key: 'owner', width: 14 },
    { key: 'at', width: 18 },
    { key: 'comment', width: 46 },
  ]
  ws.mergeCells('A1:O1')
  const title = ws.getCell('A1')
  title.value = `Aqcham CRM — Leadlar (${leads.length} ta)`
  title.font = { name: FONT, size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
  title.alignment = { vertical: 'middle', indent: 1 }
  ws.getRow(1).height = 32
  ws.getRow(2).height = 6

  const head = ws.getRow(3)
  head.values = ['№', 'Ism', 'Telefon', 'Status', 'Tarif', 'Manba', 'Kampaniya', 'Kreativ', 'Xodimlar', 'Kim qatnashadi', 'Summa (so‘m)', 'Rad sababi', 'Operator', 'Kelgan vaqt', 'Oxirgi izoh']
  head.height = 26
  head.eachCell((c) => {
    c.font = { name: FONT, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6800FF' } }
    c.alignment = { vertical: 'middle', horizontal: 'center' }
    c.border = border
  })

  leads.forEach((l, i) => {
    const row = ws.addRow({
      n: i + 1,
      name: l.name,
      phone: formatPhoneView(l.phone),
      status: STATUS_LABEL[l.status],
      tariff: TARIFF_LABEL[l.tariff] || '—',
      source: l.utm?.source || l.source || '—',
      campaign: l.utm?.campaign || '—',
      creative: l.creative || '—',
      size: SIZE_LABEL[l.companySize] || '—',
      who: WHO_LABEL[l.who] || '—',
      amount: l.amount || null,
      reason: l.rejectReason || '',
      owner: l.owner || '',
      at: asLocalWallClock(l.createdAt),
      comment: l.lastComment?.text || '',
    })
    row.height = 22
    row.eachCell({ includeEmpty: true }, (c, col) => {
      c.font = { name: FONT, size: 11 }
      c.border = border
      c.alignment = { vertical: 'middle', wrapText: col === 15, horizontal: [1, 3, 4, 5, 9, 13, 14].includes(col) ? 'center' : col === 11 ? 'right' : 'left' }
      if (i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8FE' } }
    })
    const phone = row.getCell('phone')
    phone.numFmt = '@' // matn: "+998..." formulaga aylanmasin
    row.getCell('at').numFmt = 'dd.mm.yyyy hh:mm'
    row.getCell('amount').numFmt = '#,##0'
    const [bg, fg] = STATUS_COLORS[l.status]
    const st = row.getCell('status')
    st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
    st.font = { name: FONT, size: 11, bold: true, color: { argb: fg } }
  })
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: 15 } }
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }

  // ---------- 2-varaq: Statistika ----------
  const st = wb.addWorksheet('Statistika', { views: [{ showGridLines: false }] })
  st.columns = [{ width: 24 }, { width: 12 }, { width: 12 }]
  st.mergeCells('A1:C1')
  const t2 = st.getCell('A1')
  t2.value = 'Status bo‘yicha'
  t2.font = { name: FONT, size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
  t2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
  t2.alignment = { vertical: 'middle', indent: 1 }
  st.getRow(1).height = 32
  const h2 = st.addRow(['Status', 'Soni', 'Ulushi'])
  h2.eachCell((c) => {
    c.font = { name: FONT, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6800FF' } }
    c.alignment = { horizontal: 'center' }
    c.border = border
  })
  STATUSES.forEach((s) => {
    const n = leads.filter((l) => l.status === s.key).length
    const r = st.addRow([s.label, n, leads.length ? n / leads.length : 0])
    r.getCell(3).numFmt = '0%'
    r.eachCell((c, col) => {
      c.font = { name: FONT }
      c.border = border
      c.alignment = { horizontal: col === 1 ? 'left' : 'center' }
    })
    const [bg, fg] = STATUS_COLORS[s.key]
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
    r.getCell(1).font = { name: FONT, bold: true, color: { argb: fg } }
  })
  const total = st.addRow(['Jami', leads.length, leads.length ? 1 : 0])
  total.getCell(3).numFmt = '0%'
  total.eachCell((c, col) => {
    c.font = { name: FONT, bold: true }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LAV } }
    c.border = border
    c.alignment = { horizontal: col === 1 ? 'left' : 'center' }
  })

  return wb
}

export async function downloadExcel(leads) {
  const wb = await buildWorkbook(leads)
  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `aqcham-leadlar-${new Date().toISOString().slice(0, 10)}.xlsx`
  a.click()
  URL.revokeObjectURL(a.href)
}
