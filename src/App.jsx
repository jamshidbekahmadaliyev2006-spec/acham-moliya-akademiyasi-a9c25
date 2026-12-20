import LeadForm from './components/LeadForm'
import Arrow from './components/Arrow'
import { CONTACT, FEATURES, STATS, TOPICS } from './data'
import { track } from './lib'

export default function App() {
  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <a className="brand" href="#top" aria-label="Aqcham">
            <span className="logo"><img src="/assets/aqcham-logo.webp" width="34" height="34" alt="Aqcham" /></span>
            <span><b>Aqcham</b><small>Moliya akademiyasi</small></span>
          </a>
          <a className="phone" href={'tel:' + CONTACT.phone} onClick={() => track('phone_click', { label: 'header' })}>{CONTACT.phoneText}</a>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="wrap">
            <h1>Biznes pulini <em>raqamlar bilan</em> boshqaring.</h1>
            <p className="lead">9-yanvar — 7-fevral, Toshkent. Ariza qoldiring — menejer o‘zi qo‘ng‘iroq qiladi.</p>

            <ul className="features">
              {FEATURES.map((f) => <li key={f}><i aria-hidden="true">✓</i>{f}</li>)}
            </ul>

            <LeadForm id="ariza" source="hero" title="Ariza qoldiring" />
          </div>
        </section>

        <section className="stats">
          <div className="wrap stats-in">
            {STATS.map(([b, s]) => <div key={b}><b>{b}</b><span>{s}</span></div>)}
          </div>
        </section>

        <section className="topics">
          <div className="wrap">
            <h2>Kursda nimani o‘rganasiz</h2>
            <div className="grid">
              {TOPICS.map((t, i) => <div className="card" key={t}><span>0{i + 1}</span>{t}</div>)}
            </div>
          </div>
        </section>

        <section className="cta2">
          <div className="wrap">
            <h2>Savolingiz bormi?</h2>
            <a className="btn" href="#ariza" onClick={() => track('application_form_open', { label: 'secondary' })}>ARIZA QOLDIRISH <Arrow /></a>
            <a className="tg" href={CONTACT.telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram_click')}>yoki Telegram’da yozing →</a>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <b>Aqcham Moliya akademiyasi</b>
          <span>Toshkent, Chilonzor tumani, Orion Plaza</span>
          <a href={'tel:' + CONTACT.phone}>{CONTACT.phoneText}</a>
          <a className="btn-line" href="#ariza">ARIZA QOLDIRISH</a>
        </div>
      </footer>
    </>
  )
}
