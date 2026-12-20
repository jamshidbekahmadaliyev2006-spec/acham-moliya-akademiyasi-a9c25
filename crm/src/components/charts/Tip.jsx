import { useCallback, useState } from 'react'

/** Yengil tooltip: sichqoncha/barmoq ostida kontent ko'rsatadi. bind(kontent) -> element xususiyatlari. */
export function useTip() {
  const [tip, setTip] = useState(null)
  const bind = useCallback(
    (content) => ({
      onPointerEnter: (e) => setTip({ x: e.clientX, y: e.clientY, content }),
      onPointerMove: (e) => setTip({ x: e.clientX, y: e.clientY, content }),
      onPointerLeave: () => setTip(null),
      onFocus: (e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setTip({ x: r.left + r.width / 2, y: r.top, content })
      },
      onBlur: () => setTip(null),
      tabIndex: 0,
    }),
    [],
  )
  const el = tip && (
    <div className="tip" style={{ left: Math.min(tip.x + 14, window.innerWidth - 190), top: tip.y - 14 }} role="tooltip">
      {tip.content}
    </div>
  )
  return [el, bind]
}
