import { useState } from 'react'
import Arrow from './Arrow'
import LeadForm from './LeadForm'
import { CONTACT, FAQ, GOALS, LOGOS, MODULES, PAIN, RESULTS, STEPS, STRIP, TARIFFS } from '../data'
import { track } from '../lib'

const goForm = (label) => () => track('application_form_open', { label })

export function Strip() {
  return (
    <section className="strip" aria-label="Asosiy afzalliklar">
      <div className="wrap strip-in">
        {STRIP.map(([b, l1, l2]) => <div key={b}><b>{b}</b><span>{l1}<br />{l2}</span></div>)}
      </div>
    </section>
  )
}

export function Pain() {
  return (
    <section className="section" id="muammo"><div className="wrap">
      <div className="head reveal"><span className="kicker">Tanish holatmi?</span><h2 className="h2">Pul aylanadi. Foyda qayerda?</h2></div>
      <div className="pain">
        {PAIN.map(([h, p]) => (
          <article className="reveal" key={h}><span className="ic" aria-hidden="true">×</span><h3>{h}</h3><p>{p}</p></article>
        ))}
      </div>
    </div></section>
  )
}

export function Results() {
  const spot = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%')
    e.currentTarget.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%')
  }
  return (
    <section className="section alt" id="natija"><div className="wrap">
      <div className="head reveal"><span className="kicker">Kurs natijasi</span><h2 className="h2">3 ta hisobot. O‘z biznesingiz bo‘yicha.</h2></div>
      <div className="results">
        {RESULTS.map(([n, h, p]) => (
          <article className="result reveal" key={n} onMouseMove={spot}><span className="n">{n}</span><h3>{h}</h3><p>{p}</p></article>
        ))}
      </div>
      <div className="chips reveal">
        {['Bilvosita pul oqimi', 'Moliya modeli', 'Sertifikat'].map((c) => <span className="chip" key={c}><b>+</b> {c}</span>)}
      </div>
      <div className="goal reveal">
        <div><h3>7-fevralga kelib siz:</h3><span className="goal-date">9-yanvardan o‘z biznesingizda kassa va hisobotlarni yuritasiz.</span></div>
        <ul>
          {GOALS.map((g) => Array.isArray(g)
            ? <li key={g[0]}><span>{g[0]} <small>{g[1]}</small></span></li>
            : <li key={g}>{g}</li>)}
        </ul>
      </div>
    </div></section>
  )
}

