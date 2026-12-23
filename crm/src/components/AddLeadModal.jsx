import { useState } from 'react'
import { MANUAL_SOURCES, TARIFFS } from '../../shared/constants.js'
import { api } from '../lib/api.js'
import Modal from './Modal.jsx'
import { useToast } from './Toast.jsx'

/** CRM ichidan qo‘lda lid qo‘shish (ijtimoiy tarmoq yozishmalari, telefon qo‘ng‘iroqlari va h.k.). */
export default function AddLeadModal({ onClose, onDone }) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [source, setSource] = useState('instagram')
  const [tariff, setTariff] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const save = async () => {
    setErr('')
    if (name.trim().length < 2) return setErr('Ismni kiriting')
    if (phone.replace(/\D/g, '').length < 9) return setErr('Telefon raqamni to‘liq kiriting')
    setBusy(true)
    try {
      const r = await api.createLead({ name, phone, source, tariff: tariff || undefined, comment })
      toast(r.duplicate ? 'Bu raqam avval bor edi — qayta murojaat sifatida yozildi' : 'Lid qo‘shildi')
      await onDone()
      onClose()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Lid qo‘shish"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn--primary" onClick={save} disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Qo‘shish'}</button>
        </>
      }
    >
      <label className="field">
        Ism
        <input className="field__input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className="field">
        Telefon
        <input className="field__input" type="tel" inputMode="tel" placeholder="90 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <div className="field">
        <span>Qayerdan keldi</span>
        <div className="quick">
          {MANUAL_SOURCES.map((s) => (
            <button type="button" key={s.key} className={`quick__btn ${source === s.key ? 'is-active' : ''}`} onClick={() => setSource(s.key)}>{s.label}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>Tarif (ixtiyoriy)</span>
        <div className="quick">
          <button type="button" className={`quick__btn ${tariff === '' ? 'is-active' : ''}`} onClick={() => setTariff('')}>Tanlanmagan</button>
          {TARIFFS.map((t) => (
            <button type="button" key={t.key} className={`quick__btn ${tariff === t.key ? 'is-active' : ''}`} onClick={() => setTariff(t.key)}>{t.label}</button>
          ))}
        </div>
      </div>
      <label className="field">
        Izoh (ixtiyoriy)
        <textarea rows={3} maxLength={500} placeholder="Masalan: Instagram direct'da yozdi, narx so‘radi" value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      {err && <div className="field__err">{err}</div>}
    </Modal>
  )
}
