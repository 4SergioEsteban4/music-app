import { useRef } from 'react'
import { useSettings } from '../state/settings'
import { showToast } from '../state/toast'
import { parseThemes, readTheme } from '../extensions/themes'

export function ExtensionsBox() {
  const { settings, update } = useSettings()
  const ref = useRef<HTMLInputElement>(null)
  const themes = parseThemes(settings.customThemes)
  const active = themes.find((t) => t.id === settings.theme)

  const install = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 50_000) throw new Error('El archivo es demasiado grande.')
      const theme = readTheme(JSON.parse(await f.text()))
      update({ customThemes: JSON.stringify([...themes.filter((t) => t.id !== theme.id), theme]), theme: theme.id })
      showToast(`Tema «${theme.name}» instalado.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo instalar.')
    }
  }

  return (
    <div className="settings-actions row">
      <button className="chip" onClick={() => ref.current?.click()}>
        Añadir tema (.json)
      </button>
      {active && (
        <button
          className="chip"
          onClick={() => update({ customThemes: JSON.stringify(themes.filter((t) => t.id !== active.id)), theme: 'valvula' })}
        >
          Quitar «{active.name}»
        </button>
      )}
      <input ref={ref} type="file" accept=".json,application/json" hidden onChange={(e) => void install(e)} />
    </div>
  )
}
