import { render, screen, within } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import type { Component } from 'vue'
import { describe, expect, it } from 'vitest'

import { groups, type GroupId } from '@/data/links'
import { siteMessages } from '@/lib/texts'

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

function hrefsOf(id: GroupId): string[] {
  return (groups.find((g) => g.id === id)?.links ?? []).map((l) => l.href)
}

const profiles = [
  {
    name: 'vtech',
    page: VtechPage,
    group: 'event',
    other: 'dev',
    root: 'vt-root',
    navName: { de: 'Veranstaltungstechnik', en: 'Event technology' },
    switchTo: 'dev',
    switchText: { de: 'Entwicklung ansehen', en: 'See development' },
  },
  {
    name: 'dev',
    page: DevPage,
    group: 'dev',
    other: 'event',
    root: 'dv-root',
    navName: { de: 'Entwicklung', en: 'Development' },
    switchTo: 'vtech',
    switchText: { de: 'Veranstaltungstechnik ansehen', en: 'See event technology' },
  },
] as const

describe.each(profiles)(
  'the $name profile',
  ({ page, group, other, root, navName, switchTo, switchText }) => {
    it.each(['de', 'en'] as const)('lists the links of its group in %s', (locale) => {
      renderPage(page, locale)
      const nav = screen.getByRole('navigation', { name: navName[locale] })
      const hrefs = within(nav)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
      expect(hrefs).toEqual(hrefsOf(group))
      for (const href of hrefsOf(other)) expect(hrefs).not.toContain(href)
    })

    it.each(['de', 'en'] as const)('links the other profile in %s', (locale) => {
      renderPage(page, locale)
      const link = screen.getByRole('link', { name: switchText[locale] })
      expect(link).toHaveAttribute('href', `/${locale}/${switchTo}`)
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
    expect(screen.getByText('info@simon-ostendorf.de')).toBeVisible()
    expect(screen.queryByText('simon@ostendorf.dev')).toBeNull()
  })

  it('numbers the channel strips and names the beams and logo for no one', () => {
    const { container } = renderPage(VtechPage, 'en')
    const numbers = [...container.querySelectorAll('.vt-channel')].map((n) => n.textContent)
    expect(numbers).toEqual(['01', '02', '03', '04', '05', '06'])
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
    expect(screen.getByText('simon@ostendorf.tech')).toBeVisible()
    expect(screen.queryByText(/simon-ostendorf\.de/)).toBeNull()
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
    expect(container.querySelectorAll('.dv-arrow')).toHaveLength(6)
  })
})
