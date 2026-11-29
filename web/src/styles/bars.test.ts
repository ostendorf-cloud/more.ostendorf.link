import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import type { Component } from 'vue'
import { describe, expect, it } from 'vitest'

import DevPage from '@/pages/DevPage.vue'
import VtechPage from '@/pages/VtechPage.vue'
import { siteMessages } from '@/lib/texts'

import { contrast, hueAndChroma, over, parseColor, tokenOf, type Mode, type Rgb } from './colors'

// The header and the footer are govue's. The profile files map the shared role tokens to the
// colours of the profile, in a block per profile. These tests read those blocks and the shared
// theme from disk, because the test config switches CSS processing off. The test run starts in
// web/, as pnpm does for the test script.
const linkCss = readFileSync(resolve('src/theme/link.css'), 'utf8')
const switchCss = readFileSync(resolve('src/styles/profile-switch.css'), 'utf8')

const profiles = [
  {
    name: 'vtech',
    page: VtechPage,
    css: readFileSync(resolve('src/styles/vtech.css'), 'utf8'),
    root: 'vt-root',
    prefix: '--vt-',
  },
  {
    name: 'dev',
    page: DevPage,
    css: readFileSync(resolve('src/styles/dev.css'), 'utf8'),
    root: 'dv-root',
    prefix: '--dv-',
  },
] as const

const modes: Mode[] = ['light', 'dark']

/** Every role a bar uses, with the file's own mapping checked below. */
const BAR_ROLES = [
  'header-bg',
  'header-border',
  'surface',
  'surface-hover',
  'bg-subtle',
  'border',
  'border-strong',
  'text',
  'text-muted',
  'accent-text',
  'accent-strong',
  'accent-on',
  'accent-subtle',
  'focus',
] as const

type Role = (typeof BAR_ROLES)[number]

function roleBlock(css: string, root: string): string {
  const block = new RegExp(`:root\\[data-theme\\]:has\\(\\.${root}\\)\\s*\\{([^}]*)\\}`).exec(css)
  if (!block?.[1]) throw new Error(`no bar block for .${root}`)
  return block[1]
}

function role(css: string, name: string, mode: Mode): string {
  return tokenOf(css, `--color-${name}`, mode)
}

/** A role as an opaque colour on the ground of its bar, alpha laid over the page background. */
function opaque(css: string, name: string, mode: Mode, ground: Rgb): Rgb {
  return over(parseColor(role(css, name, mode)), ground)
}

