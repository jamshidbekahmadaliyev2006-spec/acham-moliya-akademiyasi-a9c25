import { useEffect } from 'react'
import LeadForm from './components/LeadForm'
import { CONTACT } from './data'
import { track } from './lib'

const PhoneIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.4 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z" /></svg>
)

export default function App() {
  // Forma ko'ringanda bir marta hodisa yuboriladi (retargeting uchun)
  useEffect(() => {
    const el = document.getElementById('ariza')
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.isIntersecting) { track('form_viewed'); io.disconnect() }
    }), { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <header className="bar">
        <div className="bar__in">
          <a className="mark" href="#top" aria-label="Aqcham — Moliya akademiyasi">
            <img src="/assets/aqcham-logo.webp" alt="" width="32" height="32" />
            <i>Aqcham<span> <b>/</b> Moliya akademiyasi</span></i>
          </a>
          <a className="tel" href={'tel:' + CONTACT.phone} onClick={() => track('phone_click', { label: 'header' })}>
            <PhoneIcon /><span>{CONTACT.phoneText}</span>
          </a>
        </div>
      </header>

      <main className="shell" id="top">
        <section className="intro">
          <span className="badge"><i />Birinchi oqim · 9-yanvar, Toshkent</span>
          <h1>Biznes pulini raqamlar bilan boshqaring</h1>
          <p className="lede">Biznes egalari va ularning moliyachilari uchun offline kurs.{' '}
            <b>Ariza qoldiring — menejerimiz qo‘ng‘iroq qilib</b>, dastur, tariflar va narxlar haqida to‘liq aytib beradi.</p>
        </section>
        <LeadForm id="ariza" source="landing" />
      </main>

      <footer className="foot">
        <div className="foot__in">
          <span>Aqcham — moliya autsorsing kompaniyasi</span>
          <a href={'tel:' + CONTACT.phone} onClick={() => track('phone_click', { label: 'footer' })}>{CONTACT.phoneText}</a>
          <a href={CONTACT.telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram_click')}>Telegram</a>
        </div>
      </footer>
    </>
  )
}
