import { useState } from 'react'

const STEPS = [
  ['Tu música', 'En Biblioteca están tus canciones. Toca «Ver:» para cambiar cómo se muestran.'],
  ['La letra', 'Toca Letra mientras suena una canción. «Solo letra» deja la pantalla limpia.'],
  ['Aprende', 'Toca cualquier palabra para ver qué significa y guardarla.'],
  ['Repasa', 'En Palabras abre un mazo: toca para voltear, desliza a la derecha si la sabes.'],
  ['Hazla tuya', 'En Ajustes > Apariencia eliges tema, fondo y efectos. Toca la portada para animarla.'],
]

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  const last = i === STEPS.length - 1
  return (
    <div className="tuto">
      <div key={i} className="tuto-card">
        <b>{i + 1}</b>
        <h2>{STEPS[i][0]}</h2>
        <p>{STEPS[i][1]}</p>
      </div>
      <div className="tuto-dots">
        {STEPS.map((s, n) => (
          <i key={s[0]} className={n === i ? 'on' : ''} />
        ))}
      </div>
      <div className="rhythm-row end">
        {i > 0 && (
          <button className="chip" onClick={() => setI(i - 1)}>
            Atrás
          </button>
        )}
        <button className="chip solid" onClick={() => (last ? onDone() : setI(i + 1))}>
          {last ? 'Entendido' : 'Siguiente'}
        </button>
      </div>
    </div>
  )
}
