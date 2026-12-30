import { useEffect, useState } from 'react'
import { useSettings } from '../state/settings'
import { resolveLook } from '../visual/look'
import { THEMES } from '../themes'
import { ParticleField } from './ParticleField'

const LINES = ['Every song tells a story', 'Dancing under neon lights', 'I will never let you go']

export function LookPreview() {
  const { settings } = useSettings()
  const [star, setStar] = useState(false)
  const [n, setN] = useState(0)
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
        <div className="cover-btn">
          <div className="cover look-cover">♪</div>
        </div>
        <div className={`lyrics-panel style-${look.style} font-${look.font} anim-${look.anim} lfx-${look.lyricFx}${star ? ` pfx-${primeLyric}` : ''}`}>
          <p key={n} className="lyric-line on">
            <span className="txt">{LINES[n % LINES.length]}</span>
          </p>
          <p className="lyric-line">
            <span className="txt">{LINES[(n + 1) % LINES.length]}</span>
          </p>
        </div>
      </div>
      <button className={`chip mini${star ? ' solid' : ''}`} aria-pressed={star} onClick={() => setStar(!star)}>
        ★ Ver con modo estrella
      </button>
    </div>
  )
}
