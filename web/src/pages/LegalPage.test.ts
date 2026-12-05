import { render, screen } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { siteMessages } from '@/lib/texts'
import { clearOperatorMeta, FIXTURE_OPERATOR, setOperatorMeta } from '@/test/operatorFixture'

import LegalPage from './LegalPage.vue'

beforeEach(() => setOperatorMeta(FIXTURE_OPERATOR))
afterEach(clearOperatorMeta)

function renderLegal(page: 'imprint' | 'privacy', locale: 'de' | 'en') {
  return render(LegalPage, {
    props: { page },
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

describe('LegalPage', () => {
  it.each([
    ['imprint', 'de', 'Umsatzsteuer-ID'],
    ['imprint', 'en', 'VAT ID'],
    ['privacy', 'de', 'verantwortlichen Stelle'],
    ['privacy', 'en', 'controller'],
  ] as const)('shows the %s text in %s', (page, locale, heading) => {
    renderLegal(page, locale)
    expect(screen.getAllByRole('heading', { name: new RegExp(heading) }).length).toBeGreaterThan(0)
  })

  it('renders one main landmark and one h1', () => {
    renderLegal('imprint', 'en')
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('links the legal pages in the footer', () => {
    renderLegal('privacy', 'de')
    const links = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(links).toContain('/de/imprint')
    expect(links).toContain('/de/privacy')
  })

  it('shows no profile switch, the page has no profile', () => {
    renderLegal('imprint', 'en')
    expect(screen.queryByRole('navigation', { name: 'Profile' })).toBeNull()
  })

  it('names no dispute resolution', () => {
    const { container } = renderLegal('imprint', 'de')
    expect(container.textContent?.toLowerCase()).not.toContain('streitbeilegung')
  })
})
