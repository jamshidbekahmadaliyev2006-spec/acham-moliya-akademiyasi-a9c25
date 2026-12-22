import { useEffect, useRef, useState } from 'react'

const Chevron = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
)
const Tick = () => (
  <svg className="tick" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
)

/** Tanlov maydoni: kompyuterda tugma ostida, telefonda pastdan chiqadigan panel. */
export default function Picker({ id, label, title, options, value, onChange, error, errorText = 'Variantni tanlang' }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const btn = useRef(null)
  const current = options.find((o) => o[0] === value)

  const place = () => {
    if (!btn.current) return
    if (window.matchMedia('(max-width:40rem)').matches) return setPos(null)
    const r = btn.current.getBoundingClientRect()
    const h = 52 + options.length * 46
    const below = r.bottom + 7
    const above = r.top - h - 7
    let top = below + h <= innerHeight - 8 || above < 8 ? below : above
    top = Math.max(8, Math.min(top, innerHeight - h - 8))
    setPos({ left: r.left, top, width: r.width })
  }

  useEffect(() => {
    if (!open) return
    place()
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('keydown', onKey)
    addEventListener('resize', place)
    addEventListener('scroll', place, true)
    return () => { document.removeEventListener('keydown', onKey); removeEventListener('resize', place); removeEventListener('scroll', place, true) }
  }, [open])

  const pick = (v) => { setOpen(false); onChange(v); btn.current?.focus() }

  return (
    <div className={'field' + (error ? ' field--bad' : '')} id={'f-' + id}>
      <label htmlFor={id}>{label}</label>
      <button ref={btn} id={id} type="button" className="pick" data-set={!!current} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="t">{current ? current[1] : 'Tanlang'}</span>
        <Chevron />
      </button>
      <p className="err">{errorText}</p>
      {open && (
        <>
          <div className="bd on" onClick={() => setOpen(false)} />
          <div className="sheet" role="listbox" aria-label={title} style={pos ? { position: 'fixed', left: pos.left, top: pos.top, width: pos.width } : undefined}>
            <h3>{title}</h3>
            {options.map(([v, text]) => (
              <button key={v} type="button" role="option" aria-selected={v === value} onClick={() => pick(v)}>
                <span>{text}</span><Tick />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
