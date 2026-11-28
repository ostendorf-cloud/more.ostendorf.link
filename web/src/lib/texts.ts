import type { MessageTree } from '@ostendorf-cloud/govue'

/**
 * The site's own texts, merged into govue's language layer under the site key. Page texts are
 * site content, so they are German and English. German is the default language and the source
 * of truth. The brand names (Instagram, GitHub and so on) are not texts and live in
 * src/data/links.ts.
 */
export const siteMessages: Record<'de' | 'en', MessageTree> = {
  de: {
    site: {
      brand: 'Simon Ostendorf',
      title: 'Simon Ostendorf',
      lead: 'Meine Kanäle und Kontaktdaten.',
      description: 'Links zu Simon Ostendorf: Veranstaltungstechnik und Entwicklung.',
      group: {
        event: 'Veranstaltungstechnik',
        dev: 'Entwicklung',
      },
      kind: {
        website: 'Webseite',
        email: 'E-Mail',
        phone: 'Telefon',
      },
      vcf: {
        button: 'Kontakt speichern',
        hint: 'Eine Visitenkarte als VCF-Datei für Ihr Adressbuch.',
      },
      pageTitle: {
        imprint: 'Impressum',
        privacy: 'Datenschutz',
      },
      notFound: {
        title: 'Seite nicht gefunden',
        text: 'Diese Adresse gibt es nicht.',
        home: 'Zur Startseite',
      },
    },
  },
  en: {
    site: {
      brand: 'Simon Ostendorf',
      title: 'Simon Ostendorf',
      lead: 'My channels and contact details.',
      description: 'Links to Simon Ostendorf: event technology and development.',
      group: {
        event: 'Event technology',
        dev: 'Development',
      },
      kind: {
        website: 'Website',
        email: 'Email',
        phone: 'Phone',
      },
      vcf: {
        button: 'Save contact',
        hint: 'A business card as a VCF file for your address book.',
      },
      pageTitle: {
        imprint: 'Imprint',
        privacy: 'Privacy',
      },
      notFound: {
        title: 'Page not found',
        text: 'This address does not exist.',
        home: 'Go to the start page',
      },
    },
  },
}