describe.each(profiles)('the $name bars', ({ css, root, prefix }) => {
  it('maps every role a bar uses, and nothing from the danger family', () => {
    const block = roleBlock(css, root)
    for (const name of BAR_ROLES) {
      expect(block, `--color-${name}`).toMatch(new RegExp(`--color-${name}:\\s*var\\(${prefix}`))
    }
    expect(block).not.toMatch(/danger/)
  })

  it.each(modes)('takes the background and the border of the page in %s', (mode) => {
    const page = tokenOf(css, `${prefix}bg`, mode)
    expect(role(css, 'header-bg', mode)).toBe(page)
    expect(role(css, 'surface', mode)).toBe(page)
    const border = tokenOf(css, `${prefix}border`, mode)
    expect(role(css, 'header-border', mode)).toBe(border)
    expect(role(css, 'border', mode)).toBe(border)
  })

  it.each(modes)('takes the text colour of the page in %s', (mode) => {
    expect(role(css, 'text', mode)).toBe(tokenOf(css, `${prefix}text`, mode))
    expect(role(css, 'text-muted', mode)).toBe(tokenOf(css, `${prefix}muted`, mode))
  })

  it.each(modes)('separates the bars from the page by a border, not a hue, in %s', (mode) => {
    const ground = parseColor(role(css, 'surface', mode)).rgb
    const border = opaque(css, 'border', mode, ground)
    expect(contrast(border, ground)).toBeGreaterThanOrEqual(1.1)
    // The same hue family: the border is the page's own ink, so no new hue appears.
    expect(hueAndChroma(border).chroma).toBeLessThan(0.2)
  })

  it.each(modes)('keeps the text of the bars at AA and the outlines at 3:1 in %s', (mode) => {
    const ground = parseColor(role(css, 'surface', mode)).rgb
    const rgb = (name: Role) => opaque(css, name, mode, ground)
    const text: Array<[Role, Role]> = [
      // The brand, the footer note, the theme switch, the profile switch, the language links.
      ['text', 'surface'],
      ['text-muted', 'surface'],
      ['accent-text', 'surface'],
      ['text', 'surface-hover'],
      ['text', 'bg-subtle'],
      ['accent-text', 'accent-subtle'],
      ['accent-on', 'accent-strong'],
    ]
    for (const [fg, bg] of text) {
      expect(contrast(rgb(fg), rgb(bg)), `${fg} on ${bg} in ${mode}`).toBeGreaterThanOrEqual(4.5)
    }
    for (const fg of ['border-strong', 'focus'] as const) {
      expect(
        contrast(rgb(fg), rgb('surface')),
        `${fg} on surface in ${mode}`,
      ).toBeGreaterThanOrEqual(3)
      expect(
        contrast(rgb(fg), rgb('surface-hover')),
        `${fg} on the track in ${mode}`,
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(modes)('uses no colour of the shared accent or danger roles in %s', (mode) => {
    const excluded = new Map<string, string>()
    for (const [, name] of linkCss.matchAll(/--color-((?:accent|danger)[a-z-]*|focus):/g)) {
      if (name === undefined) continue
      excluded.set(tokenOf(linkCss, `--color-${name}`, mode).toLowerCase(), name)
    }
    expect(excluded.size).toBeGreaterThan(10)
    for (const name of BAR_ROLES) {
      const value = role(css, name, mode).toLowerCase()
      expect(
        excluded.get(value),
        `--color-${name} equals the shared --color-${excluded.get(value)}`,
      ).toBeUndefined()
    }
  })

  it.each(modes)('has no violet, pink or red among its saturated colours in %s', (mode) => {
    const ground = parseColor(role(css, 'surface', mode)).rgb
    for (const name of BAR_ROLES) {
      const { hue, chroma } = hueAndChroma(opaque(css, name, mode, ground))
      if (chroma < 0.2) continue
      const inRange = hue >= 250 || hue <= 15
      expect(inRange, `--color-${name} has hue ${hue.toFixed(0)}`).toBe(false)
    }
  })
})

describe('the bars of the two profiles', () => {
  it.each(modes)('differ in the background in %s', (mode) => {
    const [vtech, dev] = profiles.map((p) => role(p.css, 'header-bg', mode))
    expect(vtech).not.toBe(dev)
  })
})

describe('the shared theme', () => {
  // The check above is only as good as its list. The roles a govue bar uses come from the
  // rendered markup, so a govue release that gives the footer a danger or a new accent role
  // fails here instead of showing up in a browser.
  const roleNames = new Set([...linkCss.matchAll(/--color-([a-z-]+):/g)].map((m) => m[1]))
  const utility =
    /^(?:[a-z-]+:)*(?:bg|text|border|ring|outline|fill|stroke|decoration|divide|from|via|to)-(.+)$/

  function renderPage(page: Component) {
    return render(page, {
      global: {
        plugins: [
          createGovueI18n({
            locale: 'en',
            formality: 'formal',
            storage: { kind: 'cookie' },
            messages: siteMessages,
          }),
        ],
      },
    })
  }

  function rolesIn(element: Element): Set<string> {
    const found = new Set<string>()
    for (const el of [element, ...element.querySelectorAll('*')]) {
      for (const cls of (el.getAttribute('class') ?? '').split(/\s+/)) {
        const name = utility.exec(cls)?.[1]
        if (name !== undefined && roleNames.has(name)) found.add(name)
      }
    }
    return found
  }

  it.each(profiles)('maps every role the $name header and footer use', ({ page, css, root }) => {
    const { container } = renderPage(page)
    const used = new Set<string>()
    for (const bar of [container.querySelector('header'), container.querySelector('footer')]) {
      expect(bar).not.toBeNull()
      for (const name of rolesIn(bar as Element)) used.add(name)
    }
    expect(used.size).toBeGreaterThan(8)
    const block = roleBlock(css, root)
    for (const name of used) {
      expect(name, 'a danger role reaches a bar').not.toMatch(/danger/)
      expect(block, `--color-${name} is used by a bar but not mapped`).toContain(`--color-${name}:`)
    }
  })
})

describe('the profile switch motion', () => {
  const code = switchCss.replace(/\/\*[\s\S]*?\*\//g, '')

  it('has a reduced motion block', () => {
    expect(code).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('stops every transition in the reduced motion block', () => {
    const at = code.indexOf('@media (prefers-reduced-motion: reduce)')
    const rest = code.slice(0, at)
    const block = code.slice(at)
    const moving = [...rest.matchAll(/([^{}]+)\{[^{}]*\btransition\s*:[^;{}]*;/g)]
      .flatMap((m) => (m[1] ?? '').split(','))
      .map((sel) => sel.trim())
      .filter((sel) => sel !== '')
    expect(moving.length).toBeGreaterThan(0)
    for (const selector of moving) {
      const subject = /\.[a-z][a-z0-9-]*/.exec(selector)?.[0]
      expect(subject, selector).toBeDefined()
      expect(block, `${selector} is not stopped`).toContain(subject)
    }
    expect(block).toMatch(/transition:\s*none/)
  })
})
