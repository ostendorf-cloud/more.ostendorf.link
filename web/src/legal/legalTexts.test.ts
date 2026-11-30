import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { describe, expect, it } from 'vitest'

import { siteMessages } from '@/lib/texts'
import LegalPage from '@/pages/LegalPage.vue'

import { OPERATOR, STORAGE } from './operator'

// The texts follow the ostendorf.tech texts, adapted to what this site does. These tests pin
// the structure and the facts the adaptation rests on, so a later edit cannot drop a section
// or bring back one this site has no basis for. docs/concepts/link-page.md lists the deviations.

type Locale = 'de' | 'en'

function textOf(page: 'imprint' | 'privacy', locale: Locale): string {
  const { container } = render(LegalPage, {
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
  return (container.textContent ?? '').replace(/\s+/g, ' ')
}

const locales: readonly Locale[] = ['de', 'en']

describe('the imprint', () => {
  it.each([
    ['de', ['Kontakt', 'Umsatzsteuer-ID', 'Redaktionell verantwortlich nach § 18 Abs. 2 MStV']],
    ['en', ['Contact', 'VAT ID', 'Editorially responsible under Section 18(2)']],
  ] as const)('has the sections of the ostendorf.tech imprint in %s', (locale, headings) => {
    const text = textOf('imprint', locale)
    for (const heading of headings) {
      expect(text).toContain(heading)
    }
  })

  it.each(locales)('names the operator facts in %s', (locale) => {
    const text = textOf('imprint', locale)
    for (const fact of [
      OPERATOR.name,
      OPERATOR.street,
      `${OPERATOR.postalCode} ${OPERATOR.city}`,
      OPERATOR.phone,
      OPERATOR.email,
      OPERATOR.vatId,
    ]) {
      expect(text).toContain(fact)
    }
  })

  it.each(locales)('has no dispute resolution section in %s', (locale) => {
    const text = textOf('imprint', locale).toLowerCase()
    for (const banned of [
      'streitbeilegung',
      'verbraucherschlichtung',
      'dispute resolution',
      'arbitration board',
      'ec.europa.eu',
    ]) {
      expect(text).not.toContain(banned)
    }
  })

  it('says in English that the German text is the binding one', () => {
    expect(textOf('imprint', 'en')).toContain('The German version is the legally binding one.')
    expect(textOf('imprint', 'de')).toContain('Rechtlich verbindlich ist die deutsche Fassung.')
  })
})

describe('the privacy policy', () => {
  it.each([
    [
      'de',
      [
        '1. Datenschutz auf einen Blick',
        '2. Hosting',
        '3. Allgemeine Hinweise und Pflichtinformationen',
        '4. Datenerfassung auf dieser Website',
        '5. Soziale Medien',
        'Hinweis zur verantwortlichen Stelle',
        'Speicherdauer',
        'SSL- bzw. TLS-Verschlüsselung',
        'Cookies',
        'Lokaler Speicher (Farbdarstellung)',
        'Server-Log-Dateien',
        'Ratenbegrenzung',
        'Besucherstatistik mit Umami',
        'Download der Kontaktdatei',
        'Anfrage per E-Mail, Telefon oder WhatsApp',
        'Links zu anderen Anbietern',
      ],
    ],
    [
      'en',
      [
        '1. Data protection at a glance',
        '2. Hosting',
        '3. General notes and mandatory information',
        '4. Data collection on this website',
        '5. Social media',
        'Information about the controller',
        'Storage period',
        'SSL or TLS encryption',
        'Cookies',
        'Local storage (colour scheme)',
        'Server log files',
        'Rate limiting',
        'Visitor statistics with Umami',
        'Download of the contact file',
        'Enquiry by email, phone or WhatsApp',
        'Links to other providers',
      ],
    ],
  ] as const)('has the sections of the ostendorf.tech policy in %s', (locale, headings) => {
    const text = textOf('privacy', locale)
    for (const heading of headings) {
      expect(text).toContain(heading)
    }
  })

  it.each(locales)('names the controller and the storage keys in %s', (locale) => {
    const text = textOf('privacy', locale)
    for (const fact of [
      OPERATOR.name,
      OPERATOR.email,
      OPERATOR.street,
      STORAGE.languageCookie,
      STORAGE.themeKey,
    ]) {
      expect(text).toContain(fact)
    }
  })

  it.each([
    ['de', ['30 Tagen', '14 Monaten', '15 Tage', 'Art. 6 Abs. 1 lit. f DSGVO']],
    ['en', ['30 days', '14 months', '15 days', 'Art. 6(1)(f) GDPR']],
  ] as const)(
    'keeps the retention periods and the legal basis of ostendorf.tech in %s',
    (locale, facts) => {
      const text = textOf('privacy', locale)
      for (const fact of facts) {
        expect(text).toContain(fact)
      }
    },
  )

  it.each([
    [
      'de',
      ['Es entsteht nur der Eintrag', 'ohne Skript in Ihrem Browser', '/24', '/48', 'Do Not Track'],
    ],
    [
      'en',
      [
        'Only the entry in the log files',
        'without any script running in your browser',
        '/24',
        '/48',
        'Do Not Track',
      ],
    ],
  ] as const)('describes the server side counting as it works in %s', (locale, facts) => {
    const text = textOf('privacy', locale)
    for (const fact of facts) {
      expect(text).toContain(fact)
    }
  })

  it.each(locales)('names every service the page links to in %s', (locale) => {
    const text = textOf('privacy', locale)
    for (const name of ['Instagram', 'Facebook', 'WhatsApp', 'LinkedIn', 'GitHub']) {
      expect(text).toContain(name)
    }
  })

  it.each([
    ['de', 'setzt keine Cookies'],
    ['en', 'sets no cookies, not even'],
  ] as const)('does not claim that the site sets no cookie in %s', (locale, claim) => {
    // The language switch writes one cookie, so the "no cookies" sentence of ostendorf.tech is false here.
    expect(textOf('privacy', locale)).not.toContain(claim)
  })

  it.each([
    [
      'de',
      [
        'Kontaktformular',
        'Proof of Work',
        'Impressionen',
        'Instagram-Beiträge',
        'Telefax',
        'Business-Konto',
        'Allgemeine Geschäftsbedingungen',
      ],
    ],
    [
      'en',
      [
        'contact form',
        'proof of work',
        'Impressions',
        'Instagram posts',
        'fax',
        'Business account',
        'Terms and Conditions',
      ],
    ],
  ] as const)(
    'drops the sections of ostendorf.tech this site has no basis for in %s',
    (locale, dropped) => {
      const text = textOf('privacy', locale)
      for (const phrase of dropped) {
        expect(text).not.toContain(phrase)
      }
    },
  )

  it.each(locales)('has no dispute resolution section in %s', (locale) => {
    const text = textOf('privacy', locale).toLowerCase()
    expect(text).not.toContain('streitbeilegung')
    expect(text).not.toContain('dispute resolution')
  })
})
