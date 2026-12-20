import { useState } from 'react'
import { BarChart3, ClipboardList, Eye, EyeOff, Lock, PhoneCall, UsersRound, ArrowRight, Phone } from 'lucide-react'
import { api } from '../lib/api.js'

/** 9 raqamni "(91) 114-05-88" ko'rinishiga keltiradi; +998 alohida, o'chirilmaydigan belgi. */
function maskPhone(raw) {
  const d = raw.replace(/\D/g, '').replace(/^998(?=\d{9})/, '').slice(0, 9)
  let out = ''
  if (d.length) out += `(${d.slice(0, 2)}`
  if (d.length >= 2) out += ') '
  if (d.length > 2) out += d.slice(2, 5)
  if (d.length > 5) out += `-${d.slice(5, 7)}`
  if (d.length > 7) out += `-${d.slice(7, 9)}`
  return out
}

const FEATURES = [
  { icon: ClipboardList, title: 'Arizalar', text: 'Sayt formasidan avtomat' },
  { icon: PhoneCall, title: 'Qo‘ng‘iroqlar', text: 'To‘liq nazorat' },
  { icon: UsersRound, title: 'Jamoa', text: 'Menejerlar va statuslar' },
  { icon: BarChart3, title: 'Statistika', text: 'Tahlil va o‘sish' },
]

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onLogin((await api.login(username.replace(/\D/g, ''), password)).user)
    } catch (err) {
      setError(err.message)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth__brand">
        <img src="/aqcham-logo.webp" alt="Aqcham" />
        <span className="auth__sep" />
        <span className="auth__sub">CRM</span>
      </div>

      <section className="auth__hero">
        <h1>
          Har bir arizani <br />
          <em>mijozga aylantiramiz.</em>
        </h1>
        <p>Arizalar, qo‘ng‘iroqlar va moliya statistikasi bitta tizimda.</p>
        <div className="auth__tiles">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div className="tile" key={title}>
              <span className="tile__icon"><Icon size={22} /></span>
              <b>{title}</b>
              <small>{text}</small>
            </div>
          ))}
        </div>
      </section>

      <form className="auth__card" onSubmit={submit}>
        <div className="auth__logo">
          <img src="/favicon.png" alt="" />
          <span>AQCHAM</span>
        </div>
        <h2>Xush kelibsiz!</h2>

        <label className="gfield">
          <span>Telefon raqami</span>
          <div className="gfield__box">
            <Phone size={18} />
            <b className="gfield__prefix">+998</b>
            <input
              type="tel"
              inputMode="numeric"
              placeholder="(91) 114-05-88"
              value={username}
              onChange={(e) => setUsername(maskPhone(e.target.value))}
              autoComplete="username"
              autoFocus
              required
              pattern="\(\d{2}\) \d{3}-\d{2}-\d{2}"
              title="Telefon raqamni to‘liq kiriting"
            />
          </div>
        </label>

        <label className="gfield">
          <span>Parol</span>
          <div className="gfield__box">
            <Lock size={18} />
            <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            <button type="button" className="gfield__eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>

        {error && <p className="auth__error" role="alert">{error}</p>}

        <button className="auth__submit" disabled={busy}>
          {busy ? 'Kirilmoqda…' : <>Kirish <ArrowRight size={18} /></>}
        </button>
        <div className="auth__powered"><i /><span>POWERED BY AQCHAM</span><i /></div>
      </form>
    </div>
  )
}
