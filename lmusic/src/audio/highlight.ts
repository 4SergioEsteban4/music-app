import type { Track } from '../types'
import { LMusic } from '../native/lmusic'
import { loadLyrics } from '../lyrics/service'
import { parseLrc } from '../lyrics/lrc'
import type { LrcLine } from '../lyrics/lrc'

export interface Highlight {
  startMs: number
  endMs: number
}

const WINDOW = 20000 // duración de cada momento
const simple = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim()

/** Inicios de coro según la letra: bloques de 2 o más líneas seguidas que se repiten en la canción. */
export function chorusStarts(lines: LrcLine[]): number[] {
  const keys = lines.map((l) => simple(l.text))
  const times = new Map<string, number>()
  for (const k of keys) if (k.length >= 6) times.set(k, (times.get(k) ?? 0) + 1)
  const repeated = keys.map((k) => (times.get(k) ?? 0) >= 2)
  const starts: number[] = []
  for (let i = 0; i < lines.length; i++) {
    if (!repeated[i] || !repeated[i + 1]) continue
    const prevEnds = i === 0 || !repeated[i - 1] || lines[i].timeMs - lines[i - 1].timeMs > 8000
    if (prevEnds) starts.push(lines[i].timeMs)
  }
  return starts
}

/**
 * Elige los momentos especiales combinando tres pistas: volumen sostenido, "drop" (subida de golpe después de
 * una parte calmada) y coro (de la letra sincronizada). Devuelve hasta `count`, ordenados del mejor al peor.
 */
export function pickHighlights(values: number[], stepMs: number, durationMs: number, count = 3, choruses: number[] = []): Highlight[] {
  const n = values.length
  if (n < 4) return []
  const w = Math.max(2, Math.round(WINDOW / stepMs))
  const side = Math.max(1, Math.round(8000 / stepMs)) // 8 s antes y después para medir el drop
  const top = Math.max(...values, 1e-9)
  const v = values.map((x) => Math.max(0, x) / top)
  const mean = (a: number, b: number) => {
    const part = v.slice(Math.max(0, a), Math.min(n, b))
    return part.length ? part.reduce((s, x) => s + x, 0) / part.length : 0
  }
  const margin = Math.max(1, Math.floor(n * 0.06)) // sin intro ni final
  const inChorus = choruses.map((ms) => Math.round(ms / stepMs))
  const candidates: { i: number; score: number }[] = []
  for (let i = margin; i < n - margin - 1; i++) {
    const drop = Math.max(0, mean(i, i + side) - mean(i - side, i))
    const chorus = inChorus.some((c) => Math.abs(c - i) * stepMs <= 1000) ? 0.6 : 0
    candidates.push({ i, score: mean(i, i + w) + drop * 1.5 + chorus })
  }
  candidates.sort((a, b) => b.score - a.score)
  const picked: number[] = []
  for (const c of candidates) {
    if (picked.length >= count) break
    if (!picked.some((p) => Math.abs(p - c.i) < w)) picked.push(c.i)
  }
  return picked.map((i) => ({ startMs: i * stepMs, endMs: Math.min(durationMs, (i + w) * stepMs) }))
}

export async function findHighlights(track: Track, count = 3): Promise<Highlight[]> {
  const r = await LMusic.analyzeEnergy({ uri: track.uri, durationMs: track.durationMs })
  // la letra ayuda a encontrar el coro; si no hay (o no hay internet) se usa solo el audio
  const lyrics = await loadLyrics(track).catch(() => null)
  const offset = lyrics?.offsetMs ?? 0
  const choruses = lyrics?.synced ? chorusStarts(parseLrc(lyrics.synced)).map((ms) => ms - offset) : []
  return pickHighlights(r.values, r.stepMs, track.durationMs, count, choruses)
}
