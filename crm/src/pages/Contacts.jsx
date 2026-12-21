import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BellRing, Clock, PencilLine, Phone, RefreshCw } from 'lucide-react'
import { STATUS_LABEL } from '../../shared/constants.js'
import { contactInfo, formatDuration, formatWhen, reactionTone, reminderState, reminderText } from '../lib/contacts.js'
import { formatDateTime, formatPhoneView } from '../lib/format.js'
import Kpi from '../components/Kpi.jsx'
import StatusModal from '../components/StatusModal.jsx'
import HistoryModal from '../components/HistoryModal.jsx'
import { useToast } from '../components/Toast.jsx'

const FILTERS = [
  { key: 'all', label: 'Hammasi' },
  { key: 'waiting', label: 'Kutilmoqda' },
  { key: 'planned', label: 'Rejalashtirilgan' },
  { key: 'overdue', label: 'Kechikkan' },
]

/** Aloqa jurnali: lid kelgan vaqt, bog'langan vaqt, reaksiya tezligi, keyingi aloqa. */
export default function Contacts() {
  const toast = useToast()
  const { leads, setLeads, error, loading, refresh, now } = useOutletContext()
  const [filter, setFilter] = useState('all')
  const [dialog, setDialog] = useState(null)

  const rows = useMemo(
    () => (leads || []).map((lead) => ({ lead, info: contactInfo(lead, now), rem: reminderState(lead, now) })),
    [leads, now],
  )

  const k = useMemo(() => {
    const reacted = rows.filter((r) => r.info.first)
    const waiting = rows.filter((r) => !r.info.first)
    const avg = reacted.length ? reacted.reduce((a, r) => a + r.info.reactionMs, 0) / reacted.length : null
    const best = reacted.length ? Math.min(...reacted.map((r) => r.info.reactionMs)) : null
    const longest = waiting.length ? Math.max(...waiting.map((r) => r.info.waitingMs)) : null
    const today = new Date(now).toDateString()
    return {
      avg, best, longest,
      waiting: waiting.length,
      reacted: reacted.length,
      todayPlan: rows.filter((r) => r.rem && new Date(r.lead.nextContactAt).toDateString() === today).length,
      overdue: rows.filter((r) => r.rem?.kind === 'overdue').length,
    }
  }, [rows, now])

  const visible = useMemo(() => {
    const f = {
      all: () => true,
      waiting: (r) => !r.info.first,
      planned: (r) => r.rem,
      overdue: (r) => r.rem?.kind === 'overdue',
    }[filter]
    const list = rows.filter(f)
    return filter === 'planned' || filter === 'overdue'
      ? list.sort((a, b) => +new Date(a.lead.nextContactAt) - +new Date(b.lead.nextContactAt))
      : list
  }, [rows, filter])

  const count = (key) => rows.filter({ all: () => true, waiting: (r) => !r.info.first, planned: (r) => r.rem, overdue: (r) => r.rem?.kind === 'overdue' }[key]).length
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
          <div className="kpis kpis--4">
            <Kpi label="O‘rtacha reaksiya" value={k.avg === null ? '—' : formatDuration(k.avg)} hint={k.best === null ? 'hali bog‘lanilmagan' : `eng tezi: ${formatDuration(k.best)} · ${k.reacted} ta lid`} />
            <Kpi label="Bog‘lanilmagan" value={k.waiting} tone={k.waiting ? 'info' : 'good'} hint={k.longest === null ? 'hammasiga aloqa qilingan' : `eng uzoq kutgan: ${formatDuration(k.longest)}`} />
            <Kpi label="Bugungi rejalar" value={k.todayPlan} hint="bugunga qo‘yilgan aloqalar" />
            <Kpi label="Kechikkan" value={k.overdue} tone={k.overdue ? 'bad' : 'good'} hint={k.overdue ? 'vaqti o‘tib ketgan aloqalar' : 'kechikish yo‘q'} />
          </div>

          <div className="seg seg--wide" role="tablist" aria-label="Filtr">
            {FILTERS.map((f) => (
              <button key={f.key} role="tab" aria-selected={filter === f.key} className={filter === f.key ? 'is-active' : ''} onClick={() => setFilter(f.key)}>
                {f.label} <b>{count(f.key)}</b>
              </button>
            ))}
          </div>

          {!visible.length ? (
            <div className="empty">Bu bo‘limda hozircha hech narsa yo‘q.</div>
          ) : (
            <div className="ct" role="table" aria-label="Aloqa jurnali">
              <div className="crow crow--head" role="row">
                <span>Lid</span><span>Kelgan vaqt</span><span>Bog‘langan vaqt</span><span>Reaksiya</span><span>Aloqalar</span><span>Keyingi aloqa</span><span />
              </div>
              {visible.map(({ lead, info, rem }) => (
                <div className="crow" role="row" key={lead.id}>
                  <div className="crow__lead" role="cell">
                    <b>{lead.name}</b>
                    <a href={`tel:${lead.phone}`}>{formatPhoneView(lead.phone)}</a>
                    <span className={`badge badge--${lead.status}`}>{STATUS_LABEL[lead.status]}</span>
                  </div>
                  <div role="cell" data-label="Kelgan vaqt">{formatDateTime(lead.createdAt)}</div>
                  <div role="cell" data-label="Bog‘langan vaqt">
                    {info.first ? formatDateTime(info.first) : <span className="muted">Hali yo‘q</span>}
                  </div>
                  <div role="cell" data-label="Reaksiya">
                    {info.first ? (
                      <span className={`react react--${reactionTone(info.reactionMs)}`}>{formatDuration(info.reactionMs)}</span>
                    ) : (
                      <span className="react react--wait">{formatDuration(info.waitingMs)} kutmoqda</span>
                    )}
                  </div>
                  <div role="cell" data-label="Aloqalar">{info.count} ta{info.count > 1 && <small> · oxirgi {formatDateTime(info.last)}</small>}</div>
                  <div role="cell" data-label="Keyingi aloqa">
                    {rem ? (
                      <span className={`remind remind--${rem.kind} remind--sm`}><BellRing size={13} /> {formatWhen(lead.nextContactAt)} · {reminderText(lead, now)}</span>
                    ) : <span className="muted">—</span>}
                  </div>
                  <div className="crow__act" role="cell">
                    <a className="call-btn" href={`tel:${lead.phone}`} aria-label="Qo‘ng‘iroq qilish"><Phone size={15} /></a>
                    <button className="btn btn--ghost" onClick={() => setDialog({ type: 'status', lead })}><PencilLine size={14} /> Natija</button>
                    <button className="icon-btn" onClick={() => setDialog({ type: 'history', lead })} aria-label="Tarix" title="Tarix"><Clock size={16} /></button>
                  </div>
                </div>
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
