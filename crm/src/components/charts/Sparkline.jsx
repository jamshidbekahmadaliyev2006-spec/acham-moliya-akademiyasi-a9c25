/** Kichik trend chizig'i: 2px chiziq, oxirgi nuqta 8px. */
export default function Sparkline({ values, color = 'var(--purple)', width = 96, height = 30 }) {
  if (!values.length) return null
  const max = Math.max(1, ...values)
  const step = values.length > 1 ? (width - 8) / (values.length - 1) : 0
  const pts = values.map((v, i) => [4 + i * step, height - 4 - (v / max) * (height - 8)])
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={`${d} L${lx},${height} L4,${height} Z`} fill={color} opacity="0.1" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="4" fill={color} stroke="#fff" strokeWidth="2" />
    </svg>
  )
}
