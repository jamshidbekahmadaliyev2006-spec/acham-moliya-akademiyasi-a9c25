import { STATUS_LABEL } from '../../shared/constants.js'
import { commentsOf } from '../lib/contacts.js'
import { formatDateTime } from '../lib/format.js'
import Modal from './Modal.jsx'

/** Lidning barcha izohlari: eng yangisi tepada, har birida sana-vaqt va o'sha paytdagi status. */
export default function CommentsModal({ lead, onClose, onAdd }) {
  const list = commentsOf(lead)
  return (
    <Modal
      title={`Izohlar: ${lead.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Yopish</button>
          <button className="btn btn--primary" onClick={onAdd}>Izoh yozish</button>
        </>
      }
    >
      {list.length === 0 ? (
        <p className="note__empty">Izoh yo‘q</p>
      ) : (
        <ol className="clist">
          {list.map((h, i) => (
            <li key={h.at + i} className={`clist__item clist__item--${h.to}`}>
              <div className="clist__head">
                <span className={`badge badge--${h.to}`}>{STATUS_LABEL[h.to]}</span>
                <time>{formatDateTime(h.at)}</time>
              </div>
              <p>{h.comment}</p>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}
