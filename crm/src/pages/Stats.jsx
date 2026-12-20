import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useLeads } from '../hooks.js'
import { computeStats, PERIODS } from '../lib/stats.js'

function Kpi({ label, value, hint, tone }) {
  return (
    <div className={`kpi ${tone ? `kpi--${tone}` : ''}`}>
      <div className="kpi__label">{label}</div>
      <div className="kpi__value">{value}</div>
      {hint && <div className="kpi__hint">{hint}</div>}
    </div>
  )
}

function Breakdown({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <section className="card">
      <h3>{title}</h3>
      {!rows.length && <p className="muted">Ma’lumot yo‘q</p>}
      {rows.map((r) => (
        <div className="bar-row" key={r.key}>
          <div className="bar-row__label"><span>{r.label}</span><span>{r.count} · {r.pct}%</span></div>
          <div className="bar"><div className="bar__fill" style={{ width: `${(r.count / max) * 100}%` }} /></div>
        </div>
      ))}
    </section>
  )
}

function DailyChart({ daily }) {
  const max = Math.max(1, ...daily.map((d) => d.count))
  const dense = daily.length > 14
  const every = Math.ceil(daily.length / 12)
  return (
    <section className="card">
      <h3>Kunlik leadlar</h3>
      <div className="daily" style={{ '--n': daily.length }}>
        {daily.map((d, i) => (
          <div className="daily__col" key={d.key} title={`${d.label}: ${d.count}`}>
            <div className="daily__val">{!dense || d.count ? d.count || '' : ''}</div>
            <div className="daily__bar" style={{ height: `${(d.count / max) * 100}%` }} />
            <div className="daily__lbl">{i % every === 0 ? d.label : ''}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function Stats() {
  const { leads, error, loading, refresh } = useLeads()
  const [period, setPeriod] = useState('30')
  const s = useMemo(() => (leads ? computeStats(leads, period) : null), [leads, period])

  return (
    <>
      <div className="page__head">
        <h1>Statistika</h1>
        <div className="page__tools">
          <div className="seg">
            {PERIODS.map((p) => (
              <button key={p.key} className={period === p.key ? 'is-active' : ''} onClick={() => setPeriod(p.key)}>{p.label}</button>
            ))}
          </div>
          <button className="btn btn--ghost" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Yangilash</button>
        </div>
      </div>
      {error && <div className="alert">{error}</div>}
      {!s && !error && <div className="empty">Yuklanmoqda…</div>}
      {s && (
        <>
          <div className="kpis">
            <Kpi label="Jami leadlar" value={s.total} />
            <Kpi label="Bugun" value={s.today} />
            <Kpi label="Kelishildi" value={s.agreed} hint={`${s.conversion}% konversiya`} tone="good" />
            <Kpi label="Hali tegilmagan" value={s.untouched} hint="status: Yangi" tone="info" />
            <Kpi label="Javob bermadi" value={s.noAnswer} hint="qayta qo‘ng‘iroq kerak" tone="warn" />
          </div>
          <DailyChart daily={s.daily} />
          <div className="grid2">
            <Breakdown title="Status bo‘yicha" rows={s.byStatus} />
            <Breakdown title="Tarif bo‘yicha" rows={s.byTariff} />
            <Breakdown title="Manba bo‘yicha" rows={s.bySource} />
            <Breakdown title="Kampaniya bo‘yicha" rows={s.byCampaign} />
            <Breakdown title="Til bo‘yicha" rows={s.byLang} />
          </div>
        </>
      )}
    </>
  )
}
