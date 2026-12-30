import { Carousel3D } from '../components/Carousel3D'
import { useEffect, useMemo, useState } from 'react'
import { useLibrary } from '../state/library'
import { usePlayer } from '../state/player'
import { TrackList } from '../components/TrackList'
import { Cover } from '../components/Cover'
import { IconDown, IconEyeOff, IconList, IconMore, IconPlay, IconRefresh, IconSearch, IconShare, IconSliders, IconTag, IconTrash } from '../icons'
import { SyncTagsSheet } from '../components/SyncTagsSheet'
import { HiddenSheet } from '../components/HiddenSheet'
import { PickListSheet } from '../components/PickListSheet'
import { CloudPanel } from '../components/CloudPanel'
import { dbSearchLyricTracks } from '../db/db'
import { LMusic } from '../native/lmusic'
import { showToast } from '../state/toast'
import { useSettings } from '../state/settings'
import { albumOf, artistOf, genreOf, groupBy, norm, plural } from '../utils'
import type { CollectionRef } from '../nav'
import type { Track } from '../types'

type Seg = 'songs' | 'artists' | 'albums' | 'genres' | 'cloud'
type SortKey = 'plays' | 'added' | 'title' | 'album' | 'artist' | 'duration' | 'size'
type Dir = 'asc' | 'desc'

const SORTS: { id: SortKey; label: string; hint: string; dir: Dir }[] = [
  { id: 'plays', label: 'Más reproducidas', hint: 'Las que más pones', dir: 'desc' },
  { id: 'added', label: 'Fecha de adición', hint: 'Cuándo las agregaste', dir: 'desc' },
  { id: 'title', label: 'Nombre', hint: 'Por el título', dir: 'asc' },
  { id: 'album', label: 'Álbum', hint: 'Por el nombre del álbum', dir: 'asc' },
  { id: 'artist', label: 'Artista', hint: 'Por cantante', dir: 'asc' },
  { id: 'duration', label: 'Duración', hint: 'De corta a larga', dir: 'desc' },
  { id: 'size', label: 'Tamaño', hint: 'Lo que pesa el archivo', dir: 'desc' },
]

const SEGS: { id: Seg; label: string }[] = [
  { id: 'songs', label: 'Canciones' },
  { id: 'artists', label: 'Artistas' },
  { id: 'albums', label: 'Álbumes' },
  { id: 'genres', label: 'Géneros' },
  { id: 'cloud', label: 'Nube' },
]

const VIEWS = [
  { id: 'list', label: 'Lista' },
  { id: 'grid', label: 'Cuadrícula' },
  { id: 'big', label: 'Grande' },
  { id: 'carousel', label: 'Carrusel 3D' },
]

interface Props {
  onOpen: (ref: CollectionRef) => void
  onMenu: (t: Track) => void
  /** buscar en internet (pantalla Descubrir) */
  onDiscover: (q: string) => void
}

