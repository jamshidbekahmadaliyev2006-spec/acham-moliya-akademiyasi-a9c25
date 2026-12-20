import { useState } from 'react'
import Arrow from './Arrow'
import { formatPhone, phoneValid, submitLead, telegramFallback, track } from '../lib'

export default function LeadForm({ id, source, title, badge = true }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('') // honeypot
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const [fail, setFail] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    const errors = {
      name: name.trim().length < 2,
      phone: !phoneValid(phone),
    }
    setErr(errors)
    if (errors.name || errors.phone) return
    if (company) { setDone(true); return } // bot
    setBusy(true); setFail(false)
    try {
      const res = await submitLead({ name: name.trim(), phone, source, company })
      if (res?.duplicate) {
        track('lead_duplicate', { label: source }) // takroriy ariza konversiya sifatida sanalmaydi
        setDuplicate(true)
      } else {
        track('lead_submit', { label: source })
        if (window.fbq) window.fbq('track', 'Lead', { content_name: source })
      }
      setDone(true)
    } catch {
      track('lead_submit_failed', { label: source })
      setFail(true)
    } finally { setBusy(false) }
  }

  return (
    <form className={'lead-form' + (done ? ' done' : '')} id={id} noValidate onSubmit={onSubmit} aria-label="Ariza qoldirish">
      {badge && <div className="lf-badge"><i aria-hidden="true" />Ro‘yxat 8-yanvargacha · joylar cheklangan</div>}
      <h2 className="lf-title">{title}</h2>

      <label className={'lf-field' + (err.name ? ' bad' : '')}>
        <span>Ismingiz</span>
        <input value={name} onChange={(e) => setName(e.target.value)} type="text" autoComplete="name"
          placeholder="Ism" maxLength={60} aria-invalid={!!err.name} />
        <em className="lf-err">Ismingizni kiriting</em>
      </label>

      <label className={'lf-field' + (err.phone ? ' bad' : '')}>
        <span>Telefon raqam</span>
        <input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))}
          onFocus={() => !phone && setPhone('+998 ')} type="tel" inputMode="tel" autoComplete="tel"
          placeholder="+998 __ ___ __ __" maxLength={17} aria-invalid={!!err.phone} />
        <em className="lf-err">To‘liq raqam kiriting: +998 XX XXX XX XX</em>
      </label>

      <input className="lf-hp" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={company} onChange={(e) => setCompany(e.target.value)} />

      <button className="btn btn-gold btn-big lf-btn" type="submit" disabled={busy}>
        <span>{busy ? 'Yuborilmoqda…' : 'Ariza qoldirish'}</span>
        <Arrow />
      </button>

      {fail && (
        <p className="lf-fail" role="alert">
          Yuborib bo‘lmadi. <a href={telegramFallback(name.trim(), phone)} target="_blank" rel="noopener noreferrer">Telegram orqali yozing →</a>
        </p>
      )}
      <p className="lf-note">Narx va shartlarni menejerimiz qo‘ng‘iroqda tushuntiradi.</p>

      {done && (
        <div className="lf-ok" role="status" aria-live="polite">
          {duplicate ? (
            <>
              <b>Siz ariza qoldirgansiz</b>
              <span>Bu raqamdan ariza avval qabul qilingan. Menejerimiz tez orada sizga qo‘ng‘iroq qiladi.</span>
            </>
          ) : (
            <>
              <b>✓ Rahmat!</b>
              <span>Arizangiz qabul qilindi. Menejerimiz tez orada sizga qo‘ng‘iroq qiladi.</span>
            </>
          )}
        </div>
      )}
    </form>
  )
}
