import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarDays } from 'lucide-react'
import { STATUS_COLOR, TARIFFS } from '../../shared/constants.js'
import { useOutletContext } from 'react-router-dom'
import Kpi from '../components/Kpi.jsx'
import { useToast } from '../components/Toast.jsx'
import { api } from '../lib/api.js'
import { formatDuration } from '../lib/contacts.js'
import { dayKey, formatMoney, formatSom, formatUsd } from '../lib/format.js'
import { computeStats, CUSTOM, PERIODS, rangeLabel } from '../lib/stats.js'
import Columns from '../components/charts/Columns.jsx'
import Donut from '../components/charts/Donut.jsx'
import HBars from '../components/charts/HBars.jsx'

function Delta({ pct, label }) {
  if (pct === null || pct === undefined) return <span>{label}</span>
  const up = pct >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <div className={`delta ${up ? 'delta--up' : 'delta--down'}`}>
      <Icon size={14} /> {up ? '+' : ''}{pct}% <span>{label}</span>
    </div>
  )
}

const Card = ({ title, sub, children, className = '' }) => (
  <section className={`card ${className}`}>
    <header className="card__head">
      <h3>{title}</h3>
      {sub && <p>{sub}</p>}
    </header>
    {children}
  </section>
)

/** Voronka: har bosqichda nechta lid qolgani va oldingi bosqichdan necha foizi o'tgani. */
function Funnel({ rows }) {
  const max = Math.max(1, rows[0]?.count || 0)
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div className="hbar" key={r.key}>
          <div className="hbar__label">
            <span>{r.label}</span>
            <b>{r.count}{r.passed !== null && <small className="muted"> · {r.passed}% o‘tdi</small>}</b>
          </div>
          <div className="hbar__track"><div className="hbar__fill" style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  )
}

const today = () => dayKey(new Date().toISOString())
const daysAgo = (n) => dayKey(new Date(Date.now() - n * 86_400_000).toISOString())

/** Joylar soni va kunlik reklama xarajati. */
function Settings({ settings, setSettings }) {
  const toast = useToast()
  const [seats, setSeats] = useState(null)
  const [day, setDay] = useState(today())
  const [usd, setUsd] = useState('')
  const [busy, setBusy] = useState(false)
  const form = seats || settings.seats
  const recent = Object.entries(settings.spend).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 5)

  async function save(patch, ok) {
    setBusy(true)
    try {
      setSettings((await api.saveSettings(patch)).settings)
      toast(ok)
      return true
    } catch (e) {
      toast(e.message, 'err')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid-set">
      <Card title="Reklama xarajati" sub="Kunlik summani kiriting — lid va mijoz narxi o‘zi hisoblanadi.">
        <form
          className="setrow"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await save({ spend: { day, amount: usd === '' ? null : Number(usd) } }, usd === '' ? 'Xarajat o‘chirildi' : 'Xarajat saqlandi')) setUsd('')
          }}
        >
          <label className="field field--inline">Kun<input className="field__input" type="date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} /></label>
          <label className="field field--inline">Summa, $<input className="field__input" type="number" min="0" step="0.01" inputMode="decimal" placeholder="0" value={usd} onChange={(e) => setUsd(e.target.value)} /></label>
          <button className="btn btn--primary" disabled={busy || !day}>Saqlash</button>
        </form>
        {recent.length > 0 && (
          <ul className="spendlist">
            {recent.map(([d, v]) => (
              <li key={d}><button type="button" onClick={() => { setDay(d); setUsd(String(v)) }}>{d.split('-').reverse().join('.')}</button><b>{formatUsd(v)}</b></li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Tariflardagi joylar" sub="Leadlar sahifasida sotilgan / limit ko‘rinadi.">
        <form
          className="setrow"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await save({ seats: Object.fromEntries(TARIFFS.map((t) => [t.key, Number(form[t.key])])) }, 'Joylar saqlandi')) setSeats(null)
          }}
        >
          {TARIFFS.map((t) => (
            <label className="field field--inline" key={t.key}>{t.label}
              <input className="field__input" type="number" min="0" max="9999" inputMode="numeric" value={form[t.key]} onChange={(e) => setSeats({ ...form, [t.key]: e.target.value })} />
            </label>
          ))}
          <button className="btn btn--primary" disabled={busy}>Saqlash</button>
        </form>
      </Card>
    </div>
  )
}

