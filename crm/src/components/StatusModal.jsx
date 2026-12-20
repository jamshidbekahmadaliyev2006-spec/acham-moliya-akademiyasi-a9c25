import { useState } from 'react'
import { STATUSES, TARIFFS } from '../../shared/constants.js'
import { api } from '../lib/api.js'
import Modal from './Modal.jsx'

export default function StatusModal({ lead, onClose, onSaved, onError }) {
  const [status, setStatus] = useState(lead.status)
  const [tariff, setTariff] = useState(lead.tariff || '')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const patch = { status, tariff: tariff || null }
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
      title={`Status: ${lead.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn--primary" onClick={save} disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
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
        Tarif
        <select value={tariff} onChange={(e) => setTariff(e.target.value)}>
          <option value="">Tanlanmagan</option>
          {TARIFFS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </label>
      <label className="field">
        Izoh
        <textarea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Suhbat natijasi, keyingi qadam…" />
      </label>
    </Modal>
  )
}
