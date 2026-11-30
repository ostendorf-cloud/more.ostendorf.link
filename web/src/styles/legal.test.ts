import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { describe, expect, it } from 'vitest'

import LegalPage from '@/pages/LegalPage.vue'
import { siteMessages } from '@/lib/texts'

import { contrast, hueAndChroma, parseColor, tokenOf, type Mode } from './colors'

// The legal pages take a neutral look. The styles are read from disk, because the test config
// switches CSS processing off. The test run starts in web/, as pnpm does for the test script.
const linkCss = readFileSync(resolve('src/theme/link.css'), 'utf8')
const legalCss = readFileSync(resolve('src/styles/legal.css'), 'utf8')
const govueBase = readFileSync(
  resolve('node_modules/@ostendorf-cloud/govue/src/styles/base.css'),
  'utf8',
)

const modes: Mode[] = ['light', 'dark']

/** Every role the legal pages draw with: the page, the bars and the text. */
const LEGAL_ROLES = [
  'bg',
  'bg-subtle',
  'surface',
  'surface-hover',
  'overlay',
  'border',
  'border-strong',
  'header-bg',
  'header-border',
  'text',
  'text-muted',
  'text-faint',
  'accent-text',
  'accent-strong',
  'accent-on',
  'accent-subtle',
  'focus',
] as const

/** The chroma below which a colour counts as grey, on the 0 to 1 scale of hueAndChroma. */
const GREY = 0.02

const code = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

function remapBlock(): string {
  const block = /:root\[data-theme\]:has\(\.lg-root\)\s*\{([^}]*)\}/.exec(code(legalCss))?.[1]
  if (block === undefined) throw new Error('no remap block for .lg-root')
  return block
}

/** The colour of a legal role as the legal file maps it, never the shared theme's. */
function legal(name: string, mode: Mode) {
  return parseColor(tokenOf(code(legalCss), `--color-${name}`, mode))
}

describe('the legal roles', () => {
  it('maps every role of the page itself, not only the accent roles', () => {
    const block = remapBlock()
    for (const name of LEGAL_ROLES) {
      expect(block, `--color-${name} is not mapped`).toMatch(new RegExp(`--color-${name}:`))
    }
  })

  it.each(modes)('resolves to grey only, no violet and no pink, in %s', (mode) => {
    for (const name of LEGAL_ROLES) {
      const { rgb, alpha } = legal(name, mode)
      expect(alpha).toBeGreaterThan(0)
      const { chroma } = hueAndChroma(rgb)
      expect(chroma, `--color-${name} is not grey in ${mode}`).toBeLessThan(GREY)
    }
  })

  it.each(modes)('equals no colour of the shared theme in %s', (mode) => {
    // The accent and danger colours and the tinted surfaces of link.css, by value.
    const shared = new Map<string, string>()
    for (const [, name] of linkCss.matchAll(/--color-([a-z-]+):/g)) {
      if (name === undefined || /^(?:success|warning|info)/.test(name)) continue
      const value = tokenOf(linkCss, `--color-${name}`, mode)
      if (!/^(?:#|rgb)/.test(value)) continue
      if (hueAndChroma(parseColor(value).rgb).chroma < GREY) continue
      shared.set(value.toLowerCase(), name)
    }
    expect(shared.size).toBeGreaterThan(10)
    for (const name of LEGAL_ROLES) {
      const value = tokenOf(code(legalCss), `--color-${name}`, mode).toLowerCase()
      expect(
        shared.get(value),
        `--color-${name} equals the shared --color-${shared.get(value)}`,
      ).toBeUndefined()
    }
  })

  it.each(modes)('keeps text at 4.5:1 on the background and on the surfaces in %s', (mode) => {
    const grounds = ['bg', 'surface', 'surface-hover', 'bg-subtle'] as const
    for (const fg of ['text', 'text-muted', 'text-faint', 'accent-text'] as const) {
      for (const bg of grounds) {
        const ratio = contrast(legal(fg, mode).rgb, legal(bg, mode).rgb)
        expect(ratio, `${fg} on ${bg} in ${mode}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('the legal footer layout', () => {
  function renderLegal() {
    return render(LegalPage, {
      props: { page: 'imprint' },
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

  it('relies on govue making #app a column of at least the window height', () => {
    const app = /#app\s*\{([^}]*)\}/.exec(code(govueBase))?.[1] ?? ''
    expect(app).toMatch(/display:\s*flex/)
    expect(app).toMatch(/flex-direction:\s*column/)
    expect(app).toMatch(/min-height:\s*100dvh/)
  })

  it('lets the page wrapper grow, because govue only grows a main that is a direct child', () => {
    const wrapper = /\.lg-root\s*\{([^}]*)\}/.exec(code(legalCss))?.[1] ?? ''
    expect(wrapper).toMatch(/flex:\s*1\s+0\s+auto/)
  })

  it('puts the growing wrapper between the header and the footer in the column', () => {
    const { container } = renderLegal()
    const wrapper = container.querySelector('.lg-root')
    const header = container.querySelector('header')
    const footer = container.querySelector('footer')
    expect(wrapper).not.toBeNull()
    // The three share one parent, the column, so the wrapper's growth pushes the footer down.
    expect(footer).not.toBeNull()
    expect(header?.parentElement).toBe(footer?.parentElement)
    expect(wrapper?.parentElement).toBe(footer?.parentElement)
    // The wrapper holds the whole text, so nothing of the page sits below the footer.
    expect(wrapper?.querySelector('main')).not.toBeNull()
    expect(wrapper?.nextElementSibling).toBe(footer)
  })
})
