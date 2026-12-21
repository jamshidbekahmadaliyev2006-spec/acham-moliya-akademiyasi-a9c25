import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BellRing, Check, Clock, PencilLine, Phone, PhoneMissed, RefreshCw } from 'lucide-react'
import { contactInfo, formatDuration, formatWhen, reactionTone, reminderState, reminderText } from '../lib/contacts.js'
import { formatPhoneView, formatShort } from '../lib/format.js'
import Kpi from '../components/Kpi.jsx'
import StatusModal from '../components/StatusModal.jsx'
import HistoryModal from '../components/HistoryModal.jsx'
import { useToast } from '../components/Toast.jsx'

const FILTERS = [
  { key: 'all', label: 'Hammasi', test: () => true },
  { key: 'waiting', label: 'Gaplashilmagan', test: (r) => !r.info.talkedAt },
  { key: 'talked', label: 'Gaplashilgan', test: (r) => r.info.talkedAt },
  { key: 'planned', label: 'Rejalashtirilgan', test: (r) => r.rem },
]

function Point({ label, at, tone }) {
  const t = formatShort(at)
  return (
    <div className={`pt pt--${tone}`}>
      <small>{label}</small>
      <b>{t.time}</b>
      <span>{t.date}</span>
    </div>
  )
}

/** Bitta lid: Kelgan → Gaplashilgan. Birinchi qarashda: yashil = gaplashilgan, sariq = javob bermadi, ko'k = hali tegilmagan. */
function Row({ lead, info, rem, now, onResult, onHistory }) {
  const state = info.talkedAt ? 'talked' : info.noAnswer ? 'tried' : 'fresh'
  return (
    <div className={`crow crow--${state}`}>
      <div className="crow__lead">
        <b>{lead.name}</b>
        <a href={`tel:${lead.phone}`}>{formatPhoneView(lead.phone)}</a>
      </div>

      <div className="flow">
        <Point label="Kelgan" at={lead.createdAt} tone="start" />
        <div className="flow__line">
          {info.talkedAt ? (
            <span className={`react react--${reactionTone(info.reactionMs)}`}>{formatDuration(info.reactionMs)}</span>
          ) : (
            <span className="flow__wait">{formatDuration(info.waitingMs)}</span>
          )}
        </div>
        {info.talkedAt ? (
          <Point label="Gaplashildi" at={info.talkedAt} tone="ok" />
        ) : (
          <div className={`pt pt--${state === 'tried' ? 'tried' : 'wait'}`}>
            <small>Gaplashilmagan</small>
            <b>{state === 'tried' ? <><PhoneMissed size={15} /> {info.noAnswer} marta</> : 'Kutmoqda'}</b>
            <span>{state === 'tried' ? 'javob bermadi' : 'hali tegilmagan'}</span>
          </div>
        )}
      </div>

      <div className="crow__next">
        {rem ? (
          <span className={`remind remind--${rem.kind} remind--sm`}><BellRing size={13} /> {formatWhen(lead.nextContactAt)} · {reminderText(lead, now)}</span>
        ) : (
          <span className="muted">Keyingi aloqa qo‘yilmagan</span>
        )}
      </div>

      <div className="crow__act">
        <a className="call-btn" href={`tel:${lead.phone}`} aria-label="Qo‘ng‘iroq qilish"><Phone size={15} /></a>
        <button className="btn btn--ghost" onClick={onResult}><PencilLine size={14} /> Natija</button>
        <button className="icon-btn" onClick={onHistory} aria-label="Tarix" title="Tarix"><Clock size={16} /></button>
      </div>
    </div>
  )
}

/** Aloqa jurnali: kelgan vaqt → gaplashilgan vaqt, javob tezligi, keyingi aloqa. */
export default function Contacts() {
  const toast = useToast()
  const { leads, setLeads, error, loading, refresh, now } = useOutletContext()
  const [filter, setFilter] = useState('all')
  const [dialog, setDialog] = useState(null)

  const rows = useMemo(() => (leads || []).map((lead) => ({ lead, info: contactInfo(lead, now), rem: reminderState(lead, now) })), [leads, now])

  const k = useMemo(() => {
    const talked = rows.filter((r) => r.info.talkedAt)
    const waiting = rows.filter((r) => !r.info.talkedAt)
    return {
      talked: talked.length,
      waiting: waiting.length,
      avg: talked.length ? talked.reduce((a, r) => a + r.info.reactionMs, 0) / talked.length : null,
      longest: waiting.length ? Math.max(...waiting.map((r) => r.info.waitingMs)) : null,
      overdue: rows.filter((r) => r.rem?.kind === 'overdue').length,
    }
  }, [rows])

  const active = FILTERS.find((f) => f.key === filter)
  const visible = useMemo(() => {
    const list = rows.filter(active.test)
    return filter === 'planned' ? list.sort((a, b) => +new Date(a.lead.nextContactAt) - +new Date(b.lead.nextContactAt)) : list
  }, [rows, active, filter])
  const replace = (lead) => setLeads((all) => all.map((l) => (l.id === lead.id ? lead : l)))

  return (
    <>
      <div className="page__head">
        <h1>Aloqa jurnali</h1>
        <div className="page__tools">
          <button className="btn btn--ghost" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Yangilash</button>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {leads === null && !error && <div className="empty">Yuklanmoqda…</div>}

      {leads && (
        <>
          <div className="kpis kpis--3">
            <Kpi label="Gaplashilgan" value={k.talked} tone="good" hint={k.avg === null ? 'hali hech kim bilan' : `o‘rtacha javob tezligi: ${formatDuration(k.avg)}`} />
            <Kpi label="Gaplashilmagan" value={k.waiting} tone={k.waiting ? 'warn' : 'good'} hint={k.longest === null ? 'hammasi bilan gaplashilgan' : `eng uzoq kutgan: ${formatDuration(k.longest)}`} />
            <Kpi label="Kechikkan eslatma" value={k.overdue} tone={k.overdue ? 'bad' : 'good'} hint={k.overdue ? 'aloqa vaqti o‘tib ketgan' : 'kechikish yo‘q'} />
          </div>

          <div className="seg seg--wide" role="tablist" aria-label="Filtr">
            {FILTERS.map((f) => (
              <button key={f.key} role="tab" aria-selected={filter === f.key} className={filter === f.key ? 'is-active' : ''} onClick={() => setFilter(f.key)}>
                {f.label} <b>{rows.filter(f.test).length}</b>
              </button>
            ))}
          </div>

          <p className="legend">
            <span><i className="dot dot--talked" /> gaplashilgan</span>
            <span><i className="dot dot--tried" /> javob bermadi</span>
            <span><i className="dot dot--fresh" /> hali tegilmagan</span>
          </p>

          {!visible.length ? (
            <div className="empty">Bu bo‘limda hozircha hech narsa yo‘q.</div>
          ) : (
            <div className="ct">
              {visible.map((r) => (
                <Row key={r.lead.id} {...r} now={now} onResult={() => setDialog({ type: 'status', lead: r.lead })} onHistory={() => setDialog({ type: 'history', lead: r.lead })} />
              ))}
            </div>
          )}
        </>
      )}

      {dialog?.type === 'status' && <StatusModal lead={dialog.lead} onClose={() => setDialog(null)} onSaved={(l) => { replace(l); toast('Saqlandi') }} onError={(m) => toast(m, 'err')} />}
      {dialog?.type === 'history' && <HistoryModal lead={dialog.lead} onClose={() => setDialog(null)} />}
    </>
  )
}
