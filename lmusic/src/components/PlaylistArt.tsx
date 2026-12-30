import { useRef } from 'react'
import { useSettings } from '../state/settings'
import { showToast } from '../state/toast'
import { Cover } from './Cover'
import type { Track } from '../types'

function images(raw: string): Record<string, string> {
  try {
    return JSON.parse(raw || '{}') as Record<string, string>
  } catch {
    return {}
  }
}

/** Imagen de la lista; si no tiene, la portada de su primera canción. */
export function PlaylistArt({ id, track, size = 48 }: { id: number; track: Track | null; size?: number }) {
  const { settings } = useSettings()
  const src = images(settings.listImages)[id]
  return src ? <img className="list-art" src={src} alt="" width={size} height={size} /> : <Cover track={track} size={size} />
}

export function PlaylistImagePicker({ id, track }: { id: number; track: Track | null }) {
  const { settings, update } = useSettings()
  const ref = useRef<HTMLInputElement>(null)
  const all = images(settings.listImages)
  const save = (next: Record<string, string>) => update({ listImages: JSON.stringify(next) })

  const pick = async (file: File) => {
    try {
      const img = await createImageBitmap(file)
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 320
      canvas.getContext('2d')?.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320)
      save({ ...all, [id]: canvas.toDataURL('image/jpeg', 0.8) })
    } catch {
      showToast('No pude leer esa imagen.')
    }
  }

  return (
    <div className="list-art-pick">
      <button onClick={() => ref.current?.click()} aria-label="Cambiar imagen de la lista">
        <PlaylistArt id={id} track={track} size={120} />
      </button>
      <small className="muted">Toca para poner una imagen</small>
      {all[id] && (
        <button
          className="chip mini"
          onClick={() => {
            const next = { ...all }
            delete next[id]
            save(next)
          }}
        >
          Quitar imagen
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void pick(f)
        }}
      />
    </div>
  )
}
