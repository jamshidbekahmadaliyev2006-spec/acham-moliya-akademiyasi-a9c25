import { useEffect, useRef, useState } from 'react'
import { CONTACT } from './data'

/* ---------- Analytics (ixtiyoriy: .env orqali) ---------- */
const GA = import.meta.env.VITE_GA4_ID || ''
const DEFAULT_ENDPOINT = 'https://aqcham-crmm.netlify.app/api/leads'
const PX = import.meta.env.VITE_META_PIXEL_ID || ''
window.dataLayer = window.dataLayer || []

export function initAnalytics() {
  if (/^G-[A-Z0-9]+$/i.test(GA)) {
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('js', new Date()); window.gtag('config', GA)
    const s = document.createElement('script'); s.async = true
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA)
    document.head.appendChild(s)
  }
  if (/^\d{5,20}$/.test(PX) && !window.fbq) {
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = true; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
    window.fbq('init', PX); window.fbq('track', 'PageView')
  }
}

export function track(event, params = {}) {
  window.dataLayer.push({ event, ...params })
  if (window.gtag) window.gtag('event', event, params)
  if (window.fbq) window.fbq('trackCustom', event, params)
}

/* ---------- Telefon maskasi: +998 XX XXX XX XX ---------- */
export function formatPhone(raw) {
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('998')) d = d.slice(3)
  d = d.slice(0, 9)
  if (!d) return ''
  let out = '+998 (' + d.slice(0, 2)
  if (d.length >= 2) out += ')'
  if (d.length > 2) out += ' ' + d.slice(2, 5)
  if (d.length > 5) out += '-' + d.slice(5, 7)
  if (d.length > 7) out += '-' + d.slice(7, 9)
  return out
}
export const phoneDigits = (v) => v.replace(/\D/g, '')
export const phoneValid = (v) => phoneDigits(v).length === 12

/* ---------- Ariza yuborish ----------
   1) VITE_LEAD_ENDPOINT berilsa — shunga JSON POST (Apps Script, bot, webhook)
   2) bo'lmasa — Netlify Forms (netlify.com > Forms bo'limida ko'rinadi) */
/** Reklama manbasi: ?utm_source=...&utm_campaign=... va Facebook e'lon ID'si (sessiya davomida saqlanadi) */
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']
// Facebook e'lon ID'si turli nomlarda kelishi mumkin — hammasini qabul qilamiz (birinchisi ustun)
const AD_ID_KEYS = ['ad_id', 'adid', 'fb_ad_id', 'ads_id', 'ad.id', 'utm_id', 'utm_term']
const longId = (v) => /^\d{10,25}$/.test(String(v || '').trim())

/** E'lon (kreativ) ID'si: nomi ma'lum parametrlardan, topilmasa — uzun raqamli ad* parametrdan. */
function findAdId(q) {
  for (const k of AD_ID_KEYS) {
    const v = (q.get(k) || '').trim()
    if (v && (k !== 'utm_id' && k !== 'utm_term' ? true : longId(v))) return v
  }
  for (const [k, v] of q.entries()) if (/ad/i.test(k) && !/adset|campaign/i.test(k) && longId(v)) return v.trim()
  return ''
}

function readUtm() {
  try {
    const q = new URLSearchParams(location.search)
    const adId = findAdId(q)
    if (UTM_KEYS.some((k) => q.get(k)) || adId) {
      sessionStorage.setItem('utm', JSON.stringify({ ...Object.fromEntries(UTM_KEYS.map((k) => [k, q.get(k) || ''])), ad_id: adId }))
    }
    const saved = JSON.parse(sessionStorage.getItem('utm') || '{}')
    // CRM'dagi "Kreativ" — avvalo e'lon ID'si, bo'lmasa utm_content
    return { ...saved, creative: saved.ad_id || saved.utm_content || '' }
  } catch {
    return {}
  }
}

async function postNetlifyForm(payload) {
  const body = new URLSearchParams({ 'form-name': 'lead', ...payload }).toString()
  const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
  if (!r.ok) throw new Error('netlify ' + r.status)
}

/**
 * Ariza CRM'ga (VITE_LEAD_ENDPOINT) yuboriladi. CRM ishlamasa ariza yo'qolmasligi uchun
 * Netlify Forms'ga zaxira sifatida yoziladi. Qaytaradi: { duplicate } — shu raqam avval ariza qoldirganmi.
 */
export async function submitLead({ name, phone, source, company, company_size, who }) {
  const endpoint = import.meta.env.VITE_LEAD_ENDPOINT || DEFAULT_ENDPOINT
  const utm = readUtm()
  const payload = { name, phone, source, company, company_size, who, lang: 'uz', ...utm }
  if (!endpoint) {
    await postNetlifyForm({ name, phone, source, company, company_size, who, ...utm })
    return { duplicate: false }
  }
  try {
    const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
    if (!r.ok) throw new Error('endpoint ' + r.status)
    const data = await r.json().catch(() => ({}))
    return { duplicate: data.duplicate === true }
  } catch (err) {
    await postNetlifyForm({ name, phone, source: `${source || ''} (zaxira)`, company, company_size, who, ...utm })
    return { duplicate: false }
  }
}

export const telegramFallback = (name, phone) =>
  `${CONTACT.telegram}?text=${encodeURIComponent(`Assalomu alaykum! Moliya akademiyasiga ariza: ${name}, ${phone}`)}`

/* ---------- Hooklar ---------- */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)')
    if (!('IntersectionObserver' in window) || reduced()) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((en) => en.forEach((x) => {
      if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target) }
    }), { threshold: 0.06, rootMargin: '0px 0px -4% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

export function useScrollProgress() {
  const ref = useRef(null)
  useEffect(() => {
    const on = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      if (ref.current) ref.current.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + '%'
    }
    addEventListener('scroll', on, { passive: true }); on()
    return () => removeEventListener('scroll', on)
  }, [])
  return ref
}

export function useCountUp(target, delay = 380, dur = 900) {
  const [v, setV] = useState(reduced() ? target : 0)
  useEffect(() => {
    if (reduced()) return
    let raf, start = null
    const step = (ts) => {
      if (!start) start = ts
      const p = Math.min(1, (ts - start) / dur)
      setV(Math.round((1 - Math.pow(1 - p, 3)) * target))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    const t = setTimeout(() => { raf = requestAnimationFrame(step) }, delay)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [target, delay, dur])
  return v
}

/* Sticky CTA: hero formasi ko'rinmay qolganda chiqadi, oxirgi blokda yashiriladi */
export function useStickyBar() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => {
      const f = document.getElementById('ariza')
      const fin = document.querySelector('.final-box')
      const past = f ? f.getBoundingClientRect().bottom < 0 : false
      const atFinal = fin ? fin.getBoundingClientRect().top < innerHeight - 40 : false
      setShow(past && !atFinal)
    }
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on, { passive: true }); on()
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])
  return show
}
