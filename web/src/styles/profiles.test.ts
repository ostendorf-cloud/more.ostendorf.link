import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

// The test config switches CSS processing off, which also empties a ?raw import of a
// stylesheet, so the files are read from disk.
// The test run starts in web/, as pnpm does for the test script.
const devCss = readFileSync(resolve('src/styles/dev.css'), 'utf8')
const vtechCss = readFileSync(resolve('src/styles/vtech.css'), 'utf8')

type Rgb = [number, number, number]
type Mode = 'light' | 'dark'

/** A colour as written in the files: a hex value or rgb(r g b / a). */
function parseColor(value: string): { rgb: Rgb; alpha: number } {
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

/** The value of a custom property for one mode, a light-dark() pair or one plain colour. */
function tokenOf(css: string, name: string, mode: Mode): string {
  const line = new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1]
  if (line === undefined) throw new Error(`no ${name}`)
  const pair = /^light-dark\(\s*(.+?)\s*,\s*(#[0-9a-f]{6}|rgb\([^)]*\))\s*\)$/i.exec(line.trim())
  if (!pair) return line.trim()
  return (mode === 'light' ? pair[1] : pair[2]) ?? ''
}

function over(fg: { rgb: Rgb; alpha: number }, bg: Rgb): Rgb {
  return fg.rgb.map((c, i) => c * fg.alpha + (bg[i] ?? 0) * (1 - fg.alpha)) as Rgb
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const AA = 4.5

describe.each([
  {
    name: 'vtech',
    css: vtechCss,
    prefix: '--vt-',
    bg: 'bg',
    surfaces: ['bg', 'panel', 'panel-hover'],
    texts: ['text', 'muted', 'faint', 'cyan', 'violet'],
  },
  {
    name: 'dev',
    css: devCss,
    prefix: '--dv-',
    bg: 'bg',
    surfaces: ['bg', 'panel', 'panel-hover'],
    texts: ['text', 'muted', 'faint', 'accent'],
  },
])('the $name palette', ({ css, prefix, bg, surfaces, texts }) => {
  it.each(['light', 'dark'] as const)('keeps every text colour at AA in %s', (mode) => {
    const base = parseColor(tokenOf(css, `${prefix}${bg}`, mode)).rgb
    for (const surface of surfaces) {
      const ground = over(parseColor(tokenOf(css, `${prefix}${surface}`, mode)), base)
      for (const text of texts) {
        const fg = over(parseColor(tokenOf(css, `${prefix}${text}`, mode)), ground)
        expect(
          contrast(fg, ground),
          `${prefix}${text} on ${prefix}${surface} in ${mode}`,
        ).toBeGreaterThanOrEqual(AA)
      }
    }
  })
})

describe('the dark halves keep the old colours', () => {
  it('uses the old vtech stage and brand pair', () => {
    expect(tokenOf(vtechCss, '--vt-bg', 'dark')).toBe('#07060f')
    expect(tokenOf(vtechCss, '--vt-deco-cyan', 'dark')).toBe('#1ee3f5')
    expect(tokenOf(vtechCss, '--vt-deco-purple', 'dark')).toBe('#7b3cf5')
  })

  it('uses the old dev background and red for decoration', () => {
    expect(tokenOf(devCss, '--dv-bg', 'dark')).toBe('#05070d')
    expect(tokenOf(devCss, '--dv-border-hover', 'dark')).toContain('229 38 45')
  })
})

describe.each([
  { name: 'vtech', css: vtechCss },
  { name: 'dev', css: devCss },
])('the $name motion', ({ css }) => {
  it('has a reduced motion block', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('stops every animation in the reduced motion block', () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const at = code.indexOf('@media (prefers-reduced-motion: reduce)')
    const rest = code.slice(0, at)
    const block = code.slice(at)
    // Every selector that runs an animation, outside the block and outside a keyframe step.
    const animated = [...rest.matchAll(/([^{}]+)\{[^{}]*\banimation(?:-name)?\s*:[^;{}]*;/g)]
      .flatMap((m) => (m[1] ?? '').split(','))
      .map((sel) => sel.trim())
      .filter((sel) => sel !== '' && !/^(from|to|\d+%)/.test(sel))
    expect(animated.length).toBeGreaterThan(0)
    // The block writes its selectors without the pseudo classes, so compare the class of the
    // last compound part that has one. `.vt-link:hover .vt-meter span` is checked as
    // `.vt-meter`, the element that animates, not as `.vt-link`, which the block holds for
    // its transition rule.
    for (const selector of animated) {
      const subject = selector
        .split(/\s+/)
        .reverse()
        .map((part) => /\.[a-z][a-z0-9-]*/.exec(part)?.[0])
        .find((cls) => cls !== undefined)
      expect(subject, selector).toBeDefined()
      expect(block, `${selector} is not stopped`).toContain(subject)
    }
    expect(block).toMatch(/animation:\s*none/)
  })
})
