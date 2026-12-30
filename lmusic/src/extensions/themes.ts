// Extensiones de la comunidad: por ahora, temas de color. Son solo datos (JSON), nunca código.
export interface CustomTheme {
  id: string
  name: string
  colors: Record<string, string>
}

export const COLOR_KEYS = ['bg', 'panel', 'raise', 'line', 'text', 'muted', 'accent', 'accent-ink', 'good'] as const
const HEX = /^#[0-9a-f]{6}$/i

export function readTheme(data: unknown): CustomTheme {
  const d = data as { type?: unknown; name?: unknown; colors?: Record<string, unknown> } | null
  if (!d || d.type !== 'theme' || typeof d.name !== 'string' || !d.name.trim() || !d.colors) {
    throw new Error('No es un tema de LMusic.')
  }
  const colors: Record<string, string> = {}
  for (const k of COLOR_KEYS) {
    const v = d.colors[k]
    if (typeof v !== 'string' || !HEX.test(v)) throw new Error(`Falta el color "${k}" (formato #rrggbb).`)
    colors[k] = v
  }
  const name = d.name.trim().slice(0, 40)
  return { id: `x:${name.toLowerCase()}`, name, colors }
}

export function parseThemes(raw: string): CustomTheme[] {
  try {
    const list: unknown = JSON.parse(raw || '[]')
    if (!Array.isArray(list)) return []
    return list.flatMap((t: CustomTheme) => {
      try {
        return [readTheme({ type: 'theme', name: t.name, colors: t.colors })]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

/** Variables CSS que hay que poner para un tema instalado. */
export function themeVars(t: CustomTheme): Record<string, string> {
  const n = parseInt(t.colors.bg.slice(1), 16)
  const vars: Record<string, string> = { '--bg-rgb': `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}` }
  for (const k of COLOR_KEYS) vars[`--${k}`] = t.colors[k]
  return vars
}
