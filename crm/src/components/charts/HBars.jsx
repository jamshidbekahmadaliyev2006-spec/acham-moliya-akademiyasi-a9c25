import { useTip } from './Tip.jsx'

/** Tartiblangan gorizontal ustunlar: nom, ustun (10px, o'ng uchi 4px yumaloq) va uchida bitta raqam. */
export default function HBars({ rows, empty = 'Ma’lumot yo‘q' }) {
  const [tip, bind] = useTip()
  if (!rows.length) return <p className="muted">{empty}</p>
  const max = Math.max(1, ...rows.map((r) => r.count))
  const topUnique = rows.length === 1 || rows[0].count > rows[1].count
  return (
    <div className="hbars">
      {rows.map((r, i) => (
        <div className="hbar" key={r.key} {...bind(<><b>{r.label}</b><span>{r.count} ta · {r.pct}%</span></>)}>
          <div className="hbar__label">
            <span>{r.label}</span>
            <b>{r.count}</b>
          </div>
          <div className="hbar__track">
            <div className={`hbar__fill ${i === 0 && topUnique ? '' : rows.length > 1 && !topUnique ? '' : 'is-dim'}`} style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} />
          </div>
        </div>
      ))}
      {tip}
    </div>
  )
}
