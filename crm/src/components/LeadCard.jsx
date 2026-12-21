import { useState } from 'react'
import { BellRing, Clock, Copy, Pencil, Phone, Trash2 } from 'lucide-react'
import { STATUS_LABEL, TARIFF_LABEL } from '../../shared/constants.js'
import { formatDateTime, formatPhoneView } from '../lib/format.js'
import { commentsOf, contactInfo, formatDuration, formatWhen, reactionTone, reminderState, reminderText } from '../lib/contacts.js'
import { useToast } from './Toast.jsx'

const SHOWN = 2

export default function LeadCard({ lead, now, onStatus, onHistory, onDelete }) {
  const toast = useToast()
  const [all, setAll] = useState(false)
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
  const info = contactInfo(lead, now)
  const comments = commentsOf(lead)
  const shown = all ? comments : comments.slice(0, SHOWN)
  const rem = reminderState(lead, now)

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
        <dl className="times">
          <div><dt>Kelgan</dt><dd>{formatDateTime(lead.createdAt)}</dd></div>
          <div>
            <dt>Gaplashilgan</dt>
            {info.talkedAt ? (
              <dd>{formatDateTime(info.talkedAt)} <span className={`react react--${reactionTone(info.reactionMs)}`}>{formatDuration(info.reactionMs)} ichida</span></dd>
            ) : (
              <dd className="times__wait">
                Hali gaplashilmagan · {formatDuration(info.waitingMs)} kutmoqda
                {info.noAnswer > 0 && <span className="muted"> · {info.noAnswer} marta javob bermadi</span>}
              </dd>
            )}
          </div>
        </dl>
        {rem && (
          <button type="button" className={`remind remind--${rem.kind}`} onClick={onStatus} title="Natijani yozish">
            <BellRing size={15} />
            <span><b>{formatWhen(lead.nextContactAt)}</b> da bog‘lanish kerak · {reminderText(lead, now)}</span>
          </button>
        )}
      </div>
      <div className="lead__side">
        <div className="note">
          <div className="note__label">Izohlar {comments.length > 0 && `(${comments.length})`}</div>
          {comments.length ? (
            <ol className="notes">
              {shown.map((h, i) => (
                <li key={h.at + i}>
                  <p>{h.comment}</p>
                  <div className="note__time">
                    {formatDateTime(h.at)}
                    {h.from !== h.to && <> · {STATUS_LABEL[h.from]} → {STATUS_LABEL[h.to]}</>}
                    {h.from === h.to && <> · {STATUS_LABEL[h.to]}</>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="note__empty">{lead.status === 'new' ? 'Hali bog‘lanilmagan.' : 'Izoh yo‘q.'}</p>
          )}
          {comments.length > SHOWN && (
            <button type="button" className="link note__more" onClick={() => setAll((v) => !v)}>
              {all ? 'Yashirish' : `Hammasini ko‘rish (${comments.length})`}
            </button>
          )}
        </div>
        <div className="lead__actions">
          <button className="btn btn--ghost" onClick={onHistory}><Clock size={15} /> Tarix ({lead.history.length})</button>
          <button className="btn btn--primary" onClick={onStatus}><Pencil size={15} /> Natija / status</button>
          <button className="btn btn--danger-ghost" onClick={onDelete} aria-label="O‘chirish"><Trash2 size={16} /></button>
        </div>
      </div>
    </article>
  )
}
