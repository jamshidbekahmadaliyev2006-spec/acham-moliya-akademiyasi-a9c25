import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock3, FileSpreadsheet, Plus, Search } from 'lucide-react'
import { STATUSES } from '../../shared/constants.js'
import { useOutletContext } from 'react-router-dom'
import { api } from '../lib/api.js'
import { downloadExcel } from '../lib/excel.js'
import LeadCard from '../components/LeadCard.jsx'
import StatusModal from '../components/StatusModal.jsx'
import HistoryModal from '../components/HistoryModal.jsx'
import CommentsModal from '../components/CommentsModal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import AddLeadModal from '../components/AddLeadModal.jsx'
import Seats from '../components/Seats.jsx'
import { formatDuration } from '../lib/contacts.js'
import { useToast } from '../components/Toast.jsx'

export default function Leads() {
  const toast = useToast()
  const { leads, setLeads, error, refresh, now, settings } = useOutletContext()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [dialog, setDialog] = useState(null) // { type: 'status'|'history'|'delete', lead }
  const [busy, setBusy] = useState(false)

  const counts = useMemo(() => {
    const c = { all: leads?.length || 0 }
    for (const l of leads || []) c[l.status] = (c[l.status] || 0) + 1
    return c
  }, [leads])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const digits = q.replace(/\D/g, '')
    return (leads || []).filter(
      (l) =>
        (filter === 'all' || l.status === filter) &&
        (!q || l.name.toLowerCase().includes(q) || (digits && l.phone.replace(/\D/g, '').includes(digits))),
    )
  }, [leads, filter, query])

  // Hali tegilmagan (Yangi) arizalar: eng eskisi 30 daqiqadan oshgan bo'lsa ogohlantiramiz
  const waiting = useMemo(() => {
    const fresh = (leads || []).filter((l) => l.status === 'new')
    if (!fresh.length) return null
    const oldest = Math.min(...fresh.map((l) => +new Date(l.createdAt)))
    return { n: fresh.length, ms: now - oldest }
  }, [leads, now])

  const replaceLead = (lead) => setLeads((all) => all.map((l) => (l.id === lead.id ? lead : l)))
  const close = () => setDialog(null)
  // Filtr tanlanganda tugma qatorning o'rtasiga suriladi (telefonda surib ko'riladigan qator uchun)
  const pick = (key) => setFilter(key)
  useEffect(() => {
    document.querySelector('.chip.is-active')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [filter])

  // Telefonda ekranni o'ngga/chapga surib bo'limlar orasida o'tish
  const touch = useRef(null)
  const keys = ['all', ...STATUSES.map((s) => s.key)]
  const onTouchStart = (e) => {
    if (e.touches.length !== 1 || e.target.closest('.chips-wrap, input, textarea, .modal')) { touch.current = null; return }
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const onTouchEnd = (e) => {
    const t = touch.current; touch.current = null
    if (!t) return
    const dx = e.changedTouches[0].clientX - t.x
    const dy = e.changedTouches[0].clientY - t.y
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return
    const i = keys.indexOf(filter)
    const next = keys[dx < 0 ? i + 1 : i - 1] // chapga surilsa — keyingi bo'lim
    if (next) setFilter(next)
  }

  async function remove() {
    setBusy(true)
    try {
      await api.deleteLead(dialog.lead.id)
      setLeads((all) => all.filter((l) => l.id !== dialog.lead.id))
      toast('Lid o‘chirildi')
      close()
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page__head">
        <h1>Leadlar <span className="muted">({counts.all})</span></h1>
        <div className="page__tools">
          <button className="btn btn--primary" onClick={() => setAdding(true)}><Plus size={15} /> Lid qo‘shish</button>
          <button className="btn btn--ghost" onClick={() => downloadExcel(visible).catch(() => toast('Excel yaratib bo‘lmadi', 'err'))} disabled={!visible.length}><FileSpreadsheet size={15} /> Excel</button>
        </div>
      </div>

      {adding && <AddLeadModal onClose={() => setAdding(false)} onDone={refresh} />}
      <Seats leads={leads} settings={settings} />
      {waiting && waiting.ms > 30 * 60_000 && (
        <div className="wait" role="status">
          <span className="wait__ic"><Clock3 size={20} /></span>
          <div className="wait__txt">
            <b>{waiting.n} ta lid javob kutmoqda</b>
            <span>Eng eskisi {formatDuration(waiting.ms)} oldin kelgan. Tez qo‘ng‘iroq sotuvga eng kuchli ta’sir qiladi.</span>
          </div>
          <button className="wait__go" onClick={() => setFilter('new')}>Ko‘rish</button>
        </div>
      )}

      <div className="search" style={{ marginTop: 12 }}>
        <Search size={18} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ism yoki telefon bo‘yicha qidirish" />
      </div>

      <div className="chips-wrap">
        <div className="chips" role="tablist" aria-label="Status bo‘yicha filtr">
          <button role="tab" aria-selected={filter === 'all'} className={`chip ${filter === 'all' ? 'is-active' : ''}`} onClick={() => pick('all')}>
            Hammasi <b>{counts.all}</b>
          </button>
          {STATUSES.map((s) => (
            <button key={s.key} role="tab" aria-selected={filter === s.key} className={`chip chip--${s.key} ${filter === s.key ? 'is-active' : ''}`} onClick={() => pick(s.key)}>
              <i className="chip__dot" />
              {s.label} <b>{counts[s.key] || 0}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="swipe" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {error && <div className="alert">{error} <button className="link" onClick={refresh}>Qayta urinish</button></div>}
      {leads === null && !error && <div className="empty">Yuklanmoqda…</div>}
      {leads && !visible.length && <div className="empty">{leads.length ? 'Hech narsa topilmadi' : 'Hozircha arizalar yo‘q'}</div>}

      <div className="list">
        {visible.map((l) => (
          <LeadCard
            key={l.id}
            lead={l}
            now={now}
            onStatus={() => setDialog({ type: 'status', lead: l })}
            onHistory={() => setDialog({ type: 'history', lead: l })}
            onComments={() => setDialog({ type: 'comments', lead: l })}
            onDelete={() => setDialog({ type: 'delete', lead: l })}
          />
        ))}
      </div>
      </div>

      {dialog?.type === 'status' && (
        <StatusModal lead={dialog.lead} onClose={close} onSaved={(l) => { replaceLead(l); toast('Saqlandi') }} onError={(m) => toast(m, 'err')} />
      )}
      {dialog?.type === 'history' && <HistoryModal lead={dialog.lead} onClose={close} />}
      {dialog?.type === 'comments' && <CommentsModal lead={leads.find((x) => x.id === dialog.lead.id) || dialog.lead} onClose={close} onAdd={() => setDialog({ type: 'status', lead: dialog.lead })} />}
      {dialog?.type === 'delete' && (
        <ConfirmModal
          title="Lidni o‘chirish"
          text={`“${dialog.lead.name}” (${dialog.lead.phone}) butunlay o‘chiriladi. Buni qaytarib bo‘lmaydi.`}
          onConfirm={remove}
          onClose={close}
          busy={busy}
        />
      )}
    </>
  )
}
