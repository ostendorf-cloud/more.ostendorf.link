// Colour helpers of the style tests. They read the stylesheets as text, because the test
// config switches CSS processing off, and calculate WCAG contrast from the values written there.

export type Rgb = [number, number, number]
export type Mode = 'light' | 'dark'
export interface Color {
  rgb: Rgb
  alpha: number
}

/** A colour as written in the files: a hex value or rgb(r g b / a). */
export function parseColor(value: string): Color {
  const v = value.trim()
  const hex = /^#([0-9a-f]{6})$/i.exec(v)
  if (hex?.[1]) {
    const n = parseInt(hex[1], 16)
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 }
  }
  const fn = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(v)
  if (fn) return { rgb: [Number(fn[1]), Number(fn[2]), Number(fn[3])], alpha: Number(fn[4] ?? 1) }
  throw new Error(`unsupported colour ${value}`)
}

/** The raw value of a custom property, up to the semicolon. */
export function rawToken(css: string, name: string): string {
  const line = new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`).exec(css)?.[1]
  if (line === undefined) throw new Error(`no ${name}`)
  return line.trim()
}

/**
 * The value of a custom property for one mode: a light-dark() pair or one plain colour. A
 * reference to another property, var(--name), is followed within the same stylesheet.
 */
export function tokenOf(css: string, name: string, mode: Mode): string {
  const raw = rawToken(css, name)
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(raw)
  if (ref?.[1]) return tokenOf(css, ref[1], mode)
  const pair = /^light-dark\(\s*(.+?)\s*,\s*(#[0-9a-f]{6}|rgb\([^)]*\))\s*\)$/i.exec(raw)
  if (!pair) return raw
  return (mode === 'light' ? pair[1] : pair[2]) ?? ''
}

/** Lays a colour with alpha over an opaque ground. */
export function over(fg: Color, bg: Rgb): Rgb {
  return fg.rgb.map((c, i) => c * fg.alpha + (bg[i] ?? 0) * (1 - fg.alpha)) as Rgb
}

export function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** The hue in degrees and the chroma (largest minus smallest channel, 0 to 1) of a colour. */
export function hueAndChroma([r, g, b]: Rgb): { hue: number; chroma: number } {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return { hue: 0, chroma: 0 }
  let hue: number
  if (max === r) hue = ((g - b) / d) % 6
  else if (max === g) hue = (b - r) / d + 2
  else hue = (r - g) / d + 4
  return { hue: (hue * 60 + 360) % 360, chroma: d / 255 }
}
