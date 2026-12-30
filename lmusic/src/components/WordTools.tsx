import { useState } from 'react'
import { useVocab } from '../state/vocab'
import { useSettings } from '../state/settings'
import { showToast } from '../state/toast'

export function WordTools() {
  const { words, addManual, fillMissing } = useVocab()
  const { settings } = useSettings()
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const missing = words.filter((w) => !w.translation).length

  const run = async (job: () => Promise<string>) => {
    setBusy(true)
    try {
      showToast(await job())
    } catch {
      showToast('No se pudo completar. Revisa tu conexión.')
    }
    setBusy(false)
  }
  const add = () => {
    const w = word.trim().toLowerCase()
    if (!w || busy) return
    void run(async () => {
      const found = await addManual(w, settings.nativeLang, settings.targetLang)
      setWord('')
      return found ? `«${w}» añadida.` : `«${w}» añadida sin traducción.`
    })
  }

  return (
    <div className="word-add">
      <div className="search">
        <input value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Añadir una palabra" aria-label="Palabra nueva" />
        <button className="chip mini solid" disabled={busy || !word.trim()} onClick={add}>
          Añadir
        </button>
      </div>
      {missing > 0 && (
        <button className="chip" disabled={busy} onClick={() => void run(async () => `Completé ${await fillMissing(settings.nativeLang, settings.targetLang)} de ${missing}.`)}>
          {busy ? 'Buscando…' : `Buscar ${missing} sin traducción`}
        </button>
      )}
    </div>
  )
}
