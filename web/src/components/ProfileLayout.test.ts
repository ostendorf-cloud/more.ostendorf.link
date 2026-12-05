import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import type { Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import DevPage from '@/pages/DevPage.vue'
import VtechPage from '@/pages/VtechPage.vue'
import { siteMessages } from '@/lib/texts'
import { clearOperatorMeta, FIXTURE_OPERATOR, setOperatorMeta } from '@/test/operatorFixture'

// The links of the operator need the operator, so the layout is tested with the fixture.
beforeEach(() => setOperatorMeta(FIXTURE_OPERATOR))
afterEach(clearOperatorMeta)

const pages = [
  { name: 'vtech', page: VtechPage, file: 'src/pages/VtechPage.vue', links: 6 },
  { name: 'dev', page: DevPage, file: 'src/pages/DevPage.vue', links: 4 },
] as const

function renderPage(page: Component, locale: 'de' | 'en') {
  return render(page, {
    global: {
      plugins: [
        createGovueI18n({
          locale,
          formality: 'formal',
          storage: { kind: 'cookie' },
          messages: siteMessages,
        }),
      ],
    },
  })
}

/** The class list of an element, as one string. */
function classesOf(el: Element): string {
  return [...el.classList].join(' ')
}

/** The classes of the children of an element, in order. */
function childClasses(el: Element): string[] {
  return [...el.children].map(classesOf)
}

describe.each(pages)('the $name page and the shared skeleton', ({ page, file, links }) => {
  it('is the shared layout and holds no skeleton markup of its own', () => {
    // The test run starts in web/, as pnpm does for the test script.
    const source = readFileSync(resolve(file), 'utf8')
    expect(source).toContain('ProfileLayout')
    for (const own of ['<ul', '<ol', '<nav', '<h1', '<header', '<a ']) {
      expect(source, `${file} has its own ${own}`).not.toContain(own)
    }
  })

  it.each(['de', 'en'] as const)('builds title block, link list and download in %s', (locale) => {
    const { container } = renderPage(page, locale)
    const card = container.querySelector('.pf-card')
    expect(card).not.toBeNull()
    expect(childClasses(card as Element)).toEqual(['pf-hero', '', 'pf-save'])
    const nav = (card as Element).children[1]
    expect(nav.tagName).toBe('NAV')
    expect(nav.querySelectorAll('ul.pf-links > li > a.pf-row')).toHaveLength(links)
    const hero = (card as Element).querySelector('.pf-hero') as Element
    expect(childClasses(hero).slice(0, 3)).toEqual(['pf-mark', 'pf-title', 'pf-subtitle'])
    expect(hero.children[1]?.tagName).toBe('H1')
  })

  it('gives every row the same three parts and the same text structure', () => {
    const { container } = renderPage(page, 'en')
    const rows = [...container.querySelectorAll('.pf-row')]
    expect(rows).toHaveLength(links)
    for (const row of rows) {
      expect(childClasses(row)).toEqual(['pf-tile', 'pf-text', 'pf-trail'])
      expect(childClasses(row.querySelector('.pf-text') as Element)).toEqual([
        'pf-label',
        'pf-handle',
      ])
      expect(row.querySelector('.pf-tile svg')).not.toBeNull()
      expect(row.querySelector('.pf-trail')?.children.length).toBeGreaterThan(0)
    }
  })
})

describe('both pages together', () => {
  it('share one skeleton and one row structure', () => {
    const [vtech, dev] = pages.map(({ page }) => renderPage(page, 'en').container)
    const skeleton = (c: Element) => childClasses(c.querySelector('.pf-card') as Element)
    expect(skeleton(vtech)).toEqual(skeleton(dev))
    const row = (c: Element) => childClasses(c.querySelector('.pf-row') as Element)
    expect(row(vtech)).toEqual(row(dev))
  })
})

describe('no numbering in front of a link', () => {
  it.each(pages)('keeps a counter out of the rows of the $name page', ({ page }) => {
    const { container } = renderPage(page, 'en')
    expect(container.querySelector('nav ol')).toBeNull()
    expect(container.querySelector('[class*="channel"], [class*="counter"]')).toBeNull()
    for (const row of container.querySelectorAll('.pf-row')) {
      // A row starts with its label, never with a number. Only a phone number holds digits,
      // and it sits in the handle line, after the label.
      const label = row.querySelector('.pf-label')?.textContent ?? ''
      expect(label).not.toMatch(/\d/)
      expect((row.textContent ?? '').trim()).toMatch(/^\D/)
      for (const part of row.querySelectorAll('span')) {
        if (part.children.length === 0) {
          expect(part.textContent?.trim(), 'a bare number in a row').not.toMatch(/^\d{1,3}$/)
        }
      }
    }
  })
})
