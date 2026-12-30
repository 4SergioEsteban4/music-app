import { useLibrary } from '../state/library'
import { artistOf } from '../utils'

/** Canciones ocultas: se pueden volver a mostrar. */
export function HiddenSheet({ onClose }: { onClose: () => void }) {
  const { hiddenTracks, unhideTrack } = useLibrary()
  return (
    <div className="sheet-backdrop top" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>Canciones ocultas</h2>
        {hiddenTracks.length === 0 ? (
          <p className="muted">No tienes canciones ocultas.</p>
        ) : (
          hiddenTracks.map((t) => (
            <div key={t.id} className="prime-row">
              <span className="row-text">
                <span className="row-title">{t.title}</span>
                <span className="row-sub">{artistOf(t)}</span>
              </span>
              <button className="chip" onClick={() => void unhideTrack(t.id)}>
                Mostrar
              </button>
            </div>
          ))
        )}
        <div className="rhythm-row end">
          <button className="chip solid" onClick={onClose}>
            Listo
          </button>
        </div>
      </div>
    </div>
  )
}
