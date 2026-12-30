import { useCallback, useEffect, useRef, useState } from 'react'

export default function Viewer({ src, command, onInfo }) {
  const box = useRef(null)
  const size = useRef(null)
  const drag = useRef(null)
  const [view, setView] = useState({ z: 1, x: 0, y: 0 })

  const place = useCallback((z) => {
    const { clientWidth: w, clientHeight: h } = box.current
    setView({ z, x: (w - size.current.w * z) / 2, y: (h - size.current.h * z) / 2 })
  }, [])
  const fit = useCallback(() => {
    if (size.current) place(Math.min(box.current.clientWidth / size.current.w,
      box.current.clientHeight / size.current.h))
  }, [place])
  const zoomAt = useCallback((f, px, py) => setView(v => {
    const z = Math.min(40, Math.max(0.02, v.z * f))
    return { z, x: px - (px - v.x) * z / v.z, y: py - (py - v.y) * z / v.z }
  }), [])

  useEffect(() => { size.current = null; onInfo({ w: 0 }) }, [src])
  useEffect(() => { onInfo({ zoom: view.z }) }, [view.z])
  useEffect(() => {
    if (command?.type === 'fit') fit()
    if (command?.type === 'actual' && size.current) place(1)
  }, [command])
  useEffect(() => {
    const el = box.current
    const wheel = e => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [zoomAt])

  const move = e => {
    const r = box.current.getBoundingClientRect()
    const px = e.clientX - r.left, py = e.clientY - r.top
    if (drag.current) setView(v => ({ ...v, x: px - drag.current.x, y: py - drag.current.y }))
    const x = Math.floor((px - view.x) / view.z), y = Math.floor((py - view.y) / view.z)
    const s = size.current
    if (s && x >= 0 && y >= 0 && x < s.w && y < s.h) onInfo({ x, y })
  }
  const down = e => {
    const r = box.current.getBoundingClientRect()
    drag.current = { x: e.clientX - r.left - view.x, y: e.clientY - r.top - view.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  return (
    <main ref={box} onPointerDown={down} onPointerMove={move}
      onPointerUp={() => { drag.current = null }}>
      {src && <img src={src} draggable="false" alt=""
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}
        onLoad={e => {
          size.current = { w: e.target.naturalWidth, h: e.target.naturalHeight }
          onInfo(size.current); fit()
        }} />}
    </main>
  )
}
