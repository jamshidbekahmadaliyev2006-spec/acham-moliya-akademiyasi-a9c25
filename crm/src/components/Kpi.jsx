export default function Kpi({ label, value, hint, tone, children }) {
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
