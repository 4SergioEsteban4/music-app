// Fondos incluidos en la app: son dibujos SVG, no ocupan casi nada.
const make = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 780" preserveAspectRatio="xMidYMid slice"><rect width="360" height="780" fill="#101218"/>${body}</svg>`)}`

const grid = (draw: (x: number, y: number, i: number) => string) =>
  Array.from({ length: 6 * 13 }, (_, i) => draw((i % 6) * 60, Math.floor(i / 6) * 60, i)).join('')

const pick = (colors: string[], i: number) => colors[(i * 7 + Math.floor(i / 6) * 3) % colors.length]

export const MOSAICS = [
  { name: 'Atardecer', src: make(grid((x, y, i) => `<rect x="${x}" y="${y}" width="58" height="58" rx="10" fill="${pick(['#3b1f4a', '#7a2e4d', '#b5523b', '#2a1b3d'], i)}"/>`)) },
  { name: 'Océano', src: make(grid((x, y, i) => `<circle cx="${x + 30}" cy="${y + 30}" r="28" fill="${pick(['#0f3b52', '#14606e', '#1f8a8a', '#0b2638'], i)}"/>`)) },
  { name: 'Bosque', src: make(grid((x, y, i) => `<path d="M${x} ${y + 60}L${x + 30} ${y}L${x + 60} ${y + 60}Z" fill="${pick(['#1d3b2a', '#2f5d3a', '#4a7c4e', '#14291f'], i)}"/>`)) },
  { name: 'Ondas', src: make(grid((x, y, i) => `<path d="M${x} ${y}h60v60A60 60 0 0 1 ${x} ${y}Z" fill="${pick(['#26215c', '#534ab7', '#185fa5', '#3c3489'], i)}"/>`)) },
]
