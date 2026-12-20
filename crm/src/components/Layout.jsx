import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, List, LogOut } from 'lucide-react'

export default function Layout({ user, onLogout }) {
  return (
    <>
      <header className="nav">
        <div className="nav__in">
          <div className="brand">
            <img src="/aqcham-logo.webp" alt="Aqcham" height="28" />
            <span>CRM</span>
          </div>
          <nav className="tabs">
            <NavLink to="/" end className="tab"><List size={16} /> Leadlar</NavLink>
            <NavLink to="/statistika" className="tab"><BarChart3 size={16} /> Statistika</NavLink>
          </nav>
          <div className="nav__user">
            <span className="nav__name">{user}</span>
            <button className="icon-btn icon-btn--light" onClick={onLogout} aria-label="Chiqish" title="Chiqish"><LogOut size={18} /></button>
          </div>
        </div>
      </header>
      <main className="page"><Outlet /></main>
    </>
  )
}
