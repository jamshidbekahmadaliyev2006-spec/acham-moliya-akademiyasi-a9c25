import { useMemo, useState } from 'react'
import { CalendarClock, X } from 'lucide-react'
import { STATUSES, TARIFFS } from '../../shared/constants.js'
import { api } from '../lib/api.js'
import { formatWhen, fromLocalInput, parseWhen, REMIND_BEFORE_MS, toLocalInput } from '../lib/contacts.js'
import Modal from './Modal.jsx'

const FINAL = ['agreed', 'rejected']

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
  const pickNext = (v, isAuto = false) => { setNext(v); setTouched(true); setAuto(isAuto) }

  async function save() {
    setBusy(true)
    try {
      const patch = { status, tariff: tariff || null, nextContactAt: final ? null : fromLocalInput(next) }
      if (comment.trim()) patch.comment = comment.trim()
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
        Izoh <span className="field__hint">mijoz nima dedi — har bir qo‘ng‘iroq alohida saqlanadi</span>
        <textarea rows={3} maxLength={1000} value={comment} onChange={(e) => onComment(e.target.value)} placeholder="Masalan: Ertaga 20:00 da qo‘ng‘iroq qiling dedi" />
      </label>

      {!final && (
        <div className="field">
          <span><CalendarClock size={14} className="ic" /> Keyingi aloqa vaqti <span className="field__hint">tizim 10 daqiqa oldin eslatadi</span></span>
          <div className="quick">
            {quick.map((o) => (
              <button type="button" key={o.label} className={`quick__btn ${next === toLocalInput(o.date.toISOString()) ? 'is-active' : ''}`} onClick={() => pickNext(toLocalInput(o.date.toISOString()))}>{o.label}</button>
            ))}
          </div>
          <div className="when">
            <input type="datetime-local" value={next} onChange={(e) => pickNext(e.target.value)} />
            {next && <button type="button" className="icon-btn" onClick={() => pickNext('')} aria-label="Eslatmani olib tashlash"><X size={16} /></button>}
          </div>
          {past && <div className="field__err">Bu vaqt o‘tib ketgan — kelajakdagi vaqtni tanlang.</div>}
          {next && !past && (
            <div className="field__ok">
              {auto && 'Izohdan aniqlandi: '}
              <b>{formatWhen(fromLocalInput(next))}</b> — shu vaqtdan 10 daqiqa oldin qo‘ng‘iroqcha orqali eslatiladi.
            </div>
          )}
        </div>
      )}
      {final && <div className="field__ok">Yakuniy status — eslatma avtomatik o‘chiriladi.</div>}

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
