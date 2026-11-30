import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { contrast, over, parseColor, tokenOf } from './colors'

// The test config switches CSS processing off, which also empties a ?raw import of a
// stylesheet, so the files are read from disk.
// The test run starts in web/, as pnpm does for the test script.
const devCss = readFileSync(resolve('src/styles/dev.css'), 'utf8')
const vtechCss = readFileSync(resolve('src/styles/vtech.css'), 'utf8')
const profileCss = readFileSync(resolve('src/styles/profile.css'), 'utf8')

const AA = 4.5

describe.each([
  {
    name: 'vtech',
    css: vtechCss,
    prefix: '--vt-',
    bg: 'bg',
    surfaces: ['bg', 'panel', 'panel-hover', 'tile'],
    texts: ['text', 'muted', 'faint', 'cyan', 'violet'],
  },
  {
    name: 'dev',
    css: devCss,
    prefix: '--dv-',
    bg: 'bg',
    surfaces: ['bg', 'panel', 'panel-hover', 'tile'],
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
  { name: 'shared skeleton', css: profileCss },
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

  it('stops every transition in the reduced motion block', () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const at = code.indexOf('@media (prefers-reduced-motion: reduce)')
    const rest = code.slice(0, at)
    const block = code.slice(at)
    // The hover and focus states are not part of the match: a block rule for the resting
    // element also covers them, and a rule for the hover state alone would leave the resting
    // transition running.
    const plain = (sel: string) => sel.replace(/:(hover|focus-visible)/g, '').trim()
    const transitioned = [...rest.matchAll(/([^{}]+)\{[^{}]*\btransition\s*:[^;{}]*;/g)]
      .flatMap((m) => (m[1] ?? '').split(','))
      .map(plain)
      .filter((sel) => sel !== '')
    expect(transitioned.length).toBeGreaterThan(0)
    const stopped = new Set(
      [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => /\btransition\s*:\s*none\b/.test(m[2] ?? ''))
        .flatMap((m) => (m[1] ?? '').split(','))
        .map(plain),
    )
    for (const selector of transitioned) {
      expect(stopped.has(selector), `${selector} keeps its transition`).toBe(true)
    }
  })
})

describe('the shared skeleton styles', () => {
  const stripped = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
  const all = [profileCss, vtechCss, devCss].map(stripped)

  it('has no counter and no generated content in front of a link', () => {
    for (const css of all) {
      expect(css).not.toMatch(/counter-(increment|reset|set)|\bcounters?\(/)
      // The only generated content is the empty cone of a beam.
      for (const m of css.matchAll(/(?<![\w-])content\s*:\s*([^;]+);/g)) {
        expect(m[1]?.trim()).toBe("''")
      }
    }
  })

  it('has no native list numbering', () => {
    for (const css of all) {
      // A native numbered list, ol or list-style: decimal, counts without a counter property.
      for (const m of css.matchAll(/(?<![\w-])list-style(?:-type)?\s*:\s*([^;]+);/g)) {
        expect(m[1]?.trim(), 'list-style').toBe('none')
      }
    }
  })

  it('has no colour of its own, so light and dark come from the profile palettes', () => {
    expect(stripped(profileCss)).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|light-dark\(/i)
  })

  it.each([
    { name: 'vtech', css: vtechCss },
    { name: 'dev', css: devCss },
  ])('gets every colour role it uses from the $name palette', ({ css }) => {
    const used = new Set(
      [...stripped(profileCss).matchAll(/var\((--pf-[a-z-]+)/g)].map((m) => m[1]),
    )
    expect(used.size).toBeGreaterThan(0)
    // Roles with a fallback in profile.css are optional details of a profile.
    const optional = new Set(['--pf-hover-shadow', '--pf-handle-font', '--pf-subtitle-tracking'])
    for (const role of used) {
      if (optional.has(role)) continue
      // The skeleton sets the easing itself.
      if (new RegExp(`${role}:`).test(stripped(profileCss))) continue
      expect(stripped(css), `${role} is not set`).toMatch(new RegExp(`${role}:\\s*var\\(`))
    }
  })
})
