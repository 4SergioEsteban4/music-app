import { useRef, useState } from 'react'
import { Cover } from './Cover'
import type { Track } from '../types'

export interface CarouselItem {
  key: string
  sub: string
  track: Track
}

export function Carousel3D({ items, onOpen }: { items: CarouselItem[]; onOpen: (key: string) => void }) {
  const [pos, setPos] = useState(0)
  const drag = useRef({ x: 0, from: 0, moved: false, down: false })
  const n = items.length
  const wrap = (i: number) => ((i % n) + n) % n
  const center = Math.round(pos)
  // solo se dibujan las cercanas: va fluido aunque haya cientos
  const span = Math.min(4, Math.floor((n - 1) / 2))
  const around = Array.from({ length: Math.min(n, span * 2 + 1) }, (_, k) => center - span + k)
  const current = items[wrap(center)]
  const end = () => {
    if (!drag.current.down) return
    drag.current.down = false
    setPos((p) => Math.round(p))
  }
  return (
    <div className="car">
      <div
        className="car-stage"
        onPointerDown={(e) => (drag.current = { x: e.clientX, from: pos, moved: false, down: true })}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d.down) return
          const dx = e.clientX - d.x
          if (!d.moved && Math.abs(dx) < 8) return
          d.moved = true
          e.currentTarget.setPointerCapture(e.pointerId)
          setPos(d.from - dx / 90)
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {around.map((i) => {
          const it = items[wrap(i)]
          const off = i - pos
          return (
            <button
              key={i}
              className="car-item"
              aria-label={it.key}
              style={{ transform: `translateZ(-260px) rotateY(${off * 38}deg) translateZ(260px)`, opacity: Math.max(0.15, 1 - Math.abs(off) * 0.25), zIndex: 10 - Math.round(Math.abs(off)) }}
              onClick={() => {
                if (drag.current.moved) return
                if (i === center) onOpen(it.key)
                else setPos(i)
              }}
            >
              <Cover track={it.track} size={720} />
            </button>
          )
        })}
      </div>
      <strong>{current.key}</strong>
      <small className="muted">{current.sub}</small>
    </div>
  )
}
