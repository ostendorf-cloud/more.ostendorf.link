import { render } from '@testing-library/vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { siteMessages } from '@/lib/texts'
import LegalPage from '@/pages/LegalPage.vue'
import {
  clearOperatorMeta,
  FIXTURE_OPERATOR as OPERATOR,
  MINIMAL_OPERATOR,
  setOperatorMeta,
} from '@/test/operatorFixture'

import { STORAGE } from './operator'

// The operator comes from the deployment. Every test sets the fixture operator, and the ones
// about a missing value change it.
beforeEach(() => setOperatorMeta(OPERATOR))
afterEach(clearOperatorMeta)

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
      OPERATOR.country,
      OPERATOR.phone,
      OPERATOR.email,
      OPERATOR.vatId,
      OPERATOR.representative,
      OPERATOR.register,
      OPERATOR.contentResponsible,
    ]) {
      expect(text).toContain(fact)
    }
  })

  it.each(locales)('links the phone number and the email address in %s', (locale) => {
    const { container } = render(LegalPage, {
      props: { page: 'imprint' },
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
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toContain('tel:+000000000000')
    expect(hrefs).toContain('mailto:contact@example.org')
  })

  it.each(locales)('leaves out the lines of an optional value that is not set in %s', (locale) => {
    setOperatorMeta(MINIMAL_OPERATOR)
    const text = textOf('imprint', locale)
    for (const fact of [
      OPERATOR.country,
      OPERATOR.phone,
      OPERATOR.representative,
      OPERATOR.register,
      OPERATOR.vatId,
    ]) {
      expect(text).not.toContain(fact)
    }
    expect(text).not.toMatch(/Umsatzsteuer-ID|VAT ID|Telefon:|Phone:/)
    expect(text).toContain(MINIMAL_OPERATOR.name)
    expect(text).toContain(MINIMAL_OPERATOR.email)
  })

  it.each(locales)('names the operator as editorially responsible by default in %s', (locale) => {
    setOperatorMeta(MINIMAL_OPERATOR)
    const text = textOf('imprint', locale)
    expect(text.split(MINIMAL_OPERATOR.street).length - 1).toBe(2)
  })

  it.each(locales)('names nobody when the page has no operator in %s', (locale) => {
    clearOperatorMeta()
    const text = textOf('imprint', locale)
    expect(text).not.toContain(OPERATOR.name)
    expect(text).not.toContain(OPERATOR.email)
    expect(text).toMatch(/JavaScript/)
  })

  it.each(locales)('prints a value with markup as text in %s', (locale) => {
    setOperatorMeta({ ...MINIMAL_OPERATOR, name: '<b>Bold</b> & Co' })
    const { container } = render(LegalPage, {
      props: { page: 'imprint' },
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
    expect(container.textContent).toContain('<b>Bold</b> & Co')
    expect(container.querySelector('main b')).toBeNull()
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
      OPERATOR.dataProtection,
      STORAGE.languageCookie,
      STORAGE.themeKey,
    ]) {
      expect(text).toContain(fact)
    }
  })

  it.each(locales)('names no controller when the page has no operator in %s', (locale) => {
    clearOperatorMeta()
    const text = textOf('privacy', locale)
    expect(text).not.toContain(OPERATOR.name)
    expect(text).not.toContain(OPERATOR.email)
    expect(text).toMatch(/JavaScript/)
  })

  it.each(locales)('leaves out the data protection line when it is not set in %s', (locale) => {
    setOperatorMeta(MINIMAL_OPERATOR)
    const text = textOf('privacy', locale)
    expect(text).not.toContain(OPERATOR.dataProtection)
    expect(text).toContain(MINIMAL_OPERATOR.email)
  })

  // Each pin is a whole clause, so a changed figure or a flipped negation fails it. A bare
  // figure such as "30 Tagen" would still match the second place it appears in.
  it.each([
    [
      'de',
      [
        // retention and legal basis of ostendorf.tech
        'und spätestens nach 30 Tagen automatisch gelöscht. Die einzige Ausnahme von diesen 30 Tagen:',
        'Die Statistikdaten werden nach 14 Monaten automatisch gelöscht. In den Sicherungskopien der Datenbank bleiben sie danach noch bis zu 15 Tage erhalten.',
        'Die Erfassung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO.',
        // the one cookie
        'enthält nur den gewählten Sprachcode und gilt ein Jahr.',
        'beim Aufruf der Startadresse oder der Adressen des Impressums und der Datenschutzerklärung ohne Sprachangabe (/imprint und /privacy) in die gewählte Sprache zu leiten.',
        // the application log
        'IP-Adresse in voller Länge.',
        'Nicht erfasst werden im Zugriffsprotokoll der Anwendung der Browsertyp Ihres Geräts (User-Agent) und eine etwaige Referrer-URL.',
        // the rate limit
        'Bei IPv6 zählt er je Netz, nach den ersten 64 Bit der Adresse.',
        'Dieser Zähler existiert ausschließlich im Arbeitsspeicher unseres Servers.',
        'Nicht gezählt werden Anfragen mit einer ungültig aufgebauten Adresse (zum Beispiel mit verschlüsseltem Schrägstrich, mit Prozentzeichen, mit umgekehrtem Schrägstrich, mit verschlüsselten Punkten oder mit einem Namen, der mit einem Punkt beginnt, etwa .hidden).',
        'Unser Server beantwortet sie sofort mit „nicht gefunden“; sie erscheinen nur im Zugriffsprotokoll.',
        // the server side counting
        'Umami läuft nicht in Ihrem Browser: Es wird kein Skript geladen, kein Cookie gesetzt',
        'gekürzt auf das Netz /24 (IPv4) bzw. /48 (IPv6); die vollständige IP-Adresse erhält Umami nicht',
        'auch wenn Ihr Browser eine zwischengespeicherte Seite nur neu prüfen lässt und unser Server mit „nicht geändert“ antwortet.',
        'Die Kontaktdatei, Weiterleitungen, Fehlerseiten und Dateien wie Skripte und Bilder werden nicht gezählt.',
        'Nicht erfasst werden außerdem Aufrufe, bei denen Ihr Browser das Signal „Do Not Track“ (DNT) oder „Global Privacy Control“ (GPC) sendet,',
        'Aufrufe, die Ihr Browser nur vorab lädt,',
        'Aufrufe, die Ihr Browser als etwas anderes als einen Seitenaufruf kennzeichnet (zum Beispiel Abrufe durch ein Skript oder in einem eingebetteten Rahmen),',
        'Aufrufe durch Bots und Anfragen aus privaten Adressbereichen.',
        // the contact file
        'Es entsteht nur der Eintrag in den Log-Dateien',
      ],
    ],
    [
      'en',
      [
        'automatically deleted after 30 days at the latest. The only exception to these 30 days:',
        'The statistics data is automatically deleted after 14 months. In the backup copies of the database, it remains for up to a further 15 days afterwards.',
        'This data is collected on the basis of Art. 6(1)(f) GDPR.',
        'holds only the chosen language code and lasts one year.',
        'when you open the start address or the addresses of the imprint and the privacy policy without a language (/imprint and /privacy).',
        'the IP address in full.',
        "Your device's browser type (user agent) and any referrer URL are not recorded in the application access log.",
        'For IPv6 it counts per network, by the first 64 bits of the address.',
        "This counter exists only in our server's memory.",
        'Requests with an invalidly built address are not counted (for example with an encoded slash, a percent sign, a backslash, encoded dots or a name that starts with a dot, such as .hidden).',
        'Our server answers them at once with "not found"; they appear only in the access log.',
        'Umami does not run in your browser: no script is loaded, no cookie is set',
        'shortened to the /24 network (IPv4) or the /48 network (IPv6); Umami does not receive the full IP address',
        'also when your browser only has a cached page revalidated and our server answers "not modified".',
        'The contact file, redirects, error pages and files such as scripts and images are not counted.',
        'Also not recorded are requests where your browser sends the "Do Not Track" (DNT) or "Global Privacy Control" (GPC) signal,',
        'requests your browser merely preloads,',
        'requests your browser marks as something other than a page visit (for example fetches by a script or inside an embedded frame),',
        'requests by bots and requests from private address ranges.',
        'Only the entry in the log files',
      ],
    ],
  ] as const)('pins the claims about what the site collects and keeps in %s', (locale, clauses) => {
    const text = textOf('privacy', locale)
    expect(clauses.filter((clause) => !text.includes(clause))).toEqual([])
  })

  it.each([
    ['de', ['leerem Pfadteil', 'nicht als Seitenaufruf kennzeichnet']],
    ['en', ['empty path segment', 'does not mark as a page visit']],
  ] as const)('does not repeat the claims the server contradicts in %s', (locale, phrases) => {
    // the outer mux redirects empty and dot segments before the limiter, and a
    // request without Sec-Fetch-Dest is counted
    const text = textOf('privacy', locale)
    expect(phrases.filter((phrase) => text.includes(phrase))).toEqual([])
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
