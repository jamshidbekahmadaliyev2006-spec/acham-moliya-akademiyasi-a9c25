import { useMemo, useState } from 'react'
import { BellRing, CalendarClock, X } from 'lucide-react'
import { STATUSES, TARIFFS, FINAL_STATUSES, QUICK_COMMENTS, REJECT_REASONS } from '../../shared/constants.js'
import { api } from '../lib/api.js'
import { formatWhen, fromLocalInput, parseWhen, REMIND_BEFORE_MS, toLocalInput } from '../lib/contacts.js'
import Modal from './Modal.jsx'

const FINAL = FINAL_STATUSES
const MONEY_STATUSES = ['agreed', 'payment', 'sold']
const groupDigits = (v) => v.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

/** Tez tanlash tugmalari: aniq mahalliy vaqt qaytaradi. */
function quickOptions(now = new Date()) {
  const at = (addDays, h, m = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays, h, m)
  return [
    { label: '1 soatdan keyin', date: new Date(+now + 3600_000) },
    { label: 'Bugun 18:00', date: at(0, 18) },
    { label: 'Ertaga 10:00', date: at(1, 10) },
    { label: 'Ertaga 20:00', date: at(1, 20) },
  ].filter((o) => +o.date > +now + 60_000)
}

export default function StatusModal({ lead, onClose, onSaved, onError }) {
  const [status, setStatus] = useState(lead.status)
  const [tariff, setTariff] = useState(lead.tariff || '')
  const [comment, setComment] = useState('')
  const [amount, setAmount] = useState(lead.amount ? groupDigits(String(lead.amount)) : '')
  const [reason, setReason] = useState(lead.rejectReason || '')
  // Eski eslatma faqat hali kelajakda bo'lsagina saqlanadi; o'tib ketgan bo'lsa u bajarilgan hisoblanadi.
  const keep = lead.nextContactAt && +new Date(lead.nextContactAt) > Date.now() + REMIND_BEFORE_MS
  const [next, setNext] = useState(keep ? toLocalInput(lead.nextContactAt) : '')
  const [touched, setTouched] = useState(false)
  const [auto, setAuto] = useState(false)
  const [busy, setBusy] = useState(false)
  const quick = useMemo(() => quickOptions(), [])

  const final = FINAL.includes(status)
  const nextDate = next ? new Date(next) : null
  const past = !final && nextDate && +nextDate < Date.now() - 60_000

  function onComment(v) {
    setComment(v)
    if (!touched) {
      // Izohda "ertaga 20:00" yozilsa — eslatma vaqti o'zi to'ldiriladi (o'zgartirish mumkin)
      const d = parseWhen(v)
      setNext(d ? toLocalInput(d.toISOString()) : keep ? toLocalInput(lead.nextContactAt) : '')
      setAuto(Boolean(d))
    }
  }
  function quickComment(q) {
    onComment(comment.trim() ? `${comment.trim()}. ${q.text}` : q.text)
    if (q.status) setStatus(q.status)
  }
  const pickNext = (v, isAuto = false) => { setNext(v); setTouched(true); setAuto(isAuto) }

  async function save() {
    setBusy(true)
    try {
      const patch = { status, tariff: tariff || null, nextContactAt: final ? null : fromLocalInput(next) }
      if (comment.trim()) patch.comment = comment.trim()
      if (MONEY_STATUSES.includes(status)) patch.amount = amount ? Number(amount.replace(/\D/g, '')) : null
      if (status === 'rejected') patch.rejectReason = reason || null
      onSaved((await api.updateLead(lead.id, patch)).lead)
      onClose()
    } catch (e) {
      onError(e.message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Qo‘ng‘iroq natijasi: ${lead.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn--primary" onClick={save} disabled={busy || past}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
        </>
      }
    >
      <div className="status-grid">
        {STATUSES.map((s) => (
          <button key={s.key} type="button" className={`chip chip--${s.key} ${status === s.key ? 'is-active' : ''}`} onClick={() => setStatus(s.key)}>
            {s.label}
          </button>
        ))}
      </div>
      <label className="field">
        Izoh
        <textarea rows={3} maxLength={1000} value={comment} onChange={(e) => onComment(e.target.value)} />
      </label>
      <div className="quick quick--tight">
        {QUICK_COMMENTS.map((q) => (
          <button type="button" key={q.text} className="quick__btn" onClick={() => quickComment(q)}>{q.text}</button>
        ))}
      </div>

      {status === 'rejected' && (
        <div className="field">
          <span>Rad etish sababi</span>
          <div className="quick">
            {REJECT_REASONS.map((r) => (
              <button type="button" key={r} className={`quick__btn ${reason === r ? 'is-active' : ''}`} onClick={() => setReason(reason === r ? '' : r)}>{r}</button>
            ))}
          </div>
        </div>
      )}

      {MONEY_STATUSES.includes(status) && (
        <label className="field">
          Summa (so‘m)
          <input className="field__input" inputMode="numeric" placeholder="Masalan: 5 000 000" value={amount} onChange={(e) => setAmount(groupDigits(e.target.value))} />
          {status === 'sold' && !amount && <span className="field__hint">Summa kiritilmasa tushum statistikaga qo‘shilmaydi</span>}
        </label>
      )}

      {!final && (
        <div className="field">
          <span><CalendarClock size={14} className="ic" /> Keyingi aloqa</span>
          <div className="quick">
            {quick.map((o) => (
              <button type="button" key={o.label} className={`quick__btn ${next === toLocalInput(o.date.toISOString()) ? 'is-active' : ''}`} onClick={() => pickNext(toLocalInput(o.date.toISOString()))}>{o.label}</button>
            ))}
          </div>
          <div className="when">
            <input type="datetime-local" value={next} onChange={(e) => pickNext(e.target.value)} />
            {next && <button type="button" className="icon-btn" onClick={() => pickNext('')} aria-label="Eslatmani olib tashlash"><X size={16} /></button>}
          </div>
          {past && <div className="field__err">Vaqt o‘tib ketgan</div>}
          {next && !past && <div className="field__ok"><BellRing size={14} className="ic" /> <b>{formatWhen(fromLocalInput(next))}</b></div>}
        </div>
      )}

      <label className="field">
        Tarif
        <select value={tariff} onChange={(e) => setTariff(e.target.value)}>
          <option value="">Tanlanmagan</option>
          {TARIFFS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </label>
    </Modal>
  )
}
