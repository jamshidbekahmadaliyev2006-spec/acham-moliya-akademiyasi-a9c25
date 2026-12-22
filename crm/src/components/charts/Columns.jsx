import { useTip } from './Tip.jsx'

function niceMax(max) {
  if (max <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(max))
  for (const m of [1, 2, 4, 5, 10]) if (m * pow >= max) return m * pow
  return max
}

/**
 * Ustunli diagramma. data: [{ key, label, count }]. Ustun <= 24px, yuqori uchi 4px yumaloq,
 * yagona asos chizig'idan o'sadi. Faqat eng yuqori va oxirgi qiymat yoziladi; qolgani tooltip'da.
 * highlight: ajratib ko'rsatiladigan ustun kaliti (qolganlari och rangda).
 */
export default function Columns({ data, xEvery = 1, highlight, unit = 'ta', showAverage = false, height = 200, subLabel = '' }) {
  const [tip, bind] = useTip()
  const max = Math.max(...data.map((d) => d.count), 0)
  const top = niceMax(max)
  const ticks = [0, top / 2, top]
  const sum = data.reduce((a, d) => a + d.count, 0)
  const avg = data.length ? sum / data.length : 0
  const peak = max > 0 && data.filter((d) => d.count === max).length === 1 ? data.findIndex((d) => d.count === max) : -1
  const last = data.length - 1

  return (
    <div className="cols" style={{ '--h': `${height}px` }}>
      <div className="cols__axis" aria-hidden="true">
        {ticks.slice().reverse().map((t) => <span key={t}>{Number.isInteger(t) ? t : t.toFixed(1)}</span>)}
      </div>
      <div className="cols__plot">
        <div className="cols__grid" aria-hidden="true"><i /><i /><i /></div>
        <div className="cols__bars" style={{ '--n': data.length }}>
          {showAverage && avg > 0 && (
            <div className="cols__avg" style={{ bottom: `${(avg / top) * 100}%` }} aria-hidden="true">
              <span>o‘rtacha {avg.toFixed(1).replace(/\.0$/, '')}</span>
            </div>
          )}
          {data.map((d, i) => {
            const isHi = highlight === undefined ? true : highlight === d.key
            const showVal = d.count > 0 && (i === peak || i === last)
            return (
              <div className="col" key={d.key} {...bind(<><b>{d.label}</b><span>{d.count} {unit}</span>{subLabel && d.sub > 0 && <span>{subLabel}: {d.sub}</span>}</>)} aria-label={`${d.label}: ${d.count} ${unit}`}>
                <div className="col__val">{showVal ? d.count : ''}</div>
                <div className={`col__bar ${isHi ? '' : 'is-dim'}`} style={{ height: `${(d.count / top) * 100}%`, minHeight: d.count ? 4 : 2 }}>
                  {d.sub > 0 && <i className="col__sub" style={{ height: `${Math.min(100, (d.sub / d.count) * 100)}%` }} />}
                </div>
              </div>
            )
          })}
        </div>
        <div className="cols__x" style={{ '--n': data.length }} aria-hidden="true">
          {data.map((d, i) => <span key={d.key}>{i % xEvery === 0 ? d.label : ''}</span>)}
        </div>
      </div>
      {tip}
      <table className="sr-only">
        <caption>Jadval ko‘rinishi</caption>
        <tbody>{data.map((d) => <tr key={d.key}><th>{d.label}</th><td>{d.count}</td></tr>)}</tbody>
      </table>
    </div>
  )
}
