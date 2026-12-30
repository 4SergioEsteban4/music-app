import { ANIMATION_DEFAULTS, useSettings } from '../state/settings'
import { showToast } from '../state/toast'
import { Picker, Toggle } from './ui'
import { AUTO_OPTION, COVER_FX, PRIME_ALBUM } from '../themes'

/** Se abre al tocar la portada en Reproduciendo. */
export function CoverFxSheet({ onClose, onView }: { onClose: () => void; onView: () => void }) {
  const { settings, update } = useSettings()
  return (
    <div className="sheet-backdrop top" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>Animación de la portada</h2>
        <Picker label="Efecto de la portada" value={settings.coverFx} options={COVER_FX} onChange={(id) => update({ coverFx: id })} />
        <Picker label="Efecto en Star mode" value={settings.primeAlbum} options={[AUTO_OPTION, ...PRIME_ALBUM]} onChange={(id) => update({ primeAlbum: id })} />
        <Toggle label="Mostrar efectos de fondo" checked={settings.particles} onChange={(v) => update({ particles: v })} />
        <Toggle label="Latidos al ritmo de la canción" checked={settings.beatFx} onChange={(v) => update({ beatFx: v })} />
        <div className="rhythm-row end">
          <button
            className="chip"
            onClick={() => {
              update(ANIMATION_DEFAULTS)
              showToast('Animaciones restablecidas.')
            }}
          >
            Restablecer animaciones
          </button>
          <button className="chip" onClick={onView}>
            Ver portada completa
          </button>
          <button className="chip solid" onClick={onClose}>
            Listo
          </button>
        </div>
      </div>
    </div>
  )
}
