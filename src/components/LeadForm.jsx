import { useState } from 'react'
import Arrow from './Arrow'
import Picker from './Picker'
import { CONTACT, SIZES, WHOS } from '../data'
import { formatPhone, phoneValid, submitLead, telegramFallback, track } from '../lib'

export default function LeadForm({ id = 'ariza', source = 'landing' }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [size, setSize] = useState('')
  const [who, setWho] = useState('')
  const [company, setCompany] = useState('') // honeypot
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const [fail, setFail] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    const errors = { name: name.trim().length < 2, phone: !phoneValid(phone), size: !size, who: !who }
    setErr(errors)
    if (Object.values(errors).some(Boolean)) {
      const first = ['name', 'phone', 'size', 'who'].find((k) => errors[k])
      document.getElementById({ name: 'name', phone: 'phone', size: 'sizeBtn', who: 'whoBtn' }[first])?.focus()
      return
    }
    if (company) { setDone(true); return } // bot
    setBusy(true); setFail(false)
    try {
      const res = await submitLead({ name: name.trim(), phone, source, company, company_size: size, who })
      if (res?.duplicate) {
        track('lead_duplicate', { label: source }) // takroriy ariza konversiya sifatida sanalmaydi
        setDuplicate(true)
      } else {
        track('lead_submit', { label: source, company_size: size, who })
        if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Moliya akademiyasi' })
      }
      setDone(true)
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch {
      track('lead_submit_failed', { label: source })
      setFail(true)
    } finally { setBusy(false) }
  }

  const clear = (k) => setErr((x) => ({ ...x, [k]: false }))

  return (
    <section className={'card' + (done ? ' is-sent' : '') + (duplicate ? ' is-dup' : '')} id={id}>
      <p className="eyebrow">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.3L21 10l-5.4 3.9L17 21l-5-3.6L7 21l1.4-7.1L3 10l6.8-1.7z" /></svg>
        BEPUL MASLAHAT
      </p>
      <h2>Ariza qoldiring</h2>
      <p className="sub">Ismingiz va raqamingizni yozing. Qolgan hamma narsani menejerimiz telefonda tushuntiradi.</p>

      <form className="form" noValidate onSubmit={onSubmit} aria-label="Ariza qoldirish">
        <div className={'field' + (err.name ? ' field--bad' : '')}>
          <label htmlFor="name">Ismingiz</label>
          <input id="name" type="text" autoComplete="name" placeholder="Ism va familiya" maxLength={60}
            value={name} onChange={(e) => { setName(e.target.value); clear('name') }} aria-invalid={!!err.name} />
          <p className="err">Ismingizni yozing</p>
        </div>

        <div className={'field' + (err.phone ? ' field--bad' : '')}>
          <label htmlFor="phone">Telefon raqamingiz</label>
          <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="+998 (__) ___-__-__" maxLength={19}
            value={phone} onFocus={() => !phone && setPhone('+998 (')}
            onChange={(e) => { setPhone(formatPhone(e.target.value)); clear('phone') }} aria-invalid={!!err.phone} />
          <p className="err">To‘liq raqam kiriting</p>
        </div>

        <Picker id="sizeBtn" label="Kompaniyangizda nechta xodim bor?" title="Xodimlar soni" options={SIZES}
          value={size} onChange={(v) => { setSize(v); clear('size') }} error={err.size} />
        <Picker id="whoBtn" label="Kursga kim qatnashadi?" title="Kim qatnashadi" options={WHOS}
          value={who} onChange={(v) => { setWho(v); clear('who') }} error={err.who} />

        <input className="lf-hp" type="text" name="hp_trap_x1" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore aria-hidden="true"
          value={company} onChange={(e) => setCompany(e.target.value)} />

        <button className="go" type="submit" disabled={busy}>
          <span>{busy ? 'Yuborilmoqda…' : 'Menga qo‘ng‘iroq qiling'}</span>
          <Arrow />
        </button>

        {fail && (
          <p className="lf-fail" role="alert">
            Arizani yuborib bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring yoki{' '}
            <a href={telegramFallback(name.trim(), phone)} target="_blank" rel="noopener noreferrer">Telegramda yozing</a>.
          </p>
        )}
      </form>

      <p className="fine">Raqamingiz faqat shu kurs bo‘yicha bog‘lanish uchun ishlatiladi.</p>
      <p className="trust">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></svg>
        Maslahat bepul. Ariza qoldirish sizni to‘lovga majbur qilmaydi.
      </p>

      <div className="done" role="status" aria-live="polite">
        <div className="done__ic">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
        </div>
        <h2>{duplicate ? 'Arizangiz avval qabul qilingan' : 'Arizangiz qabul qilindi'}</h2>
        <p>{duplicate ? 'Bu raqamdan ariza oldin qoldirilgan. Menejerimiz tez orada bog‘lanadi.' : 'Menejerimiz bugun siz bilan bog‘lanadi.'}</p>
        <p>Tezroq bog‘lanmoqchi bo‘lsangiz — <a href={CONTACT.telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram_click')}>Telegramda yozing</a>.</p>
      </div>
    </section>
  )
}
