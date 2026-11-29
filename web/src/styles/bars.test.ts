import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import type { Component } from 'vue'
import { describe, expect, it } from 'vitest'

import DevPage from '@/pages/DevPage.vue'
import LegalPage from '@/pages/LegalPage.vue'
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

/** The chroma below which a colour counts as grey, on the 0 to 1 scale of hueAndChroma. */
const PALE_FLOOR = 0.03

/** The @layer rules that wrap the remap block of a root, innermost last. Empty when unlayered. */
function layersAround(css: string, root: string): string[] {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const start = code.search(new RegExp(`:root\\[data-theme\\]:has\\(\\.${root}\\)\\s*\\{`))
  if (start < 0) throw new Error(`no bar block for .${root}`)
  const open: string[] = []
  let prelude = ''
  for (const ch of code.slice(0, start)) {
    if (ch === '{') {
      open.push(prelude.trim())
      prelude = ''
    } else if (ch === '}') {
      open.pop()
      prelude = ''
    } else if (ch === ';') {
      prelude = ''
    } else {
      prelude += ch
    }
  }
  return open.filter((rule) => rule.startsWith('@layer'))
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
})

// The checks every set of bars passes: the two profiles, and the legal pages whose accent
// roles are neutral too. The legal file maps roles of the shared theme, so its text is read
// together with the theme, the first declaration winning as the remap does in the cascade.
const legalBars = {
  name: 'legal',
  css: `${readFileSync(resolve('src/styles/legal.css'), 'utf8')}\n${linkCss}`,
  root: 'lg-root',
}

describe.each([...profiles, legalBars])('the $name bars in common', ({ css, root }) => {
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
      const value = tokenOf(linkCss, `--color-${name}`, mode)
      // A white or a grey is no hue. The shared danger-on is white, and so are the neutral
      // surfaces of a bar, so only a colour with chroma is excluded.
      if (hueAndChroma(parseColor(value).rgb).chroma < PALE_FLOOR) continue
      excluded.set(value.toLowerCase(), name)
    }
    expect(excluded.size).toBeGreaterThan(5)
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

  // A pale tint is not saturated, yet a pink bar tone reads as pink. So below the saturated
  // floor, any colour that is not near grey stays out of the magenta to red range.
  it.each(modes)('has no pale pink or red tint among its bar colours in %s', (mode) => {
    const ground = parseColor(role(css, 'surface', mode)).rgb
    for (const name of BAR_ROLES) {
      const { hue, chroma } = hueAndChroma(opaque(css, name, mode, ground))
      if (chroma < PALE_FLOOR) continue
      const pink = hue >= 290 || hue <= 20
      expect(pink, `--color-${name} has hue ${hue.toFixed(0)} at chroma ${chroma.toFixed(2)}`).toBe(
        false,
      )
    }
  })

  it('keeps the remap block out of every @layer', () => {
    // A layered block loses to the unlayered shared theme, whatever its specificity.
    expect(layersAround(css, root)).toEqual([])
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

describe('the legal pages', () => {
  it.each(['imprint', 'privacy'] as const)('map every accent role the %s bars use', (page) => {
    const { container } = render(LegalPage, {
      props: { page },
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
    expect(container.querySelector('.lg-root')).not.toBeNull()
    const shared = new Set([...linkCss.matchAll(/--color-([a-z-]+):/g)].map((m) => m[1]))
    const used = new Set<string>()
    for (const bar of [container.querySelector('header'), container.querySelector('footer')]) {
      expect(bar).not.toBeNull()
      for (const el of [bar as Element, ...(bar as Element).querySelectorAll('*')]) {
        for (const cls of (el.getAttribute('class') ?? '').split(/\s+/)) {
          const name =
            /^(?:[a-z-]+:)*(?:bg|text|border|ring|outline|fill|stroke|decoration|divide)-(.+)$/.exec(
              cls,
            )?.[1]
          if (name !== undefined && shared.has(name)) used.add(name)
        }
      }
    }
    const block = roleBlock(legalBars.css, 'lg-root')
    const accents = [...used].filter((name) => /^(?:accent|danger)/.test(name) || name === 'focus')
    expect(accents.length).toBeGreaterThan(0)
    for (const name of accents) {
      expect(block, `--color-${name} is used by a bar but not made neutral`).toContain(
        `--color-${name}:`,
      )
    }
  })

  it('makes every accent role of the bars neutral', () => {
    const block = roleBlock(legalBars.css, 'lg-root')
    for (const name of ['accent-text', 'accent-strong', 'accent-on', 'accent-subtle', 'focus']) {
      expect(block, `--color-${name}`).toMatch(new RegExp(`--color-${name}:\\s*var\\(--color-`))
    }
    expect(block).not.toMatch(/danger|--color-accent:|accent-strong-hover/)
  })
})

describe('the stylesheet entry', () => {
  it('imports the profile files without a layer', () => {
    const entry = readFileSync(resolve('src/styles.css'), 'utf8')
    for (const file of ['vtech.css', 'dev.css', 'legal.css', 'profile-switch.css']) {
      const line = new RegExp(`@import\\s+['"][^'"]*${file}['"][^;]*;`).exec(entry)?.[0]
      expect(line, `${file} is imported`).toBeDefined()
      expect(line, `${file} is imported into a layer`).not.toMatch(/layer/)
    }
  })
})

describe('the profile switch width', () => {
  const code = switchCss.replace(/\/\*[\s\S]*?\*\//g, '')
  const px = (value: string) => (value.endsWith('rem') ? parseFloat(value) * 16 : parseFloat(value))

  it('can reach the width where the full names show', () => {
    // A container query measures the content box. The track is border-box, so its content box
    // is the max-width minus the padding and the border on both sides.
    const track = /\.ps\s*\{([^}]*)\}/.exec(code)?.[1] ?? ''
    const maxWidth = /max-width:\s*([\d.]+(?:rem|px))/.exec(track)?.[1]
    const padding = /padding:\s*([\d.]+(?:rem|px))\s*;/.exec(track)?.[1]
    const border = /border:\s*([\d.]+(?:rem|px))\s/.exec(track)?.[1]
    expect(track).toMatch(/container-type:\s*inline-size/)
    expect(maxWidth, 'max-width of .ps').toBeDefined()
    expect(padding, 'padding of .ps').toBeDefined()
    expect(border, 'border of .ps').toBeDefined()
    const content = px(maxWidth ?? '0') - 2 * px(padding ?? '0') - 2 * px(border ?? '0')

    const query = /@container\s*\(min-width:\s*([\d.]+(?:rem|px))\)/.exec(code)
    expect(query, 'a container query').not.toBeNull()
    const threshold = px(query?.[1] ?? '0')
    expect(
      threshold,
      'the threshold is above the content box the track can reach',
    ).toBeLessThanOrEqual(content)
    // Both names swap in the same query, or the full one would never show.
    const body = code.slice((query?.index ?? 0) + (query?.[0].length ?? 0))
    const swap = body.slice(0, body.indexOf('/* ') >= 0 ? body.indexOf('/* ') : body.length)
    expect(swap).toContain('.ps-full')
    expect(swap).toContain('.ps-short')
  })

  it('gives every option the touch height of govue controls', () => {
    const option = /\.ps-option\s*\{([^}]*)\}/.exec(code)?.[1] ?? ''
    expect(px(/min-height:\s*([\d.]+(?:rem|px))/.exec(option)?.[1] ?? '0')).toBeGreaterThanOrEqual(
      44,
    )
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
