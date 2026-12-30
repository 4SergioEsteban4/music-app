import { useState } from 'react'
import { aiAsk, aiReady, parseJsonArray } from '../ai/client'
import type { AiConfig, AiProvider } from '../ai/client'
import { dbAllLyrics, dbCacheSet } from '../db/db'
import { useLibrary } from '../state/library'
import { useSettings } from '../state/settings'
import { artistOf, plural } from '../utils'
import type { Word } from '../types'

export const THEMES_KEY = 'ai:word-themes'

interface Found {
  id: number
  words: string[]
}
interface Idea {
  title: string
  artist: string
  word: string
}

export function WordAiSheet({ words, onThemes, onPlay, onClose }: { words: Word[]; onThemes: (t: Record<string, string>) => void; onPlay: (trackId: number) => void; onClose: () => void }) {
  const { settings } = useSettings()
  const { byId, tracks } = useLibrary()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [found, setFound] = useState<Found[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const cfg: AiConfig = { provider: settings.aiProvider as AiProvider, key: settings.aiKey, model: settings.aiModel }
  const ready = aiReady(cfg)
  // las difíciles primero; se limita para no gastar de más
  const sample = [...words].sort((a, b) => Number(b.difficult) - Number(a.difficult)).map((w) => w.word)

  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setMsg('Buscando…')
    try {
      await job()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'No se pudo completar.')
    }
    setBusy(false)
  }

  const mine = () =>
    run(async () => {
      const list = sample.map((w) => ({ w, re: new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'iu') }))
      const res = (await dbAllLyrics())
        .map((l) => ({ id: l.trackId, words: list.filter((x) => x.re.test(l.plain || l.synced)).map((x) => x.w) }))
        .filter((r) => r.words.length && byId.has(r.id))
        .sort((a, b) => b.words.length - a.words.length)
        .slice(0, 20)
      setFound(res)
      setMsg(res.length ? '' : 'No encontré tus palabras en las letras descargadas.')
    })

  const fresh = () =>
    run(async () => {
      const artists = [...new Set(tracks.map(artistOf))].slice(0, 30).join(', ')
      const text = await aiAsk(
        cfg,
        'Eres un experto en música. Responde SOLO con un arreglo JSON válido.',
        `Escucho: ${artists}. Sugiere 8 canciones reales de ese estilo cuya letra use alguna de estas palabras: ${sample.slice(0, 25).join(', ')}. Formato: [{"title":"","artist":"","word":""}]`,
      )
      setIdeas(parseJsonArray<Idea>(text).filter((i) => i?.title && i?.artist).slice(0, 8))
      setMsg('')
    })

  const themes = () =>
    run(async () => {
      const text = await aiAsk(
        cfg,
        'Eres profesor de idiomas. Responde SOLO con un arreglo JSON válido.',
        `Agrupa estas palabras en máximo 6 temas con nombre corto en español: ${sample.slice(0, 150).join(', ')}. Formato: [{"tema":"","palabras":[""]}]`,
      )
      const map: Record<string, string> = {}
      for (const g of parseJsonArray<{ tema: string; palabras: string[] }>(text)) {
        for (const w of g?.palabras ?? []) map[String(w).toLowerCase()] = String(g.tema)
      }
      await dbCacheSet(THEMES_KEY, JSON.stringify(map))
      onThemes(map)
      onClose()
    })

  return (
    <div className="sheet-backdrop top" onClick={onClose}>
      <div className="sheet word-ai" onClick={(e) => e.stopPropagation()}>
        <h2>✨ Ayuda con tus palabras</h2>
        <button className="chip" disabled={busy} onClick={() => void mine()}>
          En qué canciones mías salen
        </button>
        <button className="chip" disabled={busy || !ready} onClick={() => void themes()}>
          Agrupar por temas (IA)
        </button>
        <button className="chip" disabled={busy || !ready} onClick={() => void fresh()}>
          Sugerir canciones nuevas (IA)
        </button>
        {!ready && <p className="muted small">Activa la IA en Ajustes &gt; Aprendizaje.</p>}
        {msg && <p className="muted">{msg}</p>}
        {found.map((f) => (
          <button key={f.id} className="row-main group-row" onClick={() => onPlay(f.id)}>
            <span className="row-text">
              <span className="row-title">{byId.get(f.id)?.title}</span>
              <span className="row-sub">
                {plural(f.words.length, 'palabra', 'palabras')}: {f.words.slice(0, 5).join(', ')}
              </span>
            </span>
          </button>
        ))}
        {ideas.length > 0 && <p className="muted small">Ideas de la IA sin comprobar: puede que la palabra no salga en la letra.</p>}
        {ideas.map((i) => (
          <p key={`${i.title}${i.artist}`}>
            <strong>{i.title}</strong> · {i.artist} <span className="muted">({i.word})</span>
          </p>
        ))}
        <button className="chip" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </div>
  )
}
