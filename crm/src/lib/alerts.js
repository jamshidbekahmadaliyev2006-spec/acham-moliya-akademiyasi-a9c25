// Eslatma signallari: brauzer bildirishnomasi va qisqa tovush. Hammasi ixtiyoriy — bo'lmasa jim o'tadi.
const KEY = 'crm_fired_reminders'

export function wasFired(key) {
  try { return (JSON.parse(localStorage.getItem(KEY)) || []).includes(key) } catch { return false }
}
export function markFired(key) {
  try {
    const list = (JSON.parse(localStorage.getItem(KEY)) || []).filter((k) => k !== key)
    list.push(key)
    localStorage.setItem(KEY, JSON.stringify(list.slice(-200)))
  } catch { /* localStorage yo'q — muhim emas */ }
}

export const canNotify = () => typeof Notification !== 'undefined'
export const notifyPermission = () => (canNotify() ? Notification.permission : 'unsupported')
export const askNotifyPermission = () => (canNotify() ? Notification.requestPermission() : Promise.resolve('unsupported'))

export function systemNotify(title, body, tag) {
  try {
    if (canNotify() && Notification.permission === 'granted') new Notification(title, { body, tag, icon: '/favicon.png', requireInteraction: true })
  } catch { /* ba'zi brauzerlar (telefon) konstruktorni qo'llamaydi */ }
}

// Bitta umumiy AudioContext: brauzer ovozni faqat foydalanuvchi sahifaga bir marta bosgandan keyin ruxsat beradi.
let audioCtx = null
function getCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) audioCtx = new Ctx()
  return audioCtx
}
function unlockAudio() {
  try {
    const ctx = getCtx()
    if (ctx && ctx.state === 'suspended') ctx.resume()
  } catch { /* ovoz yo'q — muhim emas */ }
}
if (typeof window !== 'undefined') {
  ;['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, unlockAudio, { passive: true }))
}

/** Ovozli signal: uch notali qo'ng'iroq, ikki marta takrorlanadi (~2 soniya). Telefon bo'lsa tebranadi. */
export function beep() {
  try {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300])
  } catch { /* tebranish yo'q */ }
  try {
    const ctx = getCtx()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()
    const notes = [784, 988, 1175]
    for (let round = 0; round < 2; round++) {
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain()
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination)
        const t = ctx.currentTime + round * 1 + i * 0.24
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.6, t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
        o.start(t); o.stop(t + 0.36)
      })
    }
  } catch { /* brauzer ruxsat bermadi */ }
}
