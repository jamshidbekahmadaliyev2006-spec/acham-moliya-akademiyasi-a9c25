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

export function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    ;[880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.22
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
      o.start(t); o.stop(t + 0.22)
    })
    setTimeout(() => ctx.close(), 800)
  } catch { /* brauzer ruxsat bermadi */ }
}
