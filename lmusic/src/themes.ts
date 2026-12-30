export interface ThemeInfo {
  id: string
  name: string
  swatch: [string, string]
}

/** Los colores de cada tema están en index.css ([data-theme="…"]). */
export const THEMES: ThemeInfo[] = [
  { id: 'valvula', name: 'Válvula', swatch: ['#141316', '#f2a93b'] },
  { id: 'medianoche', name: 'Medianoche', swatch: ['#0d1117', '#5aa9ff'] },
  { id: 'neon', name: 'Neón', swatch: ['#0f0a14', '#ff4fa3'] },
  { id: 'bosque', name: 'Bosque', swatch: ['#0e1410', '#9be15d'] },
  { id: 'luz', name: 'Luz', swatch: ['#f6f2ea', '#c26a00'] },
]

export const AUTO_OPTION = { id: 'auto', name: 'Automático (según el género)' }

export const LYRIC_STYLES: { id: string; name: string; hint: string }[] = [
  { id: 'classic', name: 'Clásico', hint: 'La letra se desplaza y la línea activa crece y brilla.' },
  { id: 'cinema', name: 'Cine', hint: 'Una línea grande al centro que aparece con efecto cinematográfico.' },
  { id: 'karaoke', name: 'Karaoke', hint: 'La línea activa se va llenando de color mientras suena.' },
  { id: 'bubble', name: 'Burbuja', hint: 'La línea activa queda dentro de una píldora de color.' },
  { id: 'outline', name: 'Contorno', hint: 'Letras huecas con borde de color.' },
  { id: 'shadow', name: 'Retro', hint: 'Letra con sombra doble, como un cartel antiguo.' },
  { id: 'epic', name: 'Épico', hint: 'Como Cine, pero late al ritmo de la canción.' },
  { id: 'text', name: 'Solo texto', hint: 'Sin animaciones: solo se resalta la línea activa.' },
]

export const LYRIC_FONTS: { id: string; name: string; family: string }[] = [
  { id: 'system', name: 'Normal', family: 'inherit' },
  { id: 'cinzel', name: 'Épica (Cinzel)', family: "'Cinzel', serif" },
  { id: 'metal', name: 'Metal', family: "'Metal Mania', cursive" },
  { id: 'orbitron', name: 'Futurista (Orbitron)', family: "'Orbitron', sans-serif" },
  { id: 'marker', name: 'Grafiti (marcador)', family: "'Permanent Marker', cursive" },
  { id: 'bebas', name: 'Impacto (Bebas Neue)', family: "'Bebas Neue', sans-serif" },
  { id: 'pacifico', name: 'Cursiva (Pacifico)', family: "'Pacifico', cursive" },
  { id: 'typewriter', name: 'Máquina de escribir', family: "'Special Elite', monospace" },
]

export const LYRIC_ANIMS: { id: string; name: string }[] = [
  { id: 'none', name: 'Ninguno' },
  { id: 'fade', name: 'Aparecer' },
  { id: 'rise', name: 'Subir' },
  { id: 'zoom', name: 'Zoom' },
  { id: 'wipe', name: 'Barrido (máquina de escribir)' },
  { id: 'glitch', name: 'Glitch' },
  { id: 'beat', name: 'Al ritmo' },
  { id: 'bounce', name: 'Rebote' },
  { id: 'flip', name: 'Giro 3D' },
  { id: 'slide', name: 'Deslizar' },
  { id: 'stamp', name: 'Sello (golpe)' },
  { id: 'flicker', name: 'Parpadeo eléctrico' },
  { id: 'drop', name: 'Caída' },
]

export const LYRIC_FX: { id: string; name: string; glyph: string }[] = [
  { id: 'none', name: 'Ninguno', glyph: 'M12 20a8 8 0 100-16 8 8 0 000 16z' },
  { id: 'electric', name: 'Electricidad', glyph: 'M13 3L5 14h6l-1 7 9-12h-6z' },
  { id: 'shock', name: 'Electrochoque', glyph: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4' },
  { id: 'outlaw', name: 'Forajido', glyph: 'M3 16c3 3 15 3 18 0M7 16l1-8c2-2 6-2 8 0l1 8' },
  { id: 'blood', name: 'Sangre', glyph: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z' },
  { id: 'fire', name: 'Fuego', glyph: 'M12 3c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-6 2 1 3 2 3 4 2-2 2-6 1-10z' },
  { id: 'ice', name: 'Hielo', glyph: 'M12 3v18M4 7l16 10M20 7L4 17' },
  { id: 'neon', name: 'Neón', glyph: 'M9 18h6M10 21h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z' },
  { id: 'glitch', name: 'Glitch', glyph: 'M4 6h10M9 10h11M4 14h8M11 18h9' },
  { id: 'gold', name: 'Oro', glyph: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z' },
]

export const PRIME_ALBUM: { id: string; name: string }[] = [
  { id: 'pulse', name: 'Latido' },
  { id: 'bounce', name: 'Rebote' },
  { id: 'rainbow', name: 'Arcoíris' },
  { id: 'glitch', name: 'Glitch' },
  { id: 'shock', name: 'Electrochoque' },
]

/** Efecto de la portada que se puede dejar puesto siempre (no solo en momentos prime). */
export const COVER_FX: { id: string; name: string }[] = [
  { id: 'none', name: 'Ninguno' },
  { id: 'pulse', name: 'Latido' },
  { id: 'bounce', name: 'Rebote' },
  { id: 'rainbow', name: 'Arcoíris' },
  { id: 'glitch', name: 'Glitch' },
  { id: 'shock', name: 'Electrochoque' },
]

/** Colores de acento a elegir (además del selector libre). */
export const ACCENTS = [
  '#f2a93b', '#ff6b35', '#ff3b5c', '#ff4fa3', '#c15bff', '#7a6bff', '#5aa9ff', '#2ec4ff',
  '#1de2c1', '#4cd964', '#9be15d', '#e6e34a', '#ffffff', '#b0b6c3',
]
