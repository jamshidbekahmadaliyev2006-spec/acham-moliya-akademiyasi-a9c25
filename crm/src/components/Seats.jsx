import { TARIFFS } from '../../shared/constants.js'
import { seatsSold } from '../lib/stats.js'

const MAX_BLOCKS = 30

/** Tariflar bo'yicha joylar: asosiy raqam — QOLGAN joy; pastda har bir joy alohida katak (sotilgani to'q). */
export default function Seats({ leads, settings }) {
  if (!leads || !settings) return null
  const sold = seatsSold(leads)
  return (
    <div className="seats" aria-label="Tariflardagi joylar">
      {TARIFFS.map((t) => {
        const limit = settings.seats?.[t.key] ?? 0
        const n = sold[t.key]
        const left = Math.max(0, limit - n)
        const full = limit > 0 && n >= limit
        const near = !full && limit > 0 && left <= Math.max(1, Math.ceil(limit * 0.2))
        const blocks = limit > 0 && limit <= MAX_BLOCKS
        return (
          <div key={t.key} className={`seat ${full ? 'seat--full' : near ? 'seat--near' : ''}`}>
            <div className="seat__top">
              <span className="seat__name">{t.label}</span>
              <span className="seat__tag">{full ? 'Tugadi' : near ? 'Oz qoldi' : 'Ochiq'}</span>
            </div>
            <div className="seat__main">
              <b className="seat__left-n">{left}</b>
              <span className="seat__left-t">ta joy qoldi</span>
            </div>
            {blocks ? (
              <div className="seat__blocks" role="img" aria-label={`${t.label}: ${n} ta sotilgan, ${left} ta bo‘sh`}>
                {Array.from({ length: limit }, (_, i) => <i key={i} className={i < n ? 'is-sold' : ''} />)}
              </div>
            ) : (
              <div className="seat__track"><i style={{ width: `${limit ? Math.min(100, (n / limit) * 100) : 0}%` }} /></div>
            )}
            <div className="seat__foot">{n} / {limit} sotilgan</div>
          </div>
        )
      })}
    </div>
  )
}
