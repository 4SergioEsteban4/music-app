import { useSyncExternalStore } from 'react'
import type { Track } from '../types'
import { findHighlights } from './highlight'
import { addPrime, removePrime } from './prime'
import { dbLoadPrime, dbLoadSettings, dbSetSetting } from '../db/db'
import { showToast } from '../state/toast'
import { fmtTime } from '../utils'

export interface HlJob {
  status: 'running' | 'done' | 'error'
  message: string
}

const jobs = new Map<number, HlJob>()

/** Así se recuerda cuáles ★ puso la app (las demás son las marcadas a mano). */
export const autoKey = (trackId: number, startMs: number) => `${trackId}:${Math.round(startMs)}`
const subs = new Set<() => void>()
const set = (id: number, j: HlJob) => {
  jobs.set(id, j)
  subs.forEach((fn) => fn())
}

/** Busca los momentos más intensos en segundo plano: se puede cerrar la hoja y seguir usando la app. */
export function startHighlightJob(track: Track, count = 3): void {
  if (jobs.get(track.id)?.status === 'running') return
  set(track.id, { status: 'running', message: 'Escuchando la canción para encontrar sus momentos más intensos…' })
  void (async () => {
    try {
      const hs = await findHighlights(track, count)
      if (!hs.length) {
        const m = `No encontré momentos claros en «${track.title}».`
        set(track.id, { status: 'error', message: m })
        showToast(m)
        return
      }
      let auto: string[] = []
      try {
        auto = JSON.parse((await dbLoadSettings()).autoStars ?? '[]') as string[]
      } catch {
        // registro dañado: se empieza de cero
      }
      // se cambian las ★ automáticas anteriores; las marcadas a mano no se tocan
      for (const m of await dbLoadPrime(track.id)) if (auto.includes(autoKey(track.id, m.startMs))) await removePrime(track.id, m.id)
      auto = auto.filter((k) => !k.startsWith(`${track.id}:`))
      for (let i = 0; i < hs.length; i++) {
        await addPrime(track.id, hs[i].startMs, hs[i].endMs, i === 0 ? 5 : 4) // hs viene del mejor al peor
        auto.push(autoKey(track.id, hs[i].startMs))
      }
      await dbSetSetting('autoStars', JSON.stringify(auto))
      const m = `Listo: ${hs.length} momentos intensos en «${track.title}» (${hs.map((h) => fmtTime(h.startMs)).join(', ')}).`
      set(track.id, { status: 'done', message: m })
      showToast(m)
    } catch (e) {
      const m = e instanceof Error ? e.message : 'No se pudo analizar la canción.'
      set(track.id, { status: 'error', message: m })
      showToast(m)
    }
  })()
}

export function useHighlightJob(trackId: number): HlJob | undefined {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => {
        subs.delete(fn)
      }
    },
    () => jobs.get(trackId),
  )
}
