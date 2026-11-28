import { render, screen, within } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { describe, expect, it } from 'vitest'

import { siteMessages } from '@/lib/texts'

import HomePage from './HomePage.vue'

function renderHome(locale: 'de' | 'en') {
  return render(HomePage, {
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

describe('HomePage', () => {
  it('shows the two groups in order', () => {
    renderHome('en')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Event technology', 'Development'])
  })

  it('links the VCF download with the download attribute', () => {
    renderHome('en')
    const link = screen.getByRole('link', { name: 'Save contact' })
    expect(link).toHaveAttribute('href', '/contact.vcf')
    expect(link).toHaveAttribute('download')
  })

  it('keeps the event address out of the development group', () => {
    renderHome('de')
    const dev = screen.getByRole('region', { name: 'Entwicklung' })
    expect(within(dev).queryByText(/simon-ostendorf\.de/)).toBeNull()
    expect(within(dev).getByText('simon@ostendorf.dev')).toBeVisible()
    expect(within(dev).getByText('simon@ostendorf.tech')).toBeVisible()
  })

  it('shows the event address in the event group', () => {
    renderHome('de')
    const event = screen.getByRole('region', { name: 'Veranstaltungstechnik' })
    expect(within(event).getByText('info@simon-ostendorf.de')).toBeVisible()
  })
})
