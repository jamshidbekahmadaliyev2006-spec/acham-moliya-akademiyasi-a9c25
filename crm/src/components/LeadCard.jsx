import { Clock, Copy, Pencil, Phone, Trash2 } from 'lucide-react'
import { STATUS_LABEL, TARIFF_LABEL } from '../../shared/constants.js'
import { formatDateTime, formatPhoneView } from '../lib/format.js'
import { useToast } from './Toast.jsx'

export default function LeadCard({ lead, onStatus, onHistory, onDelete }) {
  const toast = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lead.phone)
      toast('Raqam nusxalandi')
    } catch {
      toast('Nusxalab bo‘lmadi', 'err')
    }
  }
  const campaign = lead.utm?.campaign
  const src = lead.utm?.source || lead.source

  return (
    <article className={`lead lead--${lead.status}`}>
      <div className="lead__main">
        <div className="lead__top">
          <h3 className="lead__name">{lead.name}</h3>
          <span className={`badge badge--${lead.status}`}>{STATUS_LABEL[lead.status]}</span>
          {lead.repeatCount > 0 && <span className="badge badge--repeat" title="Qayta ariza qoldirgan">+{lead.repeatCount} qayta</span>}
        </div>
        <div className="lead__phone">
          <button className="phone-pill" onClick={copy} title="Nusxalash">
            {formatPhoneView(lead.phone)} <Copy size={14} />
          </button>
          <a className="call-btn" href={`tel:${lead.phone}`} aria-label="Qo‘ng‘iroq qilish"><Phone size={16} /></a>
        </div>
        <div className="tags">
          {lead.tariff && <span className="tag">{TARIFF_LABEL[lead.tariff]}</span>}
          <span className="tag">{(lead.lang || 'uz').toUpperCase()}</span>
          {src && <span className="tag">Manba: {src}</span>}
          {campaign && <span className="tag">Kampaniya: {campaign}</span>}
        </div>
        <div className="lead__date">Kelgan: {formatDateTime(lead.createdAt)}</div>
      </div>
      <div className="lead__side">
        <div className="note">
          {lead.lastComment ? (
            <>
              <div className="note__label">Oxirgi izoh</div>
              <p>{lead.lastComment.text}</p>
              <div className="note__time">{formatDateTime(lead.lastComment.at)} · {lead.lastComment.by}</div>
            </>
          ) : (
            <p className="note__empty">{lead.status === 'new' ? 'Hali bog‘lanilmagan.' : 'Izoh yo‘q.'}</p>
          )}
        </div>
        <div className="lead__actions">
          <button className="btn btn--ghost" onClick={onHistory}><Clock size={15} /> Tarix ({lead.history.length})</button>
          <button className="btn btn--primary" onClick={onStatus}><Pencil size={15} /> Statusni o‘zgartirish</button>
          <button className="btn btn--danger-ghost" onClick={onDelete} aria-label="O‘chirish"><Trash2 size={16} /></button>
        </div>
      </div>
    </article>
  )
}
