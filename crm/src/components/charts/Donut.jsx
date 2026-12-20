import { useState } from 'react'
import { useTip } from './Tip.jsx'

const R = 74
const C = 2 * Math.PI * R
const GAP = 2 // bo'laklar orasida 2px bo'shliq

/**
 * Halqa diagramma (<= 6 bo'lak). Markazda bosh raqam, yonida har bir bo'lakning nomi, soni va ulushi.
 * Rang bo'lak ma'nosiga bog'liq (status ranglari butun ilovada bir xil).
 */
export default function Donut({ parts, total, centerLabel = 'jami' }) {
  const [tip, bind] = useTip()
  const [hover, setHover] = useState(null)
  let offset = 0
  const shown = parts.filter((p) => p.count > 0)

  return (
    <div className="donut">
      <div className="donut__ring">
        <svg viewBox="0 0 200 200" role="img" aria-label="Status bo‘yicha taqsimot">
          <circle cx="100" cy="100" r={R} fill="none" stroke="var(--lav)" strokeWidth="26" />
          {shown.map((p) => {
            const len = (p.count / total) * C
            const seg = (
              <circle
                key={p.key}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke={p.color}
                strokeWidth={hover === p.key ? 32 : 26}
                strokeDasharray={`${Math.max(0, len - (shown.length > 1 ? GAP : 0))} ${C}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 100 100)"
                style={{ transition: 'stroke-width .15s' }}
                className="donut__seg"
                onPointerEnter={() => setHover(p.key)}
                onPointerLeave={() => setHover(null)}
                {...bind(<><b>{p.label}</b><span>{p.count} ta · {p.pct}%</span></>)}
              />
            )
            offset += len
            return seg
          })}
        </svg>
        <div className="donut__center">
          <b>{total}</b>
          <span>{centerLabel}</span>
        </div>
        {tip}
      </div>
      <ul className="donut__legend">
        {parts.map((p) => (
          <li key={p.key} className={hover === p.key ? 'is-hover' : ''} onPointerEnter={() => setHover(p.key)} onPointerLeave={() => setHover(null)}>
            <i style={{ background: p.color }} />
            <span className="donut__name">{p.label}</span>
            <b>{p.count}</b>
            <small>{p.pct}%</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
