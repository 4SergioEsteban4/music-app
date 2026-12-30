import { createContext, useContext } from 'react'
import type { ComponentProps } from 'react'
import { Section } from './ui'

export const SettingsPage = createContext('')

const PAGES = [
  { id: 'profile', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6', name: 'Perfil', desc: 'Tus horas y canciones más escuchadas' },
  { id: 'look', icon: 'M12 3a9 9 0 100 18c2 0 1-3 3-3h3c4 0 3-15-6-15zM7.5 11h.01M10 7h.01M15 7h.01', name: 'Apariencia', desc: 'Temas, letra y animaciones' },
  { id: 'learn', icon: 'M4 5a3 3 0 013-2h13v16H7a3 3 0 00-3 2zM4 5v16', name: 'Aprendizaje', desc: 'Palabras, idiomas e IA' },
  { id: 'library', icon: 'M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zM20 16a3 3 0 11-3-3 3 3 0 013 3z', name: 'Biblioteca', desc: 'Ordenar, ocultar y guardar archivos' },
  { id: 'app', icon: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6', name: 'App', desc: 'Rendimiento y respaldo' },
  { id: 'tutorial', icon: 'M12 21a9 9 0 100-18 9 9 0 000 18zM10 8l6 4-6 4z', name: 'Tutorial', desc: 'Aprende a usar la app en un minuto' },
  { id: 'about', icon: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7h.01', name: 'Acerca de', desc: 'El proyecto y cómo funciona' },
]

const PAGE_OF: Record<string, string> = {
  'Analizar y ordenar mi biblioteca': 'library',
  'Canciones ocultas': 'library',
  'Mi perfil': 'profile',
  Apariencia: 'look',
  'Letra y efectos': 'look',
  'Modo aprendizaje': 'learn',
  'IA (opcional)': 'learn',
  'Modo ahorro de RAM': 'app',
  'Respaldo de la configuración': 'app',
}

export const pageName = (id: string) => PAGES.find((p) => p.id === id)?.name ?? 'Ajustes'

export function PageSection(props: ComponentProps<typeof Section>) {
  return (PAGE_OF[String(props.title)] ?? 'app') === useContext(SettingsPage) ? <Section {...props} /> : null
}

export function SettingsCards({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div className="set-cards">
      {PAGES.map((p, i) => (
        <button key={p.id} className="set-card" style={{ animationDelay: `${i * 0.05}s` }} onClick={() => onOpen(p.id)}>
          <svg className="set-ico" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={p.icon} />
          </svg>
          <strong>{p.name}</strong>
          <small className="muted">{p.desc}</small>
        </button>
      ))}
    </div>
  )
}

export function About() {
  return (
    <div className="about">
      <h2>Acerca de</h2>
      <p>LMusic es un proyecto de un desarrollador independiente, creado para convertir la música que ya escuchas en una forma de aprender idiomas. Es de código abierto y las contribuciones son bienvenidas.</p>
      <h2>Cómo funciona</h2>
      <ol>
        <li>Lee la música que tienes en el teléfono.</li>
        <li>En Letra puedes seguir la canción y tocar una palabra para ver su significado.</li>
        <li>Las palabras que guardas aparecen en Palabras, agrupadas en mazos.</li>
        <li>El repaso te las muestra cada cierto tiempo para que no las olvides.</li>
        <li>La IA es opcional y se activa en Aprendizaje.</li>
      </ol>
    </div>
  )
}
