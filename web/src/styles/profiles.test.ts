import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { contrast, over, parseColor, tokenOf } from './colors'

// The test config switches CSS processing off, which also empties a ?raw import of a
// stylesheet, so the files are read from disk.
// The test run starts in web/, as pnpm does for the test script.
const devCss = readFileSync(resolve('src/styles/dev.css'), 'utf8')
const vtechCss = readFileSync(resolve('src/styles/vtech.css'), 'utf8')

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