export function Library({ onOpen, onMenu, onDiscover }: Props) {
  const { tracks, scanning, rescan, byId, hiddenTracks, hideTrack, addToPlaylist, createPlaylist } = useLibrary()
  const { playQueue, enqueue, queue, current, isPlaying } = usePlayer()
  const [seg, setSeg] = useState<Seg>('songs')
  const { settings, update } = useSettings()
  const viewKey = seg === 'artists' ? 'viewArtists' : seg === 'albums' ? 'viewAlbums' : 'viewGenres'
  const view = settings[viewKey] === 'compact' ? 'carousel' : settings[viewKey]
  const [viewOpen, setViewOpen] = useState(false)
  const [sort, setSort] = useState<SortKey>('title')
  const [dir, setDir] = useState<Dir>('asc')
  const [query, setQuery] = useState('')
  const [syncOpen, setSyncOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hiddenOpen, setHiddenOpen] = useState(false)
  const [pickOpen, setPickOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [lyricIds, setLyricIds] = useState<number[]>([])
  const [selecting, setSelecting] = useState(false)
  const [sel, setSel] = useState<Set<number>>(new Set())

  const q = norm(query.trim())

  // búsqueda dentro de las letras ya descargadas
  useEffect(() => {
    const text = query.trim()
    if (text.length < 3) {
      setLyricIds([])
      return
    }
    let alive = true
    const id = window.setTimeout(() => {
      void dbSearchLyricTracks(text).then((ids) => alive && setLyricIds(ids))
    }, 300)
    return () => {
      alive = false
      window.clearTimeout(id)
    }
  }, [query])

  const songs = useMemo(() => {
    const list = q ? tracks.filter((t) => norm(`${t.title} ${t.artist} ${t.album}`).includes(q)) : [...tracks]
    const cmp = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' })
    const val = (t: Track): number | string => {
      switch (sort) {
        case 'plays':
          return t.playCount
        case 'added':
          return t.dateAdded
        case 'title':
          return t.title
        case 'album':
          return t.album
        case 'artist':
          return artistOf(t)
        case 'duration':
          return t.durationMs
        default:
          return t.size
      }
    }
    const sign = dir === 'asc' ? 1 : -1
    list.sort((a, b) => {
      const x = val(a)
      const y = val(b)
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : cmp(String(x), String(y))
      return (c || cmp(a.title, b.title)) * sign
    })
    return list
  }, [tracks, q, sort, dir])

  const lyricSongs = useMemo(() => {
    const have = new Set(songs.map((t) => t.id))
    return lyricIds.map((id) => byId.get(id)).filter((t): t is Track => !!t && !have.has(t.id))
  }, [lyricIds, songs, byId])

  const groups = useMemo(() => {
    if (seg === 'songs' || seg === 'cloud') return []
    const keyOf = seg === 'artists' ? artistOf : seg === 'albums' ? albumOf : genreOf
    const list = groupBy(tracks, keyOf).filter((g) => !q || norm(g.key).includes(q))
    // artistas y géneros: de los que tienen más canciones a los que tienen menos
    if (seg !== 'albums') list.sort((a, b) => b.tracks.length - a.tracks.length || a.key.localeCompare(b.key, 'es', { sensitivity: 'base' }))
    return list
  }, [tracks, seg, q])

  const selected = useMemo(() => [...songs, ...lyricSongs].filter((t) => sel.has(t.id)), [songs, lyricSongs, sel])
  const toggleSel = (id: number) =>
    setSel((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const exitSel = () => {
    setSelecting(false)
    setSel(new Set())
  }
  const startSelecting = () => {
    setSeg('songs')
    setSelecting(true)
  }

  const chooseSort = (o: (typeof SORTS)[number]) => {
    if (o.id === sort) setDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(o.id)
      setDir(o.dir)
    }
    setSortOpen(false)
  }

  const doDelete = async () => {
    const del = selected
    setConfirmDel(false)
    try {
      await LMusic.deleteTracks({ items: del.map((t) => ({ id: t.id, uri: t.uri })) })
      const gone = new Set(del.map((t) => t.id))
      const rest = queue.filter((t) => !gone.has(t.id))
      if (current && gone.has(current.id)) {
        const idx = queue.findIndex((t) => t.id === current.id)
        if (rest.length) await playQueue(rest, Math.min(Math.max(idx, 0), rest.length - 1))
        else await LMusic.pause()
      }
      await rescan()
      showToast(`Se eliminaron ${del.length} canciones del teléfono.`)
      exitSel()
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'No se pudo eliminar.')
    }
  }

  const label = SORTS.find((o) => o.id === sort)?.label

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Biblioteca</h1>
        <button className="icon-btn" onClick={() => setSyncOpen(true)} aria-label="Actualizar etiquetas y portadas">
          <IconTag size={22} />
        </button>
        <div className="lib-menu-wrap">
          <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Más opciones de la biblioteca" aria-expanded={menuOpen}>
            <IconMore size={22} />
          </button>
          {menuOpen && (
            <>
              <div className="sort-backdrop" onClick={() => setMenuOpen(false)} />
              <div className="lib-menu" role="menu">
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    startSelecting()
                  }}
                >
                  <IconList size={20} />
                  <span>Seleccionar</span>
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setHiddenOpen(true)
                  }}
                >
                  <IconEyeOff size={20} />
                  <span>Canciones ocultas{hiddenTracks.length ? ` · ${hiddenTracks.length}` : ''}</span>
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    void LMusic.openEqualizer().catch((e) => showToast(e instanceof Error ? e.message : 'No se pudo abrir el ecualizador.'))
                  }}
                >
                  <IconSliders size={20} />
                  <span>Ecualizador</span>
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    void rescan()
                  }}
                >
                  <span className={scanning ? 'spin' : ''}>
                    <IconRefresh size={20} />
                  </span>
                  <span>Actualizar lista de canciones</span>
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setSeg('cloud')
                  }}
                >
                  <IconDown size={20} />
                  <span>Descargar canciones (Drive)</span>
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {seg !== 'cloud' && (
        <div className="search">
          <IconSearch size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar canción, artista o álbum"
            aria-label="Buscar"
          />
        </div>
      )}

      <div className="seg seg-scroll">
        {SEGS.map((s) => (
          <button key={s.id} className={s.id === seg ? 'on' : ''} onClick={() => setSeg(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      {seg === 'cloud' ? (
        <CloudPanel />
      ) : seg === 'songs' ? (
        <>
          <div className="sort-row">
            <span className="muted">{plural(songs.length, 'canción', 'canciones')}</span>
            <div className="sort-menu">
              <button className="sort-trigger" onClick={() => setSortOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={sortOpen}>
                <span className="muted">Ordenar:</span>
                <strong>{label}</strong>
                <span className="sort-dir">{dir === 'asc' ? '↑' : '↓'}</span>
                <span className={`sort-caret${sortOpen ? ' open' : ''}`}>▾</span>
              </button>
              {sortOpen && (
                <>
                  <div className="sort-backdrop" onClick={() => setSortOpen(false)} />
                  <div className="sort-pop" role="listbox">
                    {SORTS.map((o) => (
                      <button
                        key={o.id}
                        role="option"
                        aria-selected={sort === o.id}
                        className={`sort-opt${sort === o.id ? ' on' : ''}`}
                        onClick={() => chooseSort(o)}
                      >
                        <span>
                          {o.label}
                          <small>{sort === o.id ? 'Toca otra vez para invertir el orden' : o.hint}</small>
                        </span>
                        {sort === o.id && <span className="sort-check">{dir === 'asc' ? '↑ Asc.' : '↓ Desc.'}</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          <TrackList
            tracks={songs}
            activeId={current?.id ?? null}
            playing={isPlaying}
            resetKey={`${sort}|${dir}|${q}`}
            onPlay={(i) => void playQueue(songs, i, false)}
            onMenu={onMenu}
            selecting={selecting}
            selected={sel}
            onToggle={toggleSel}
          />
          {!songs.length && <p className="empty">{q ? 'Nada coincide con tu búsqueda.' : 'Aún no hay canciones.'}</p>}
          {lyricSongs.length > 0 && (
            <>
              <div className="sort-row">
                <span className="muted">También aparece en las letras</span>
              </div>
              <TrackList
                tracks={lyricSongs}
                activeId={current?.id ?? null}
                playing={isPlaying}
                resetKey={`lyr|${q}`}
                onPlay={(i) => void playQueue(lyricSongs, i, false)}
                onMenu={onMenu}
                selecting={selecting}
                selected={sel}
                onToggle={toggleSel}
              />
            </>
          )}
          {q && !selecting && (
            <button className="big-btn" onClick={() => onDiscover(query.trim())}>
              <IconSearch size={18} />
              Buscar «{query.trim()}» en internet
            </button>
          )}
        </>
      ) : (
        <>
          <div className="view-row">
            <div className="sort-menu">
              <button className="sort-trigger" onClick={() => setViewOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={viewOpen}>
                <span className="muted">Ver:</span>
                <strong>{VIEWS.find((v) => v.id === view)?.label}</strong>
                <span className={`sort-caret${viewOpen ? ' open' : ''}`}>▾</span>
              </button>
              {viewOpen && (
                <>
                  <div className="sort-backdrop" onClick={() => setViewOpen(false)} />
                  <div className="sort-pop" role="listbox">
                    {VIEWS.map((v) => (
                      <button
                        key={v.id}
                        role="option"
                        aria-selected={view === v.id}
                        className={`sort-opt${view === v.id ? ' on' : ''}`}
                        onClick={() => {
                          update({ [viewKey]: v.id })
                          setViewOpen(false)
                        }}
                      >
                        <span>{v.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {view === 'carousel' && groups.length > 0 && (
            <Carousel3D
              key={seg}
              items={groups.map((g) => ({ key: g.key, sub: plural(g.tracks.length, 'canción', 'canciones'), track: g.tracks[0] }))}
              onOpen={(key) => onOpen({ kind: seg === 'artists' ? 'artist' : seg === 'albums' ? 'album' : 'genre', key })}
            />
          )}
          <div className={`track-list lib-view ${view}`}>
            {view !== 'carousel' && groups.map((g) => {
              const card = view === 'grid' || view === 'big'
              return (
                <button
                  key={g.key}
                  className={card ? 'lib-card' : 'row-main group-row'}
                  onClick={() => onOpen({ kind: seg === 'artists' ? 'artist' : seg === 'albums' ? 'album' : 'genre', key: g.key })}
                >
                  {<Cover track={g.tracks[0]} size={view === 'big' ? 720 : card ? 160 : 48} />}
                  <span className="row-text">
                    <span className="row-title">{g.key}</span>
                    <span className="row-sub">
                      {plural(g.tracks.length, 'canción', 'canciones')}
                      {seg === 'albums' ? ` · ${artistOf(g.tracks[0])}` : ''}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          {!groups.length && <p className="empty">Nada por mostrar.</p>}
        </>
      )}

      {selecting && (
        <div className="sel-bar">
          <div className="sel-top">
            <button className="link-btn" onClick={exitSel}>
              Cancelar
            </button>
            <strong>
              {sel.size} {sel.size === 1 ? 'seleccionada' : 'seleccionadas'}
            </strong>
            <button className="link-btn" onClick={() => setSel(new Set(songs.map((t) => t.id)))}>
              Todas
            </button>
          </div>
          <div className="sel-actions">
            <button
              className="chip solid"
              disabled={!sel.size}
              onClick={() => {
                void playQueue(selected, 0, false)
                exitSel()
              }}
            >
              <IconPlay size={16} /> Reproducir
            </button>
            <button
              className="chip"
              disabled={!sel.size}
              onClick={() => {
                void enqueue(selected, true).then(() => showToast(`${selected.length} canciones sonarán a continuación.`))
                exitSel()
              }}
            >
              A continuación
            </button>
            <button className="chip" disabled={!sel.size} onClick={() => setPickOpen(true)}>
              A una lista
            </button>
            <button
              className="chip"
              disabled={!sel.size}
              onClick={() => void LMusic.shareUris({ uris: selected.map((t) => t.uri), mime: 'audio/*' }).catch((e) => showToast(e instanceof Error ? e.message : 'No se pudo compartir.'))}
            >
              <IconShare size={16} /> Compartir
            </button>
            <button
              className="chip"
              disabled={!sel.size}
              onClick={async () => {
                for (const t of selected) await hideTrack(t.id)
                showToast(`${selected.length} canciones ocultas. Las ves en el menú ⋮ > Canciones ocultas.`)
                exitSel()
              }}
            >
              <IconEyeOff size={16} /> Ocultar
            </button>
            <button className="chip danger" disabled={!sel.size} onClick={() => setConfirmDel(true)}>
              <IconTrash size={16} /> Eliminar
            </button>
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="sheet-backdrop top" onClick={() => setConfirmDel(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>¿Eliminar {selected.length} canciones del teléfono?</h2>
            <p className="muted">Se borran los archivos para siempre. Android te va a pedir confirmar. Si solo quieres quitarlas de la lista, usa Ocultar.</p>
            <div className="rhythm-row end">
              <button className="chip danger" onClick={() => void doDelete()}>
                Eliminar
              </button>
              <button className="chip" onClick={() => setConfirmDel(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {pickOpen && (
        <PickListSheet
          count={selected.length}
          onClose={() => setPickOpen(false)}
          onPick={async (id) => {
            await addToPlaylist(id, selected.map((t) => t.id))
            setPickOpen(false)
            showToast(`${selected.length} canciones añadidas a la lista.`)
            exitSel()
          }}
          onCreate={async (name) => {
            const id = await createPlaylist(name)
            await addToPlaylist(id, selected.map((t) => t.id))
            setPickOpen(false)
            showToast(`Lista «${name}» creada con ${selected.length} canciones.`)
            exitSel()
          }}
        />
      )}
      {hiddenOpen && <HiddenSheet onClose={() => setHiddenOpen(false)} />}
      {syncOpen && <SyncTagsSheet onClose={() => setSyncOpen(false)} />}
    </div>
  )
}
