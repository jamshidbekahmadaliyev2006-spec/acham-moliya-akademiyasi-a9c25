import LeadForm from './LeadForm'
import Arrow from './Arrow'
import { CONTACT, STATS } from '../data'
import { track, useCountUp } from '../lib'

function Stat({ n, label }) {
  const v = useCountUp(n)
  return <div className="stat"><b>{v}</b><span>{label}</span></div>
}

const goForm = (label) => () => track('application_form_open', { label })

export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="wrap">
        <nav className="topbar" aria-label="Asosiy">
          <a className="brand" href="#top" aria-label="Aqcham — bosh sahifa">
            <span className="brand-logo"><img src="/assets/aqcham-logo.webp" width="42" height="42" alt="Aqcham logotipi" /></span>
            <span><b>Aqcham</b><small>Moliya akademiyasi</small></span>
          </a>
          <div className="top-actions">
            <a className="top-phone" href={'tel:' + CONTACT.phone} onClick={() => track('phone_click', { label: 'header' })}>{CONTACT.phoneText}</a>
            <a className="btn btn-gold top-cta" href="#ariza" onClick={goForm('header')}>Ariza qoldirish</a>
          </div>
        </nav>

        <div className="hero-grid">
          <div>
            <span className="eyebrow"><i aria-hidden="true" />9-yanvar — 7-fevral · Toshkent, offline</span>
            <h1>Biznes pulini <em>raqamlar bilan</em> boshqaring.</h1>
            <p className="lead">7-fevralga kelib yanvar hisobotlaringiz tayyor — 2027-yilni tartibli moliya bilan boshlang.</p>

            <LeadForm id="ariza" source="hero" title="Ariza qoldiring — menejer o‘zi qo‘ng‘iroq qiladi" />

            <a className="tg-link" href={CONTACT.telegram} target="_blank" rel="noopener noreferrer"
              onClick={() => track('telegram_click', { label: 'hero' })}>Telegram orqali savol berish →</a>

            <div className="stats">{STATS.map((s) => <Stat key={s.n} {...s} />)}</div>
          </div>

          <div className="report-wrap" aria-label="Pul oqimi hisobotining ko‘rgazmali namunasi">
            <div className="report">
              <div className="report-head"><span>Pul oqimi hisoboti</span><span>Namuna</span></div>
              <p className="report-label">Oylik sof pul oqimi</p>
              <div className="report-value"><b>+24%</b><small>▲ o‘sish</small></div>
              <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
              <div className="rows">
                <div><span>Kirim</span><b>Aniq</b></div>
                <div><span>Xarajat</span><b>Nazoratda</b></div>
                <div><span>Sof foyda</span><b>Ko‘rinadi</b></div>
              </div>
              <p className="report-foot">Ko‘rgazmali namuna · real kompaniya ma’lumoti emas</p>
            </div>
            <span className="sticker">✓ Yanvar hisobotlari — o‘z biznesingizda</span>
          </div>
        </div>
      </div>
    </header>
  )
}
