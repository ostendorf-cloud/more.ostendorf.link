import { render, screen, within } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import type { Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { groupsFor, type GroupId } from '@/data/links'
import { siteMessages } from '@/lib/texts'
import { clearOperatorMeta, FIXTURE_OPERATOR, setOperatorMeta } from '@/test/operatorFixture'

import DevPage from './DevPage.vue'
import VtechPage from './VtechPage.vue'

type Lang = 'de' | 'en'

function renderPage(page: Component, locale: Lang) {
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

// The page reads the operator out of the document, as the Go server writes it.
beforeEach(() => setOperatorMeta(FIXTURE_OPERATOR))
afterEach(clearOperatorMeta)

function hrefsOf(id: GroupId): string[] {
  return (groupsFor(FIXTURE_OPERATOR).find((g) => g.id === id)?.links ?? []).map((l) => l.href)
}

const profiles = [
  {
    name: 'vtech',
    page: VtechPage,
    group: 'event',
    other: 'dev',
    root: 'vt-root',
    navName: { de: 'Veranstaltungstechnik', en: 'Event technology' },
    current: 'vtech',
    switchTo: 'dev',
  },
  {
    name: 'dev',
    page: DevPage,
    group: 'dev',
    other: 'event',
    root: 'dv-root',
    navName: { de: 'Entwicklung', en: 'Development' },
    current: 'dev',
    switchTo: 'vtech',
  },
] as const

const switchNames = {
  de: { label: 'Profil', vtech: 'Veranstaltungstechnik', dev: 'Entwicklung' },
  en: { label: 'Profile', vtech: 'Event technology', dev: 'Development' },
} as const

describe.each(profiles)(
  'the $name profile',
  ({ page, group, other, root, navName, current, switchTo }) => {
    it.each(['de', 'en'] as const)('lists the links of its group in %s', (locale) => {
      renderPage(page, locale)
      const nav = screen.getByRole('navigation', { name: navName[locale] })
      const hrefs = within(nav)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
      expect(hrefs).toEqual(hrefsOf(group))
      for (const href of hrefsOf(other)) expect(hrefs).not.toContain(href)
    })

    it.each(['de', 'en'] as const)('has the profile switch in the header in %s', (locale) => {
      const { container } = renderPage(page, locale)
      // The vtech hero is a header element too, so the bar is the first one.
      const header = container.querySelector('header') as HTMLElement
      const nav = within(header).getByRole('navigation', { name: switchNames[locale].label })
      const names = switchNames[locale]
      // The current position is announced, the other one leads to the other profile.
      expect(within(nav).getByRole('link', { name: names[current] })).toHaveAttribute(
        'aria-current',
        'page',
      )
      const to = within(nav).getByRole('link', { name: names[switchTo] })
      expect(to).toHaveAttribute('href', `/${locale}/${switchTo}`)
      expect(to).not.toHaveAttribute('aria-current')
    })

    it('has the switch in the header and not in the page', () => {
      const { container } = renderPage(page, 'en')
      expect(screen.getAllByRole('navigation', { name: 'Profile' })).toHaveLength(1)
      expect(container.querySelector('main [data-position]')).toBeNull()
    })

    it('keeps the theme switch and the language switch next to it', () => {
      const { container } = renderPage(page, 'en')
      const header = container.querySelector('header') as HTMLElement
      expect(within(header).getAllByRole('button').length).toBeGreaterThan(0)
      // govue draws the language switch twice, once for the narrow and once for the wide bar.
      expect(within(header).getAllByRole('group', { name: /language/i }).length).toBeGreaterThan(0)
      expect(within(header).getAllByRole('navigation', { name: 'Profile' })).toHaveLength(1)
    })

    it('keeps the contact download', () => {
      renderPage(page, 'en')
      const link = screen.getByRole('link', { name: 'Save contact' })
      expect(link).toHaveAttribute('href', '/contact.vcf')
      expect(link).toHaveAttribute('download')
    })

    it('keeps the legal links in the footer', () => {
      renderPage(page, 'de')
      const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
      expect(hrefs).toContain('/de/imprint')
      expect(hrefs).toContain('/de/privacy')
    })

    it('has one main landmark, one h1 and its own look', () => {
      const { container } = renderPage(page, 'en')
      expect(screen.getAllByRole('main')).toHaveLength(1)
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Simon Ostendorf')
      expect(container.querySelector(`.${root}`)).not.toBeNull()
    })
  },
)

describe('the event technology profile', () => {
  it('shows the event addresses and none of the development ones', () => {
    renderPage(VtechPage, 'de')
    expect(screen.getByText('simon@ostendorf.tech')).toBeVisible()
    expect(screen.queryByText(FIXTURE_OPERATOR.email)).toBeNull()
  })

  it('shows the operator phone number and leaves it out when none is set', () => {
    const { unmount } = renderPage(VtechPage, 'de')
    // The phone row and the WhatsApp row both show the number.
    expect(screen.getAllByText(FIXTURE_OPERATOR.phone as string)).toHaveLength(2)
    unmount()
    setOperatorMeta({ ...FIXTURE_OPERATOR, phone: undefined })
    const { container } = renderPage(VtechPage, 'de')
    expect(screen.queryByText(FIXTURE_OPERATOR.phone as string)).toBeNull()
    expect(container.querySelectorAll('ul.pf-links > li > a.pf-row')).toHaveLength(4)
  })

  it('shows Facebook as an ordinary last row', () => {
    const { container } = renderPage(VtechPage, 'en')
    const rows = [...container.querySelectorAll('ul.pf-links > li > a.pf-row')]
    const last = rows[rows.length - 1]
    expect(rows).toHaveLength(6)
    expect(last).toHaveAttribute('href', 'https://facebook.com/simonostendorf.vtech/')
    expect(last).toHaveTextContent('Facebook')
    expect(last?.children).toHaveLength(rows[0]?.children.length ?? -1)
  })

  it('keeps the beams, the logo and a level meter on every row, all hidden from a reader', () => {
    const { container } = renderPage(VtechPage, 'en')
    expect(container.querySelectorAll('.vt-beam')).toHaveLength(4)
    expect(container.querySelectorAll('.vt-logo-bar')).toHaveLength(7)
    expect(container.querySelector('.vt-stage')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.vt-meter')).toHaveLength(6)
    for (const meter of container.querySelectorAll('.vt-meter')) {
      expect(meter.children).toHaveLength(5)
    }
  })

  it('names the logo in the language of the page', () => {
    renderPage(VtechPage, 'de')
    expect(screen.getByRole('img', { name: /Veranstaltungstechnik/ })).toBeVisible()
  })
})

describe('the development profile', () => {
  it('shows the development addresses and none of the event ones', () => {
    renderPage(DevPage, 'de')
    expect(screen.getByText('simon@ostendorf.dev')).toBeVisible()
    expect(screen.getByText('simon@ostendorf.dev').closest('a')).toHaveAttribute(
      'href',
      'mailto:simon@ostendorf.dev',
    )
    expect(screen.queryByText(FIXTURE_OPERATOR.email)).toBeNull()
    expect(screen.queryByText(/simon-ostendorf\.de/)).toBeNull()
  })

  it('keeps the dev email address when the page has no operator', () => {
    clearOperatorMeta()
    renderPage(DevPage, 'de')
    expect(screen.getByText('simon@ostendorf.dev')).toBeVisible()
    expect(screen.queryByText(FIXTURE_OPERATOR.email)).toBeNull()
    expect(screen.getByText('ostendorf.dev')).toBeVisible()
  })

  it('shows the prompt and hides it from a screen reader', () => {
    const { container } = renderPage(DevPage, 'en')
    const prompt = container.querySelector('.dv-prompt')
    expect(prompt).toHaveTextContent('simon@ostendorf:~$ whoami')
    expect(prompt).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('.dv-cursor')).not.toBeNull()
  })

  it('puts an arrow on every row', () => {
    const { container } = renderPage(DevPage, 'en')
    expect(container.querySelectorAll('.dv-arrow')).toHaveLength(4)
  })
})
