import { useEffect, useMemo, useState } from 'react'
import { useVocab } from '../state/vocab'
import { useLibrary } from '../state/library'
import { dueLabel } from '../learn/srs'
import { dbAllContexts, dbAllWordEntries } from '../db/db'
import { IconChevron, IconPlay, IconSearch, IconStar } from '../icons'
import { artistOf, norm } from '../utils'
import { WordPlaySheet } from '../components/WordPlaySheet'
import { WordTools } from '../components/WordTools'
import { Cover } from '../components/Cover'
import { useSettings } from '../state/settings'
import { DeckSheet } from '../components/DeckSheet'
import type { Word } from '../types'

const LEVELS: Record<string, [string, string, string]> = {
  Nuevas: ['#E6F1FB', '#0C447C', 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z'],
  Difíciles: ['#FAECE7', '#712B13', 'M12 3c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-6 2 1 3 2 3 4 2-2 2-6 1-10z'],
  Fáciles: ['#FAEEDA', '#633806', 'M13 3L5 14h6l-1 7 9-12h-6z'],
  Dominadas: ['#E1F5EE', '#085041', 'M7 4h10v5a5 5 0 01-10 0zM9 20h6M12 14v6'],
}
const TONES = Object.values(LEVELS)
type Group = 'none' | 'level' | 'pos' | 'date' | 'letter' | 'song' | 'list'

const GROUPS: [Group, string][] = [
  ['none', 'Sin agrupar'],
  ['level', 'Nivel'],
  ['pos', 'Tipo (verbo, sustantivo…)'],
  ['date', 'Fecha'],
  ['letter', 'Letra A-Z'],
  ['song', 'Canción'],
  ['list', 'Lista'],
]

const levelOf = (w: Word) => (w.difficult ? 'Difíciles' : w.intervalDays >= 21 ? 'Dominadas' : w.reps === 0 ? 'Nuevas' : 'Fáciles')

function dateOf(w: Word, now: number) {
  const days = (now - w.createdAt) / 86_400_000
  return days < 1 ? 'Últimas 24 horas' : days < 7 ? 'Esta semana' : days < 30 ? 'Este mes' : 'Más antiguas'
}

interface Props {
  onOpenWord: (id: number) => void
  onReview: () => void
  onPlayAt: (trackId: number, timeMs: number) => void
}

interface WordGroup {
  key: string
  title: string
  sub: string
  trackId?: number
  words: Word[]
}

export function Words({ onOpenWord, onReview, onPlayAt }: Props) {
  const { words, now, dueCount } = useVocab()
  const { byId, playlists } = useLibrary()
  const { settings } = useSettings()
  const trackOf = (wordId: number) => byId.get(ctx.find((c) => c.wordId === wordId)?.trackId ?? -1) ?? null
  const [searching, setSearching] = useState(false)
  const [menu, setMenu] = useState(false)
  const [group, setGroup] = useState<Group>('level')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')
  const [decks, setDecks] = useState(true)
  const [deck, setDeck] = useState<WordGroup | null>(null)
  const [types, setTypes] = useState<Record<number, string[]>>({})
  useEffect(() => {
    void dbAllWordEntries().then((all) => {
      const out: Record<number, string[]> = {}
      for (const [id, json] of Object.entries(all)) {
        try {
          out[Number(id)] = (JSON.parse(json).meanings ?? []).map((m: { pos: string }) => m.pos)
        } catch {
          // palabra sin diccionario guardado
        }
      }
      setTypes(out)
    })
  }, [words])
  const active: Group = decks && group === 'none' ? 'level' : group
  const [pick, setPick] = useState<{ id: number; word: string } | null>(null)
  const [ctx, setCtx] = useState<{ wordId: number; trackId: number }[]>([])

  useEffect(() => {
    void dbAllContexts().then((rows) => setCtx(rows.map((r) => ({ wordId: r.wordId, trackId: r.trackId }))))
  }, [words])

  const mastered = words.length ? Math.round((100 * words.filter((w) => levelOf(w) === 'Dominadas').length) / words.length) : 0

  const list = useMemo(() => {
    const q = norm(query.trim())
    return words.filter((w) => !q || norm(w.word).includes(q) || norm(w.translation).includes(q))
  }, [words, query])

  const groups = useMemo<WordGroup[]>(() => {
    if (active === 'none') return []
    if (active === 'level' || active === 'pos' || active === 'date' || active === 'letter') {
      const m = new Map<string, Word[]>()
      const sorted = active === 'date' ? [...list].sort((a, b) => b.createdAt - a.createdAt) : list
      for (const w of sorted) {
        const keys =
          active === 'level' ? [levelOf(w)]
          : active === 'date' ? [dateOf(w, now)]
          : active === 'letter' ? [norm(w.word).charAt(0).toUpperCase()]
          : types[w.id]?.length ? types[w.id] : ['Sin clasificar']
        for (const k of keys) m.set(k, [...(m.get(k) ?? []), w])
      }
      const res = [...m].map(([k, ws]) => ({ key: k, title: k.charAt(0).toUpperCase() + k.slice(1), sub: '', words: ws }))
      const order = Object.keys(LEVELS)
      if (active === 'level') res.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
      if (active === 'letter') res.sort((a, b) => a.key.localeCompare(b.key, 'es'))
      return res
    }
    const byWord = new Map<number, Set<number>>()
    for (const c of ctx) {
      const s = byWord.get(c.wordId) ?? new Set<number>()
      s.add(c.trackId)
      byWord.set(c.wordId, s)
    }
    const out: WordGroup[] = []
    if (active === 'song') {
      const m = new Map<number, Word[]>()
      const none: Word[] = []
      for (const w of list) {
        const ids = byWord.get(w.id)
        if (!ids || ids.size === 0) {
          none.push(w)
          continue
        }
        for (const id of ids) m.set(id, [...(m.get(id) ?? []), w])
      }
      for (const [id, ws] of m) {
        const t = byId.get(id)
        out.push({ key: `s${id}`, title: t?.title ?? 'Canción no disponible', sub: t ? artistOf(t) : '', trackId: t ? id : undefined, words: ws })
      }
      out.sort((a, b) => b.words.length - a.words.length || a.title.localeCompare(b.title, 'es'))
      if (none.length) out.push({ key: 's0', title: 'Sin canción guardada', sub: '', words: none })
    } else {
      const assigned = new Set<number>()
      for (const p of playlists) {
        const set = new Set(p.trackIds)
        const ws = list.filter((w) => [...(byWord.get(w.id) ?? [])].some((id) => set.has(id)))
        if (!ws.length) continue
        ws.forEach((w) => assigned.add(w.id))
        out.push({ key: `p${p.id}`, title: p.name, sub: `${p.trackIds.length} canciones`, words: ws })
      }
      out.sort((a, b) => b.words.length - a.words.length || a.title.localeCompare(b.title, 'es'))
      const rest = list.filter((w) => !assigned.has(w.id))
      if (rest.length) out.push({ key: 'p0', title: 'Sin lista', sub: 'Palabras de canciones que no están en ninguna lista', words: rest })
    }
    return out
  }, [active, list, ctx, byId, playlists, types, now])

  const toggle = (key: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })

  const renderRow = (w: Word) => (
    <button key={w.id} className="row-main group-row" onClick={() => setPick({ id: w.id, word: w.word })}>
      {settings.showWordCover && trackOf(w.id) && <Cover track={trackOf(w.id)} size={40} />}
      <span className="row-text">
        <span className="row-title">{w.word}</span>
        <span className="row-sub">{w.translation || 'Sin traducción guardada'}</span>
      </span>
      {w.difficult && (
        <span className="row-fav">
          <IconStar size={16} filled />
        </span>
      )}
      <span className="row-time">{dueLabel(w, now)}</span>
    </button>
  )

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Palabras</h1>
        <button
          className="icon-btn"
          aria-label="Buscar palabra"
          onClick={() => {
            // al buscar se pasa a la lista para ver los resultados
            if (!searching) setDecks(false)
            setSearching(!searching)
            setQuery('')
          }}
        >
          <IconSearch size={20} />
        </button>
      </header>

      <WordTools />

      {words.length === 0 ? (
        <p className="empty">
          Aún no guardaste palabras. Añade una aquí abajo, o abre una canción, toca <strong>Letra</strong> y toca cualquier palabra para
          ver su significado y guardarla.
        </p>
      ) : (
        <>
          <div className="word-hero">
            <div className="word-hero-row">
              <span>
                <b>{dueCount}</b> para repasar
              </span>
              <button className="chip solid" disabled={dueCount === 0} onClick={onReview}>
                Repasar
              </button>
            </div>
            <div className="word-bar">
              <i style={{ width: `${mastered}%` }} />
            </div>
            <small className="muted">{mastered} % dominadas</small>
          </div>

          {searching && (
            <div className="search">
              <IconSearch size={18} />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar una palabra" aria-label="Buscar palabra" />
            </div>
          )}

          <div className="word-tools">
            <div className="sort-menu">
              <button className="sort-trigger" onClick={() => setMenu(!menu)} aria-haspopup="listbox" aria-expanded={menu}>
                <span className="muted">Agrupar:</span>
                <strong>{GROUPS.find(([id]) => id === active)?.[1].split(' (')[0]}</strong>
                <span className={`sort-caret${menu ? ' open' : ''}`}>▾</span>
              </button>
              {menu && (
                <>
                  <div className="sort-backdrop" onClick={() => setMenu(false)} />
                  <div className="sort-pop word-pop" role="listbox">
                    {GROUPS.filter(([id]) => !decks || id !== 'none').map(([id, label]) => (
                      <button
                        key={id}
                        role="option"
                        aria-selected={active === id}
                        className={`sort-opt${active === id ? ' on' : ''}`}
                        onClick={() => {
                          setGroup(id)
                          setMenu(false)
                        }}
                      >
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button className="chip mini" onClick={() => setDecks(!decks)}>
              {decks ? '☰ Ver lista' : '▦ Ver mazos'}
            </button>
          </div>

          {decks && (
            <div key={active} className="deck-grid">
              {groups.map((g, n) => {
                const [bg, fg, icon] = LEVELS[g.title] ?? TONES[n % TONES.length]
                return (
                  <button key={g.key} className="deck" style={{ animationDelay: `${n * 0.07}s`, color: bg }} onClick={() => setDeck(g)}>
                    <span className="deck-top" style={{ background: bg, color: fg }}>
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                        <path d={icon} />
                      </svg>
                      <b>{g.words.length}</b>
                      <span>{g.title}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="track-list word-list" hidden={decks}>
            {active === 'none' && list.map(renderRow)}
            {active !== 'none' &&
              groups.map((g) => {
                const closed = collapsed.has(g.key)
                return (
                  <section key={g.key} className="word-group">
                    <div className="word-group-head">
                      <button className="wg-toggle" onClick={() => toggle(g.key)} aria-expanded={!closed}>
                        <span className="wg-text">
                          <strong>{g.title}</strong>
                          {g.sub && <small>{g.sub}</small>}
                        </span>
                        <span className="wg-count">{g.words.length}</span>
                        <span className={`group-chev${closed ? '' : ' open'}`}>
                          <IconChevron size={18} />
                        </span>
                      </button>
                      {g.trackId !== undefined && (
                        <button className="icon-btn" aria-label="Reproducir la canción" onClick={() => onPlayAt(g.trackId as number, 0)}>
                          <IconPlay size={18} />
                        </button>
                      )}
                    </div>
                    {!closed && g.words.map(renderRow)}
                  </section>
                )
              })}
            {list.length === 0 && <p className="empty">No encontré esa palabra.</p>}
            {active !== 'none' && list.length > 0 && groups.length === 0 && <p className="empty">Cargando…</p>}
          </div>
        </>
      )}
      {deck && <DeckSheet trackOf={settings.showWordCover ? trackOf : undefined} title={deck.title} words={deck.words} onClose={() => setDeck(null)} />}
      {pick && (
        <WordPlaySheet
          word={pick}
          onClose={() => setPick(null)}
          onDetail={() => {
            onOpenWord(pick.id)
            setPick(null)
          }}
          onPlayAt={onPlayAt}
        />
      )}
    </div>
  )
}
