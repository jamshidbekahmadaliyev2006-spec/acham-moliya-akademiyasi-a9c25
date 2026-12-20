import { STATUS_LABEL } from '../../shared/constants.js'
import { formatDateTime } from '../lib/format.js'
import Modal from './Modal.jsx'

export default function HistoryModal({ lead, onClose }) {
  const items = [...lead.history].reverse()
  return (
    <Modal title={`Tarix: ${lead.name}`} onClose={onClose}>
      <ul className="timeline">
        {items.map((h, i) => (
          <li key={i}>
            <div className="timeline__time">{formatDateTime(h.at)} · {h.by}</div>
            <div>
              {h.from === null ? 'Ariza keldi' : h.from === h.to ? (h.comment ? 'Izoh' : STATUS_LABEL[h.to]) : `${STATUS_LABEL[h.from]} → ${STATUS_LABEL[h.to]}`}
            </div>
            {h.comment && <p className="timeline__comment">{h.comment}</p>}
          </li>
        ))}
      </ul>
    </Modal>
  )
}
