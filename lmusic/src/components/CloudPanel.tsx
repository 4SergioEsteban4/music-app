import { useRef, useState } from 'react'
import { useLibrary } from '../state/library'
import { useVocab } from '../state/vocab'
import { useSettings } from '../state/settings'
import { buildBackup, parseBackup, restoreBackup, summarize } from '../backup/backup'
import type { BackupData, BackupSummary } from '../backup/backup'
import { LMusic } from '../native/lmusic'
import { Toggle } from './ui'
import { IconShare } from '../icons'

/** Pestaña "Nube" de la biblioteca: respaldo y restauración usando Drive. */
export function CloudPanel() {
  const lib = useLibrary()
  const vocab = useVocab()
  const { reload: reloadSettings } = useSettings()
  const [opts, setOpts] = useState({ allLyrics: false, includeBg: false })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ data: BackupData; summary: BackupSummary } | null>(null)
  const importRef = useRef<HTMLInputElement>(null)

  const sendToDrive = async () => {
    setBusy(true)
    setMsg('Preparando el respaldo…')
    try {
      const text = await buildBackup(lib.tracks, lib.playlists, opts)
      const name = `lmusic-respaldo-${new Date().toISOString().slice(0, 10)}.json`
      const r = await LMusic.saveBackup({ name, text })
      if (r.uri) {
        await LMusic.shareUris({ uris: [r.uri], mime: 'application/json' })
        setMsg(`Respaldo listo (${r.path}). En el menú que se abre elige «Drive» para guardarlo en la nube.`)
      } else {
        setMsg(`Respaldo guardado en ${r.path}. Súbelo a Drive desde tu app de Archivos.`)
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'No se pudo preparar el respaldo.')
    } finally {
      setBusy(false)
    }
  }

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const data = parseBackup(await f.text())
      setPending({ data, summary: summarize(data, lib.tracks) })
      setMsg('')
    } catch (err) {
      setPending(null)
      setMsg(err instanceof Error ? err.message : 'No pude leer el archivo.')
    }
  }

  const confirmImport = async () => {
    if (!pending) return
    setBusy(true)
    setMsg('Importando…')
    try {
      const { missing } = await restoreBackup(pending.data, {
        tracks: lib.tracks,
        playlists: lib.playlists,
        createPlaylist: lib.createPlaylist,
        addToPlaylist: lib.addToPlaylist,
        updateMeta: lib.updateMeta,
      })
      await Promise.all([lib.reloadAll(), vocab.reload(), reloadSettings()])
      setMsg(`Listo. Se restauró todo lo que se pudo${missing > 0 ? `; ${missing} referencias a canciones que no están en este teléfono se omitieron` : ''}.`)
      setPending(null)
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Algo falló al importar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cloud">
      <section className="cloud-card">
        <h3>Respaldo en Drive</h3>
        <p className="muted">
          Guarda tus listas, favoritas, etiquetas editadas, palabras, letras propias y ajustes en un archivo y envíalo a tu Drive. Para
          restaurar, elige el archivo desde Drive (el selector de Android lo muestra como una ubicación más).
        </p>
        <Toggle label="Incluir todas las letras (archivo más grande)" checked={opts.allLyrics} onChange={(v) => setOpts({ ...opts, allLyrics: v })} />
        <Toggle label="Incluir mi fondo personalizado" checked={opts.includeBg} onChange={(v) => setOpts({ ...opts, includeBg: v })} />
        <div className="rhythm-row">
          <button className="chip solid" disabled={busy} onClick={() => void sendToDrive()}>
            <IconShare size={16} /> Guardar respaldo en Drive
          </button>
          <button className="chip" disabled={busy} onClick={() => importRef.current?.click()}>
            Importar desde Drive
          </button>
        </div>
        <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={(e) => void onFile(e)} />
        {pending && (
          <div className="frag-panel">
            <p>
              Respaldo del {pending.data.exportedAt.slice(0, 10) || 'archivo'}: {pending.summary.playlists} listas, {pending.summary.words} palabras,{' '}
              {pending.summary.lyrics} letras propias. Encontré{' '}
              <strong>
                {pending.summary.tracksMatched} de {pending.summary.tracksInFile}
              </strong>{' '}
              canciones en este teléfono.
            </p>
            <div className="rhythm-row">
              <button className="chip solid" disabled={busy} onClick={() => void confirmImport()}>
                Importar
              </button>
              <button className="chip" onClick={() => setPending(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {msg && <p className="muted">{msg}</p>}
      </section>

      <section className="cloud-card soon">
        <h3>Descargar canciones desde Drive</h3>
        <p className="muted">
          Próximamente. Para bajar música de tu Drive al teléfono hace falta enlazar tu cuenta de Google (un permiso aparte), y eso lo
          estamos viendo.
        </p>
      </section>

      <section className="cloud-card soon">
        <h3>Ajustes en la nube</h3>
        <p className="muted">
          Próximamente: copia automática y sincronización entre teléfonos. Por ahora el respaldo manual de arriba guarda todo.
        </p>
      </section>
    </div>
  )
}
