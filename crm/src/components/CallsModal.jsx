import { formatDateTime } from '../lib/format.js'
import { formatDuration } from '../lib/contacts.js'
import Modal from './Modal.jsx'

/** Lid bilan bo‘lgan qo‘ng‘iroqlar: sana, davomiylik va yozuvni eshitish. */
export default function CallsModal({ lead, onClose }) {
  const calls = lead.calls || []
  return (
    <Modal title={`Qo‘ng‘iroq yozuvlari: ${lead.name}`} onClose={onClose}>
      {calls.length === 0 && <p className="muted">Hali yozuv yo‘q.</p>}
      <div className="calls">
        {calls.map((c) => (
          <div className="call" key={c.id}>
            <div className="call__head">
              <b>{formatDateTime(c.at)}</b>
              <span className="muted">
                {c.durationSec ? formatDuration(c.durationSec * 1000) : 'davomiylik noma’lum'}
                {c.by ? ` · ${c.by}` : ''}
              </span>
            </div>
            {c.hasAudio ? (
              <audio controls preload="none" src={`/api/calls/${lead.id}/${c.id}`} />
            ) : (
              <p className="muted">Audio yuklanmagan (fayl juda katta yoki topilmadi).</p>
            )}
          </div>
        ))}
      </div>
    </Modal>
  )
}
