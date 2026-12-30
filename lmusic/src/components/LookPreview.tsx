import { useEffect, useMemo, useState } from 'react'
import { dbGetLyrics, dbListenByRef } from '../db/db'
import { useLibrary } from '../state/library'
import { usePlayer } from '../state/player'
import { Cover } from './Cover'
import type { Track } from '../types'
import { useSettings } from '../state/settings'
import { resolveLook } from '../visual/look'
import { THEMES } from '../themes'
import { ParticleField } from './ParticleField'

const LINES = ['Every song tells a story', 'Dancing under neon lights', 'I will never let you go']

export function LookPreview() {
  const { settings } = useSettings()
  const [star, setStar] = useState(false)
  const [n, setN] = useState(0)
  const { byId } = useLibrary()
  const { current, isPlaying, playQueue, toggle } = usePlayer()
  const [songs, setSongs] = useState<{ track: Track; lines: string[] }[]>([])
  const [pick, setPick] = useState(0)
  // las canciones que más escuchas y que ya tienen letra
  useEffect(() => {
    let alive = true
    void (async () => {
      const top = (await dbListenByRef('music')).sort((a, b) => b.ms - a.ms)
      const out: { track: Track; lines: string[] }[] = []
      for (const r of top) {
        const track = byId.get(Number(r.ref))
        const lyrics = track ? await dbGetLyrics(track.id) : null
        const lines = (lyrics?.plain ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
        if (track && lines.length > 1) out.push({ track, lines: lines.slice(0, 24) })
        if (out.length === 5) break
      }
      if (alive) setSongs(out)
    })().catch(() => {})
    return () => {
      alive = false
    }
  }, [byId])
  const song = songs.length ? songs[pick % songs.length] : null
  const lines = useMemo(() => song?.lines ?? LINES, [song])
  const playingThis = !!song && current?.id === song.track.id && isPlaying

  useEffect(() => {
    const id = setInterval(() => setN((v) => v + 1), 2600)
    return () => clearInterval(id)
  }, [])

  const look = resolveLook(settings, 'pop', 110)
  const primeLyric = settings.primeFx === 'auto' ? (look.lyricFx === 'none' ? 'electric' : look.lyricFx) : settings.primeFx
  const cover = star ? (settings.primeAlbum === 'auto' ? 'pulse' : settings.primeAlbum) : settings.coverFx
  const accent = settings.accentColor || (THEMES.find((t) => t.id === settings.theme)?.swatch[1] ?? '#f2a93b')

  return (
    <div className="look-live-wrap">
      <div className={`now look-live cfx-${cover}${star ? ' prime-on' : ''}`}>
        <ParticleField enabled={settings.particles && settings.saver < 3} tint={accent} effects={look.fx} />
        <button className="cover-btn" aria-label="Cambiar canción de ejemplo" onClick={() => setPick(pick + 1)}>
          {song ? <Cover track={song.track} size={72} /> : <div className="cover look-cover">♪</div>}
        </button>
        {song && (
          <button
            className="look-play"
            aria-label={playingThis ? 'Pausar' : 'Escuchar'}
            onClick={() => void (current?.id === song.track.id ? toggle() : playQueue([song.track], 0, false))}
          >
            {playingThis ? '❚❚' : '▶'}
          </button>
        )}
        <div className={`lyrics-panel style-${look.style} font-${look.font} anim-${look.anim} lfx-${look.lyricFx}${star ? ` pfx-${primeLyric}` : ''}`}>
          <p key={n} className="lyric-line on">
            <span className="txt">
              {look.style === 'karaoke'
                ? lines[n % lines.length].split(' ').map((w, i) => (
                    <span key={i} className="kw look-kw" style={{ animationDelay: `${i * 0.25}s` }}>
                      {w}{' '}
                    </span>
                  ))
                : lines[n % lines.length]}
            </span>
          </p>
          <p className="lyric-line">
            <span className="txt">{lines[(n + 1) % lines.length]}</span>
          </p>
        </div>
      </div>
      <button className={`chip mini${star ? ' solid' : ''}`} aria-pressed={star} onClick={() => setStar(!star)}>
        ★ Ver con modo estrella
      </button>
    </div>
  )
}
