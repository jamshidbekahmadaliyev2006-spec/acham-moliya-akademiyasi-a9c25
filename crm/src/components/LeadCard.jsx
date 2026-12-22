import { useState } from 'react'
import { BellRing, ChevronRight, Clock, Copy, Headphones, MessageSquareText, Pencil, Phone, Trash2 } from 'lucide-react'
import { STATUS_LABEL, TARIFF_LABEL, SIZE_LABEL, WHO_LABEL } from '../../shared/constants.js'
import { formatDateTime, formatMoney, formatPhoneView } from '../lib/format.js'
import { commentsOf, contactInfo, formatDuration, formatWhen, reactionTone, reminderState, reminderText } from '../lib/contacts.js'
import { useToast } from './Toast.jsx'
import CallsModal from './CallsModal.jsx'

export default function LeadCard({ lead, now, onStatus, onHistory, onComments, onDelete }) {
  const toast = useToast()
  const [showCalls, setShowCalls] = useState(false)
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
          {lead.creative && <span className="tag">Kreativ: {lead.creative}</span>}
          {lead.companySize && <span className="tag">{SIZE_LABEL[lead.companySize] || lead.companySize}</span>}
          {lead.who && <span className="tag">{WHO_LABEL[lead.who] || lead.who}</span>}
          {lead.amount > 0 && ['payment', 'sold'].includes(lead.status) && <span className="tag tag--money">{formatMoney(lead.amount)} so‘m</span>}
          {lead.status === 'rejected' && lead.rejectReason && <span className="tag tag--bad">Sabab: {lead.rejectReason}</span>}
          {lead.owner && <span className="tag">Operator: {lead.owner}</span>}
          {info.count > 0 && <span className="tag">{info.count} urinish</span>}
          {lead.calls?.length > 0 && <button type="button" className="tag tag--call" onClick={() => setShowCalls(true)}><Headphones size={13} /> {lead.calls.length} ta yozuv</button>}
        </div>
        <dl className="times">
          <div><dt>Kelgan</dt><dd>{formatDateTime(lead.createdAt)}</dd></div>
          <div>
            <dt>Gaplashilgan</dt>
            {info.talkedAt ? (
              <dd>{formatDateTime(info.talkedAt)} <span className={`react react--${reactionTone(info.reactionMs)}`}>{formatDuration(info.reactionMs)} ichida</span></dd>
            ) : (
              <dd className="times__wait">
                Hali aloqa qilinmagan · {formatDuration(info.waitingMs)} kutmoqda
                {info.noAnswer > 0 && <span className="muted"> · {info.noAnswer} marta qayta aloqa</span>}
              </dd>
            )}
          </div>
        </dl>
        {rem && (
          <button type="button" className={`remind remind--${rem.kind}`} onClick={onStatus} title="Natijani yozish">
            <BellRing size={15} />
            <span><b>{formatWhen(lead.nextContactAt)}</b> · {reminderText(lead, now)}</span>
          </button>
        )}
      </div>
      <div className="lead__side">
        {comments.length ? (
          <button type="button" className="note note--btn" onClick={onComments}>
            <span className="note__head">
              <span className="note__label"><MessageSquareText size={14} /> Izohlar ({comments.length})</span>
              <span className="note__go">Hammasi <ChevronRight size={14} /></span>
            </span>
            <span className="note__text">{comments[0].comment}</span>
            <span className="note__time">{formatDateTime(comments[0].at)}</span>
          </button>
        ) : (
          <div className="note">
            <span className="note__label"><MessageSquareText size={14} /> Izoh yo‘q</span>
          </div>
        )}
        <div className="lead__actions">
          <button className="btn btn--primary" onClick={onStatus}><Pencil size={15} /> Natija / status</button>
          <button className="icon-btn icon-btn--box" onClick={onHistory} aria-label="Tarix" title="Tarix"><Clock size={18} /></button>
          <button className="icon-btn icon-btn--box icon-btn--danger" onClick={onDelete} aria-label="O‘chirish" title="O‘chirish"><Trash2 size={18} /></button>
        </div>
      </div>
      {showCalls && <CallsModal lead={lead} onClose={() => setShowCalls(false)} />}
    </article>
  )
}
