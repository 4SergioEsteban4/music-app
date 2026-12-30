import { dbAddListen } from '../db/db'

export type ListenKind = 'music' | 'radio' | 'video'

const buf = new Map<string, number>()
let timer = 0

export const dayKey = (d = new Date()): string => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Guarda en la base de datos lo escuchado que se fue acumulando. */
export async function flushListen(): Promise<void> {
  window.clearTimeout(timer)
  timer = 0
  if (buf.size === 0) return
  const day = dayKey()
  const entries = [...buf]
  buf.clear()
  for (const [k, ms] of entries) {
    const [kind, ref] = k.split('|')
    try {
      await dbAddListen(kind, ref, day, Math.round(ms))
    } catch {
      // no se pudo guardar ahora: se pierde solo este tramo
    }
  }
}

/** Suma tiempo escuchado (se guarda en tandas cada ~20 s y al salir de la app). */
export function addListen(kind: ListenKind, ref: string, ms: number): void {
  const k = `${kind}|${ref}`
  buf.set(k, (buf.get(k) ?? 0) + ms)
  if (!timer) timer = window.setTimeout(() => void flushListen(), 20000)
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void flushListen()
  })
}
