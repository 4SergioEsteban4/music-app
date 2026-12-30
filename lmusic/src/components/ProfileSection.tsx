import { useEffect, useMemo, useState } from 'react'
import { useLibrary } from '../state/library'
import { dayKey, flushListen } from '../stats/listen'
import { dbListenByRef, dbListenTotals } from '../db/db'
import { albumOf, artistOf } from '../utils'
import type { Track } from '../types'

const hours = (ms: number) => {
  const h = ms / 3600000
  if (h >= 10) return `${Math.round(h)} h`
  if (h >= 1) return `${h.toFixed(1)} h`
  return `${Math.round(ms / 60000)} min`
}

interface Tot {
  total: number
  week: number
  today: number
}
const ZERO: Tot = { total: 0, week: 0, today: 0 }

function top(tracks: Track[], keyOf: (t: Track) => string, ms: Map<number, number>, limit = 5) {
  const m = new Map<string, { plays: number; ms: number }>()
  for (const t of tracks) {
    const k = keyOf(t)
    if (!k) continue
    const e = m.get(k) ?? { plays: 0, ms: 0 }
    e.plays += t.playCount
    e.ms += ms.get(t.id) ?? 0
    m.set(k, e)
  }
  return [...m]
    .filter(([, v]) => v.plays > 0)
    .sort((a, b) => b[1].plays - a[1].plays || b[1].ms - a[1].ms)
    .slice(0, limit)
}

/** Resumen de lo que escuchas: horas de música, radio y videos, reproducciones y tus más escuchados. */
export function ProfileSection() {
  const { tracks } = useLibrary()
  const [tot, setTot] = useState<Record<string, Tot>>({})
  const [ms, setMs] = useState<Map<number, number>>(new Map())

  useEffect(() => {
    let alive = true
    void (async () => {
      await flushListen()
      const now = new Date()
      const [t, r] = await Promise.all([dbListenTotals(dayKey(new Date(now.getTime() - 6 * 86400000)), dayKey(now)), dbListenByRef('music')])
      if (!alive) return
      setTot(Object.fromEntries(t.map((x) => [x.kind, { total: x.total, week: x.week, today: x.today }])))
      setMs(new Map(r.map((x) => [Number(x.ref), x.ms])))
    })()
    return () => {
      alive = false
    }
  }, [tracks.length])

  const music = tot.music ?? ZERO
  const radio = tot.radio ?? ZERO
  const video = tot.video ?? ZERO
  const plays = useMemo(() => tracks.reduce((a, t) => a + t.playCount, 0), [tracks])
  const songs = useMemo(() => [...tracks].filter((t) => t.playCount > 0).sort((a, b) => b.playCount - a.playCount).slice(0, 5), [tracks])
  const artists = useMemo(() => top(tracks, artistOf, ms), [tracks, ms])
  const albums = useMemo(() => top(tracks, albumOf, ms), [tracks, ms])

  return (
    <>
      <div className="profile-grid">
        <div className="profile-card">
          <strong>{hours(music.total)}</strong>
          <small>Música escuchada</small>
        </div>
        <div className="profile-card">
          <strong>{hours(music.week)}</strong>
          <small>Últimos 7 días</small>
        </div>
        <div className="profile-card">
          <strong>{plays}</strong>
          <small>Reproducciones</small>
        </div>
        <div className="profile-card">
          <strong>{tracks.length}</strong>
          <small>Canciones</small>
        </div>
        <div className="profile-card">
          <strong>{hours(video.total)}</strong>
          <small>Videos</small>
        </div>
        <div className="profile-card">
          <strong>{hours(radio.total)}</strong>
          <small>Radio</small>
        </div>
      </div>
      <p className="muted small">
        Las horas se cuentan desde que se instaló esta versión. Videos y radio aparecerán cuando esas funciones estén listas.
      </p>

      <h3 className="sub">Canciones más escuchadas</h3>
      {songs.length === 0 && <p className="muted">Aún no hay datos.</p>}
      {songs.map((t, i) => (
        <div key={t.id} className="top-row">
          <span className="top-n">{i + 1}</span>
          <span className="row-text">
            <span className="row-title">{t.title}</span>
            <span className="row-sub">{artistOf(t)}</span>
          </span>
          <span className="top-count">{t.playCount}×</span>
        </div>
      ))}

      <h3 className="sub">Artistas más escuchados</h3>
      {artists.map(([name, v], i) => (
        <div key={name} className="top-row">
          <span className="top-n">{i + 1}</span>
          <span className="row-text">
            <span className="row-title">{name}</span>
            {v.ms > 0 && <span className="row-sub">{hours(v.ms)} escuchadas</span>}
          </span>
          <span className="top-count">{v.plays}×</span>
        </div>
      ))}

      <h3 className="sub">Álbumes más escuchados</h3>
      {albums.map(([name, v], i) => (
        <div key={name} className="top-row">
          <span className="top-n">{i + 1}</span>
          <span className="row-text">
            <span className="row-title">{name}</span>
            {v.ms > 0 && <span className="row-sub">{hours(v.ms)} escuchadas</span>}
          </span>
          <span className="top-count">{v.plays}×</span>
        </div>
      ))}
    </>
  )
}
