import { useCallback, useEffect, useState } from 'react'
import { api } from './lib/api.js'

/** Lidlarni yuklaydi va sahifa ochiq bo'lsa har 30 soniyada yangilaydi. */
export function useLeads(intervalMs = 30_000) {
  const [leads, setLeads] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setLeads((await api.leads()).leads)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const t = setInterval(() => document.visibilityState === 'visible' && refresh(), intervalMs)
    return () => clearInterval(t)
  }, [refresh, intervalMs])

  return { leads, setLeads, error, loading, refresh }
}
