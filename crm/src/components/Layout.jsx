import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, List, LogOut, PhoneCall } from 'lucide-react'
import { useLeads, useNow, useSettings } from '../hooks.js'
import { api } from '../lib/api.js'
import { beep, markFired, systemNotify, wasFired } from '../lib/alerts.js'
import { formatWhen, reminderState } from '../lib/contacts.js'
import { formatPhoneView } from '../lib/format.js'
import { useToast } from './Toast.jsx'
import Bell from './Bell.jsx'
import StatusModal from './StatusModal.jsx'

export default function Layout({ user, onLogout }) {
  const toast = useToast()
  const navigate = useNavigate()
  const store = useLeads({
    onNew: (fresh) => {
      toast(fresh.length === 1 ? `Yangi ariza: ${fresh[0].name}` : `${fresh.length} ta yangi ariza keldi`)
      beep()
      fresh.forEach((l) => systemNotify('Yangi ariza', `${l.name} · ${formatPhoneView(l.phone)}`, `new-${l.id}`))
    },
  })
  const now = useNow(15_000)
  const cfg = useSettings()
  const { leads, setLeads } = store
  const [dialog, setDialog] = useState(null)

  // Eslatma: aloqa vaqtidan 10 daqiqa oldin (yoki kechikkan bo'lsa darhol) — bir marta signal beradi
  useEffect(() => {
    for (const l of leads || []) {
      const st = reminderState(l, now)
      if (!st || (st.kind !== 'soon' && st.kind !== 'overdue')) continue
      const key = `${l.id}|${l.nextContactAt}`
      if (wasFired(key)) continue
      markFired(key)
      const msg = `${l.name} · ${formatPhoneView(l.phone)}`
      toast(`⏰ ${formatWhen(l.nextContactAt)} — qo‘ng‘iroq qiling: ${msg}`, 'warn', 15000)
      beep()
      systemNotify(`${formatWhen(l.nextContactAt)} — qo‘ng‘iroq qiling`, msg, key)
    }
  }, [leads, now, toast])

  const replace = (lead) => setLeads((all) => all.map((l) => (l.id === lead.id ? lead : l)))
  async function done(lead) {
    try {
      replace((await api.updateLead(lead.id, { nextContactAt: null })).lead)
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  return (
    <>
      <header className="nav">
        <div className="nav__in">
          <div className="brand">
            <img src="/aqcham-logo.webp" alt="Aqcham" height="28" />
            <span>CRM</span>
          </div>
          <nav className="tabs">
            <NavLink to="/" end className="tab"><List size={16} /> <span className="tab__t">Leadlar</span></NavLink>
            <NavLink to="/aloqa" className="tab"><PhoneCall size={16} /> <span className="tab__t">Aloqa</span></NavLink>
            <NavLink to="/statistika" className="tab"><BarChart3 size={16} /> <span className="tab__t">Statistika</span></NavLink>
          </nav>
          <div className="nav__user">
            <Bell leads={leads} now={now} onResult={(lead) => setDialog(lead)} onDone={done} onOpenLeads={() => navigate('/')} />
            <span className="nav__name">{user}</span>
            <button className="icon-btn icon-btn--light" onClick={onLogout} aria-label="Chiqish" title="Chiqish"><LogOut size={18} /></button>
          </div>
        </div>
      </header>
      <main className="page"><Outlet context={{ ...store, ...cfg, now }} /></main>
      {dialog && <StatusModal lead={dialog} onClose={() => setDialog(null)} onSaved={(l) => { replace(l); toast('Saqlandi') }} onError={(m) => toast(m, 'err')} />}
    </>
  )
}
