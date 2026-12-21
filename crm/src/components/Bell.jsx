import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell as BellIcon, BellRing, Check, Phone, PencilLine, UserPlus } from 'lucide-react'
import { askNotifyPermission, canNotify, notifyPermission } from '../lib/alerts.js'
import { formatDuration, formatWhen, reminderState, reminderText } from '../lib/contacts.js'
import { formatPhoneView } from '../lib/format.js'

const NEW_SHOWN = 6

/**
 * Qo'ng'iroqcha. Ikki manba:
 *  - Eslatmalar: keyingi aloqa vaqti (nextContactAt) — vaqtidan 10 daqiqa oldin "soon", o'tib ketsa "overdue";
 *  - Yangi arizalar: statusi "Yangi" bo'lgan (hali tegilmagan) lidlar — status o'zgarishi bilan ro'yxatdan o'z-o'zidan chiqadi.
 * Hech narsa alohida saqlanmaydi: bildirishnoma lid ma'lumotidan hisoblanadi, shuning uchun hech qachon eskirmaydi.
 */
export default function Bell({ leads, now, onResult, onDone, onOpenLeads }) {
  const [open, setOpen] = useState(false)
  const [perm, setPerm] = useState(notifyPermission())
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  const { reminders, urgent, fresh } = useMemo(() => {
    const list = (leads || []).filter((l) => l.nextContactAt).map((l) => ({ lead: l, st: reminderState(l, now) }))
    const horizon = now + 24 * 3600_000
    const reminders = list.filter((r) => +new Date(r.lead.nextContactAt) <= horizon).sort((a, b) => +new Date(a.lead.nextContactAt) - +new Date(b.lead.nextContactAt))
    const urgent = reminders.filter((r) => r.st.kind === 'soon' || r.st.kind === 'overdue').length
    const fresh = (leads || []).filter((l) => l.status === 'new')
    return { reminders, urgent, fresh }
  }, [leads, now])

  const badge = urgent + fresh.length

  return (
    <div className="bell" ref={ref}>
      <button className={`icon-btn icon-btn--light bell__btn ${urgent ? 'is-ring' : ''}`} onClick={() => setOpen((v) => !v)} aria-label={`Bildirishnomalar${badge ? `: ${badge} ta` : ''}`} aria-expanded={open}>
        {urgent ? <BellRing size={20} /> : <BellIcon size={20} />}
        {badge > 0 && <span className={`bell__badge ${urgent ? 'bell__badge--urgent' : ''}`}>{badge > 99 ? '99+' : badge}</span>}
      </button>

      {open && (
        <div className="bell__panel" role="dialog" aria-label="Bildirishnomalar">
          <section>
            <h4>Eslatmalar {reminders.length > 0 && <span>{reminders.length}</span>}</h4>
            {reminders.length === 0 && <p className="bell__empty">Yaqin 24 soatda rejalashtirilgan aloqa yo‘q.</p>}
            {reminders.map(({ lead, st }) => (
              <div key={lead.id} className={`bitem bitem--${st.kind}`}>
                <div className="bitem__title">
                  <b>{lead.name}</b>
                  <span className="bitem__when">{reminderText(lead, now)}</span>
                </div>
                <p className="bitem__msg">
                  Siz shu raqamga <b>{formatWhen(lead.nextContactAt)}</b> da bog‘lanishingiz kerak: <a href={`tel:${lead.phone}`}>{formatPhoneView(lead.phone)}</a>
                </p>
                {lead.nextContactNote && <p className="bitem__note">“{lead.nextContactNote}”</p>}
                <div className="bitem__actions">
                  <a className="btn btn--call" href={`tel:${lead.phone}`}><Phone size={14} /> Qo‘ng‘iroq</a>
                  <button className="btn btn--ghost" onClick={() => { setOpen(false); onResult(lead) }}><PencilLine size={14} /> Natija</button>
                  <button className="btn btn--ghost" onClick={() => onDone(lead)} title="Eslatmani yopish"><Check size={14} /> Bajarildi</button>
                </div>
              </div>
            ))}
          </section>

          <section>
            <h4>Yangi arizalar {fresh.length > 0 && <span>{fresh.length}</span>}</h4>
            {fresh.length === 0 && <p className="bell__empty">Tegilmagan ariza yo‘q — hammasi ko‘rib chiqilgan.</p>}
            {fresh.slice(0, NEW_SHOWN).map((l) => (
              <div key={l.id} className="bitem bitem--new">
                <div className="bitem__title">
                  <b><UserPlus size={13} className="ic" /> {l.name}</b>
                  <span className="bitem__when">{formatDuration(now - +new Date(l.createdAt))} oldin</span>
                </div>
                <p className="bitem__msg"><a href={`tel:${l.phone}`}>{formatPhoneView(l.phone)}</a></p>
                <div className="bitem__actions">
                  <a className="btn btn--call" href={`tel:${l.phone}`}><Phone size={14} /> Qo‘ng‘iroq</a>
                  <button className="btn btn--ghost" onClick={() => { setOpen(false); onResult(l) }}><PencilLine size={14} /> Natija</button>
                </div>
              </div>
            ))}
            {fresh.length > NEW_SHOWN && <button className="link bell__more" onClick={() => { setOpen(false); onOpenLeads() }}>Yana {fresh.length - NEW_SHOWN} ta — Leadlarga o‘tish</button>}
          </section>

          {canNotify() && perm !== 'granted' && perm !== 'unsupported' && (
            <button className="bell__perm" disabled={perm === 'denied'} onClick={async () => setPerm(await askNotifyPermission())}>
              {perm === 'denied' ? 'Brauzer bildirishnomalari bloklangan (brauzer sozlamasidan yoqing)' : 'Brauzer bildirishnomalarini yoqish — boshqa oynada ham eslatadi'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
