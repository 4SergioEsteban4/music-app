import { useState } from 'react'
import { useLibrary } from '../state/library'

/** Elegir una lista de reproducción (o crear una nueva) para las canciones seleccionadas. */
export function PickListSheet({
  count,
  onPick,
  onCreate,
  onClose,
}: {
  count: number
  onPick: (playlistId: number) => void
  onCreate: (name: string) => void
  onClose: () => void
}) {
  const { playlists } = useLibrary()
  const [name, setName] = useState('')
  return (
    <div className="sheet-backdrop top" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>
          Añadir {count} {count === 1 ? 'canción' : 'canciones'} a una lista
        </h2>
        <div className="sheet-actions">
          {playlists.map((p) => (
            <button key={p.id} onClick={() => onPick(p.id)}>
              {p.name} · {p.trackIds.length}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Nueva lista</span>
          <input className="text-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de la lista" />
        </label>
        <div className="rhythm-row end">
          <button className="chip solid" disabled={!name.trim()} onClick={() => onCreate(name.trim())}>
            Crear y añadir
          </button>
          <button className="chip" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
