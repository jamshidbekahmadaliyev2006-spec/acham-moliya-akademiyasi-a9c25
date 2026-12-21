import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api, setUnauthorizedHandler } from './lib/api.js'
import { ToastProvider } from './components/Toast.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Leads from './pages/Leads.jsx'
import Contacts from './pages/Contacts.jsx'
import Stats from './pages/Stats.jsx'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = tekshirilmoqda, null = kirmagan

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api.me().then((r) => setUser(r.user)).catch(() => setUser(null))
  }, [])

  const logout = useCallback(async () => {
    await api.logout().catch(() => {})
    setUser(null)
  }, [])

  if (user === undefined) return <div className="splash">Yuklanmoqda…</div>

  return (
    <ToastProvider>
      {user === null ? (
        <Login onLogin={setUser} />
      ) : (
        <Routes>
          <Route element={<Layout user={user} onLogout={logout} />}>
            <Route index element={<Leads />} />
            <Route path="aloqa" element={<Contacts />} />
            <Route path="statistika" element={<Stats />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </ToastProvider>
  )
}
