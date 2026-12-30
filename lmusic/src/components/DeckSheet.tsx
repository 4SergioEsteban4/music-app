import { useRef, useState } from 'react'
import { useVocab } from '../state/vocab'
import { Cover } from './Cover'
import type { Track, Word } from '../types'

interface Props {
  title: string
  words: Word[]
  onClose: () => void
  trackOf?: (wordId: number) => Track | null
}

export function DeckSheet({ title, words, onClose, trackOf }: Props) {
  const { grade, setDifficult } = useVocab()
  const [cards] = useState(words) // fija el mazo mientras se repasa
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [dx, setDx] = useState(0)
  const start = useRef<number | null>(null)
  const w = cards[i]

  const answer = async (knows: boolean) => {
    if (!w) return
    setI(i + 1)
    setFlip(false)
    setDx(0)
    await grade(w.id, knows ? 2 : 0)
    await setDifficult(w.id, !knows)
  }

  return (
    <div className="sheet-backdrop top" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {w ? (
          <>
            <button
              key={w.id}
              className="deck-card"
              style={{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)`, borderColor: dx > 40 ? '#1D9E75' : dx < -40 ? '#D85A30' : undefined }}
              onPointerDown={(e) => {
                start.current = e.clientX
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
              onPointerUp={() => {
                start.current = null
                if (Math.abs(dx) > 90) void answer(dx > 0)
                else {
                  if (Math.abs(dx) < 8) setFlip(!flip)
                  setDx(0)
                }
              }}
              onPointerCancel={() => {
                start.current = null
                setDx(0)
              }}
            >
              {trackOf?.(w.id) && <Cover track={trackOf(w.id)} size={56} />}
              <span className={`deck-flip${flip ? ' on' : ''}`}>
                <span>{w.word}</span>
                <span>{w.translation || 'Sin traducción guardada'}</span>
              </span>
              <small className="muted">
                {i + 1} de {cards.length} · toca para voltear
              </small>
            </button>
            <div className="rhythm-row end">
              <button className="chip" onClick={() => void answer(false)}>
                ← Me cuesta
              </button>
              <button className="chip solid" onClick={() => void answer(true)}>
                La sé →
              </button>
            </div>
          </>
        ) : (
          <p className="empty">¡Mazo terminado!</p>
        )}
        <button className="chip" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </div>
  )
}
