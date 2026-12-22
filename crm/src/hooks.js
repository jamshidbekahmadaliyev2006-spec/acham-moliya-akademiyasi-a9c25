import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './lib/api.js'

/**
 * Lidlarni yuklaydi va jim (spinner'siz) yangilab turadi:
 * - sahifa ochiq bo'lsa har `intervalMs` da (standart 5 soniya),
 * - tabga qaytganda darhol.
 * Yangi lid kelsa `onNew(yangiLidlar)` chaqiriladi.
 */
export function useLeads({ intervalMs = 5_000, onNew } = {}) {
  const [leads, setLeads] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const seen = useRef(null) // ko'rilgan lid id'lari
  const inFlight = useRef(false)
  const onNewRef = useRef(onNew)
  onNewRef.current = onNew

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (inFlight.current) return
    inFlight.current = true
    if (!silent) setLoading(true)
    try {
      const { leads: next } = await api.leads()
      if (seen.current) {
        const fresh = next.filter((l) => !seen.current.has(l.id))
        if (fresh.length) onNewRef.current?.(fresh)
      }
      seen.current = new Set(next.map((l) => l.id))
      setLeads(next)
      setError('')
    } catch (e) {
      if (!silent) setError(e.message)
    } finally {
      inFlight.current = false
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const tick = () => document.visibilityState === 'visible' && refresh({ silent: true })
    const timer = setInterval(tick, intervalMs)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
    }
  }, [refresh, intervalMs])

  return { leads, setLeads, error, loading, refresh }
}

/** Joriy vaqt (ms), har `everyMs` da yangilanadi — hisoblagichlar va eslatmalar uchun. */
export function useNow(everyMs = 15_000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(t)
  }, [everyMs])
  return now
}

/** Sozlamalar (joylar soni, reklama xarajati): lidlar bilan birga jim yangilanadi. */
export function useSettings(intervalMs = 15_000) {
  const [settings, setSettings] = useState(null)
  const load = useCallback(async () => {
    try {
      setSettings((await api.settings()).settings)
    } catch {
      /* keyingi urinishda qayta olinadi */
    }
  }, [])
  useEffect(() => {
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), intervalMs)
    return () => clearInterval(t)
  }, [load, intervalMs])
  return { settings, setSettings, reloadSettings: load }
}