export default function Stats() {
  const { leads, error, settings, setSettings } = useOutletContext()
  const [range, setRange] = useState({ key: '30' })
  const s = useMemo(() => (leads ? computeStats(leads, range, settings?.spend || {}) : null), [leads, range, settings])
  const periodLabel = rangeLabel(range)

  const hMax = s ? Math.max(...s.hours.map((h) => h.count)) : 0
  const tops = s ? s.hours.filter((h) => h.count === hMax && hMax > 0) : []
  const peak = tops.length === 1 ? tops[0] : null
  const statusParts = s?.byStatus.map((r) => ({ ...r, color: STATUS_COLOR[r.key] })) || []
  const custom = range.key === CUSTOM
  const setDate = (k, v) => v && setRange((r) => ({ ...r, [k]: v, ...(k === 'from' && r.to < v ? { to: v } : {}) }))

  return (
    <>
      <div className="page__head">
        <h1>Statistika</h1>
        <div className="page__tools">
          <div className="seg seg--scroll" role="tablist" aria-label="Davr">
            {PERIODS.map((p) => (
              <button key={p.key} role="tab" aria-selected={range.key === p.key} className={range.key === p.key ? 'is-active' : ''} onClick={() => setRange({ key: p.key })}>{p.label}</button>
            ))}
            <button role="tab" aria-selected={custom} className={custom ? 'is-active' : ''} onClick={() => setRange({ key: CUSTOM, from: daysAgo(6), to: today() })}><CalendarDays size={14} className="ic" /> Sana</button>
          </div>
        </div>
      </div>
      {custom && (
        <div className="daterange">
          <label>Dan<input type="date" value={range.from} max={range.to} onChange={(e) => setDate('from', e.target.value)} /></label>
          <label>Gacha<input type="date" value={range.to} min={range.from} max={today()} onChange={(e) => setDate('to', e.target.value)} /></label>
        </div>
      )}

      {error && <div className="alert">{error}</div>}
      {!s && !error && <div className="empty">Yuklanmoqda…</div>}

      {s && (
        <>
          <div className="kpis">
            <Kpi
              label="Jami leadlar"
              value={s.total}
              hint={s.prevTotal !== null ? <Delta pct={s.deltaPct} label={`oldingi davr: ${s.prevTotal} ta`} /> : 'tanlangan davr'}
            />
            <Kpi label="Bugun" value={s.today} hint="bugun kelgan arizalar" />
            <Kpi label="Sotildi" value={s.sold} tone="good" hint={`${s.conversion}% konversiya`} />
            <Kpi label="Tushgan summa" value={formatMoney(s.revenue)} tone="good" hint="so‘m, sotilganlardan" />
            <Kpi label="Kutilayotgan" value={formatMoney(s.expected)} tone="warn" hint={`${s.pendingCount} ta to‘lov kutilmoqda`} />
            <Kpi label="Hali tegilmagan" value={s.untouched} tone={s.untouched > 5 ? 'warn' : 'info'} hint="status: Yangi" />
            <Kpi label="Javob bermadi" value={s.noAnswer} tone="warn" hint="qayta qo‘ng‘iroq kerak" />
            <Kpi label="Javob vaqti" value={s.avgReactionMs === null ? '—' : formatDuration(s.avgReactionMs)} tone={s.avgReactionMs !== null && s.avgReactionMs > 15 * 60_000 ? 'warn' : 'good'} hint="o‘rtacha, lid kelgandan" />
            <Kpi label="Lid narxi" value={s.cpl === null ? '—' : formatUsd(s.cpl)} hint={s.spend ? `xarajat ${formatUsd(s.spend)}` : 'xarajat kiritilmagan'} />
            <Kpi label="Mijoz narxi" value={s.cac === null ? '—' : formatUsd(s.cac)} hint="bitta sotuv uchun" />
          </div>

          {s.total === 0 ? (
            <div className="empty card">Bu davrda arizalar yo‘q.</div>
          ) : (
            <>
              <div className="grid-main">
                <Card title="Kunlik leadlar" sub={`${periodLabel} ichida kuniga kelgan arizalar. Yashil qism — sotilganlari.`} className="grid-main__wide">
                  <Columns data={s.daily} xEvery={Math.max(1, Math.ceil(s.daily.length / 8))} showAverage height={300} subLabel="Sotildi" />
                </Card>
                <Card title="Status bo‘yicha" sub="Arizalar hozir qaysi bosqichda">
                  <Donut parts={statusParts} total={s.total} />
                </Card>
              </div>

              <div className="grid2">
                <Card title="Voronka" sub="Har bosqichda nechta lid qolgan">
                  <Funnel rows={s.funnel} />
                </Card>
                <Card title="Qaysi soatda ariza ko‘p keladi" sub={peak ? `Eng faol vaqt: ${peak.label} (${peak.count} ta). Qo‘ng‘iroqni shu vaqtga rejalang.` : 'Soatlar kesimida kelgan arizalar'}>
                  <Columns data={s.hours} xEvery={3} highlight={peak ? peak.key : undefined} height={160} />
                </Card>
              </div>

              <Card title="Kreativ bo‘yicha" sub="Qaysi video pul keltirdi — byudjetni shu jadvalga qarab taqsimlang." className="card--gap">
                {s.hasCreatives ? (
                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead><tr><th>Kreativ</th><th>Lid</th><th>Sotuv</th><th>Konv.</th><th>Summa</th></tr></thead>
                      <tbody>
                        {s.creatives.map((c) => (
                          <tr key={c.key || '—'}>
                            <td>{c.label}</td><td>{c.leads}</td><td className="tbl__good">{c.sold}</td>
                            <td>{c.leads ? Math.round((c.sold / c.leads) * 100) : 0}%</td>
                            <td>{c.sum ? `${formatMoney(c.sum)} so‘m` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="muted">Kreativ hali kelmagan. Reklama havolasiga Facebook e’lon ID’si (<b>?ad_id={'{{ad.id}}'}</b>) qo‘shilsa, ariza qaysi e’londan kelgani shu yerda ko‘rinadi.</p>
                )}
              </Card>

              <div className="grid2 grid2--even">
                <Card title="Tariflar bo‘yicha sotuv" sub="Sotilganlar soni va tushgan summa">
                  {s.salesByTariff.length ? (
                    <table className="tbl">
                      <thead><tr><th>Tarif</th><th>Soni</th><th>Summa</th></tr></thead>
                      <tbody>{s.salesByTariff.map((t) => <tr key={t.key}><td>{t.label}</td><td className="tbl__good">{t.count}</td><td>{t.sum ? `${formatSom(t.sum)} so‘m` : '—'}</td></tr>)}</tbody>
                    </table>
                  ) : <p className="muted">Bu davrda sotuv yo‘q.</p>}
                </Card>
                <Card title="Tarif bo‘yicha qiziqish" sub="Mijoz qaysi tarifni tanlagan">
                  <HBars rows={s.byTariff} />
                </Card>
              </div>

              <div className="grid3">
                <Card title="Manba bo‘yicha"><HBars rows={s.bySource} /></Card>
                <Card title="Kampaniya bo‘yicha"><HBars rows={s.byCampaign} /></Card>
                <Card title="Til bo‘yicha"><HBars rows={s.byLang} /></Card>
              </div>

              {(s.bySize.length > 0 || s.byWho.length > 0 || s.byReject.length > 0 || s.byOperator.length > 0) && (
                <div className="grid3 grid3--gap">
                  {s.bySize.length > 0 && <Card title="Xodimlar soni bo‘yicha"><HBars rows={s.bySize} /></Card>}
                  {s.byWho.length > 0 && <Card title="Kim qatnashadi"><HBars rows={s.byWho} /></Card>}
                  {s.byReject.length > 0 && <Card title="Rad etish sabablari"><HBars rows={s.byReject} /></Card>}
                  {s.byOperator.length > 0 && <Card title="Operator bo‘yicha" sub="Lid bilan birinchi gaplashgan"><HBars rows={s.byOperator} /></Card>}
                </div>
              )}
            </>
          )}
        </>
      )}

      {settings && <Settings settings={settings} setSettings={setSettings} />}
    </>
  )
}
