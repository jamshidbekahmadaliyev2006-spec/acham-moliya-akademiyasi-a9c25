import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react'
import { STATUS_COLOR } from '../../shared/constants.js'
import { useLeads } from '../hooks.js'
import { computeStats, PERIODS } from '../lib/stats.js'
import Columns from '../components/charts/Columns.jsx'
import Donut from '../components/charts/Donut.jsx'
import HBars from '../components/charts/HBars.jsx'
import Sparkline from '../components/charts/Sparkline.jsx'

function Kpi({ label, value, hint, tone, children }) {
  return (
    <div className={`kpi ${tone ? `kpi--${tone}` : ''}`}>
      <div className="kpi__label">{label}</div>
      <div className="kpi__row">
        <div className="kpi__value">{value}</div>
        {children}
      </div>
      {hint && <div className="kpi__hint">{hint}</div>}
    </div>
  )
}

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

export default function Stats() {
  const { leads, error, loading, refresh } = useLeads()
  const [period, setPeriod] = useState('30')
  const s = useMemo(() => (leads ? computeStats(leads, period) : null), [leads, period])
  const periodLabel = PERIODS.find((p) => p.key === period).label

  const hMax = s ? Math.max(...s.hours.map((h) => h.count)) : 0
  const tops = s ? s.hours.filter((h) => h.count === hMax && hMax > 0) : []
  const peak = tops.length === 1 ? tops[0] : null
  const statusParts = s?.byStatus.map((r) => ({ ...r, color: STATUS_COLOR[r.key] })) || []
  const spark = s ? s.daily.slice(-14).map((d) => d.count) : []

  return (
    <>
      <div className="page__head">
        <h1>Statistika</h1>
        <div className="page__tools">
          <div className="seg" role="tablist" aria-label="Davr">
            {PERIODS.map((p) => (
              <button key={p.key} role="tab" aria-selected={period === p.key} className={period === p.key ? 'is-active' : ''} onClick={() => setPeriod(p.key)}>{p.label}</button>
            ))}
          </div>
          <button className="btn btn--ghost" onClick={() => refresh()} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Yangilash</button>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {!s && !error && <div className="empty">Yuklanmoqda…</div>}

      {s && (
        <>
          <div className="kpis">
            <Kpi
              label="Jami leadlar"
              value={s.total}
              hint={s.prevTotal !== null ? <Delta pct={s.deltaPct} label={`oldingi ${periodLabel}: ${s.prevTotal} ta`} /> : 'barcha vaqt'}
            >
              <Sparkline values={spark} />
            </Kpi>
            <Kpi label="Bugun" value={s.today} hint="bugun kelgan arizalar" />
            <Kpi label="Kelishildi" value={s.agreed} tone="good" hint={`${s.conversion}% konversiya`}>
              <div className="meter" aria-hidden="true"><i style={{ width: `${s.conversion}%` }} /></div>
            </Kpi>
            <Kpi label="Hali tegilmagan" value={s.untouched} tone="info" hint="status: Yangi" />
            <Kpi label="Javob bermadi" value={s.noAnswer} tone="warn" hint="qayta qo‘ng‘iroq kerak" />
          </div>

          {s.total === 0 ? (
            <div className="empty card">Bu davrda arizalar yo‘q.</div>
          ) : (
            <>
              <div className="grid-main">
                <Card title="Kunlik leadlar" sub={`${periodLabel} ichida kuniga kelgan arizalar`} className="grid-main__wide">
                  <Columns data={s.daily} xEvery={Math.ceil(s.daily.length / 8)} showAverage height={300} />
                </Card>
                <Card title="Status bo‘yicha" sub="Arizalar hozir qaysi bosqichda">
                  <Donut parts={statusParts} total={s.total} />
                </Card>
              </div>

              <div className="grid2">
                <Card title="Qaysi soatda ariza ko‘p keladi" sub={peak ? `Eng faol vaqt: ${peak.label} (${peak.count} ta). Qo‘ng‘iroqni shu vaqtga rejalang.` : 'Soatlar kesimida kelgan arizalar'}>
                  <Columns data={s.hours} xEvery={3} highlight={peak ? peak.key : undefined} height={160} />
                </Card>
                <Card title="Tarif bo‘yicha" sub="Mijoz qaysi tarifni tanlagan">
                  <HBars rows={s.byTariff} />
                </Card>
              </div>

              <div className="grid3">
                <Card title="Manba bo‘yicha"><HBars rows={s.bySource} /></Card>
                <Card title="Kampaniya bo‘yicha"><HBars rows={s.byCampaign} /></Card>
                <Card title="Til bo‘yicha"><HBars rows={s.byLang} /></Card>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}