export function Program() {
  return (
    <section className="section" id="dastur"><div className="wrap">
      <div className="head reveal"><span className="kicker">Dastur</span><h2 className="h2">5 modul — kassadan moliya modeligacha.</h2>
        <p className="sub">Har shanba va yakshanba offline dars, ish kunlari — o‘z kompaniyangizda amaliyot.</p></div>
      <div className="program">
        {MODULES.map((m) => (
          <article className={'mod reveal' + (m.last ? ' last' : '')} key={m.when}>
            <span className="when">{m.when}</span><h3>{m.title}</h3>
            <dl>
              {m.days.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
              {m.online && <div className="online"><dt>{m.online[0]}</dt><dd>{m.online[1]}</dd></div>}
            </dl>
          </article>
        ))}
      </div>
      <p className="swipe-hint">← modullarni suring →</p>
      <p className="small-note reveal">Darslar 10:00–17:00. Mavzular tartibi va ularga ajratilgan vaqt o‘zgarishi mumkin, asosiy hisobotlar va moliya modeli darslari to‘liq o‘tiladi.</p>
    </div></section>
  )
}

export function Format() {
  return (
    <section className="section alt" id="format"><div className="wrap">
      <div className="head reveal"><span className="kicker">Format</span><h2 className="h2">O‘rganing. Qo‘llang. Natijani ko‘ring.</h2></div>
      <div className="steps">
        {STEPS.map(([h, p], i) => <article className="step reveal" key={h}><b>{i + 1}</b><h3>{h}</h3><p>{p}</p></article>)}
      </div>
      <p className="rule reveal"><b>Natija sharti:</b> ma’lumotlarni o‘z vaqtida, to‘g‘ri va intizom bilan kiritib borish. Buni biznes egasining o‘zi yoki kompaniyaning o‘z xodimi (moliyachi, buxgalter) bajaradi; jamoamiz yo‘naltiradi va tekshiradi.</p>
    </div></section>
  )
}

export function Trust() {
  const row = LOGOS.map(([f, alt]) => ({ f, alt }))
  return (
    <section className="section" id="ishonch"><div className="wrap">
      <div className="head reveal"><span className="kicker">Kimdan o‘rganasiz</span><h2 className="h2">Amaliyotchilardan — nazariyachilardan emas.</h2></div>
      <div className="team">
        <article className="reveal"><h3>Aqcham ustozlari</h3><p>Kompaniyalar moliyasini har kuni yuritadigan Aqcham jamoasi. Kursda aynan o‘z ishimizda qo‘llaydigan hisobotlar va usullarni o‘rgatamiz.</p></article>
        <article className="reveal"><h3>Mehmon spiker — Jamshidbek To‘ychiyev</h3><p>Kursning 3-haftasida mehmon sifatida chiqadi. Barcha tariflarga kiradi.</p></article>
      </div>
      <h3 className="logos-title reveal">Biz bilan ishlagan kompaniyalar</h3>
      <div className="logos-wrap reveal">
        <ul className="logos">
          {row.map(({ f, alt }) => <li key={f}><img src={`/assets/clients/${f}.webp`} alt={alt} loading="lazy" decoding="async" /></li>)}
          {row.map(({ f }) => <li className="dup" key={'d' + f} aria-hidden="true"><img src={`/assets/clients/${f}.webp`} alt="" loading="lazy" decoding="async" /></li>)}
        </ul>
      </div>
    </div></section>
  )
}

export function Tariffs() {
  return (
    <section className="section alt" id="tariflar"><div className="wrap">
      <div className="head reveal"><span className="kicker">Tariflar</span><h2 className="h2">Sizga qaysi yordam mos?</h2>
        <p className="sub">Bilim hamma tarifda bir xil. Farqi — amaliyotdagi yordamda.</p>
        <p className="seats"><span>Premium va VIP uchun jami <b>22 ta joy</b></span><span>VIP — <b>atigi 10 ta</b></span></p></div>
      <div className="tariffs">
        {TARIFFS.map((t) => (
          <article className={'tariff reveal' + (t.best ? ' best' : '')} key={t.tag}>
            <small>{t.tag}</small><h3>{t.title}</h3>
            <ul>{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
            {t.foot && <p className="foot">{t.foot}</p>}
            <a className={'btn ' + (t.best ? 'btn-gold' : 'btn-line')} href="#ariza" onClick={goForm('tariff_' + t.tag.split(' ')[0].toLowerCase())}>Ariza qoldirish</a>
          </article>
        ))}
      </div>
      <p className="swipe-hint">← tariflarni suring →</p>
      <p className="note reveal">Narx va to‘lov shartlarini menejer aytadi.</p>
    </div></section>
  )
}

export function Faq() {
  return (
    <section className="section" id="savollar"><div className="wrap faq">
      <div className="reveal"><span className="kicker">Savollar</span><h2 className="h2">Qisqa javoblar.</h2></div>
      <div className="faq-list reveal">
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>
    </div></section>
  )
}

export function Final() {
  return (
    <section className="section final-wrap"><div className="wrap final">
      <div className="final-box reveal">
        <h2>2027-yilni tartibli moliya bilan boshlang.</h2>
        <p>Ro‘yxatdan o‘tish 8-yanvargacha. Ariza qoldiring yoki qo‘ng‘iroq qiling:{' '}
          <a href={'tel:' + CONTACT.phone} onClick={() => track('phone_click', { label: 'final' })}>{CONTACT.phoneText}</a></p>
        <LeadForm id="ariza2" source="final" title="Joyingizni band qiling" badge={false} />
      </div>
    </div></section>
  )
}

export function Footer() {
  return (
    <footer className="footer"><div className="wrap">
      <span>© Aqcham Moliya akademiyasi · Toshkent, Chilonzor tumani, Orion Plaza</span>
      <span>* 20 kunlik nazorat Premium va VIP tariflarida</span>
    </div></footer>
  )
}

export function StickyBar({ show }) {
  return (
    <div className={'mobile-cta' + (show ? ' show' : '')}>
      <a className="btn btn-gold" href="#ariza" onClick={goForm('mobile_sticky')}>Ariza qoldirish <Arrow /></a>
    </div>
  )
}
