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
      description: 'Links zu Simon Ostendorf: Veranstaltungstechnik und Entwicklung.',
      group: {
        event: 'Veranstaltungstechnik',
        dev: 'Entwicklung',
      },
      profile: {
        vtech: {
          subtitle: 'Veranstaltungstechnik',
          services: 'Ton · Licht · Video',
          description:
            'Simon Ostendorf, Veranstaltungstechnik: Ton, Licht und Video. Alle Kanäle und Kontaktdaten.',
          logo: 'Logo von Simon Ostendorf, Veranstaltungstechnik',
        },
        dev: {
          tagline: 'DevOps & Cloud Engineer',
          description: 'Simon Ostendorf, DevOps und Cloud Engineer. GitHub, LinkedIn und Kontakt.',
        },
      },
      switch: {
        label: 'Profil',
        vtech: 'Veranstaltungstechnik',
        dev: 'Entwicklung',
        short: {
          vtech: 'Technik',
          dev: 'Dev',
        },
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
        vtech: 'Veranstaltungstechnik',
        dev: 'Entwicklung',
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
      description: 'Links to Simon Ostendorf: event technology and development.',
      group: {
        event: 'Event technology',
        dev: 'Development',
      },
      profile: {
        vtech: {
          subtitle: 'Event technology',
          services: 'Sound · Light · Video',
          description:
            'Simon Ostendorf, event technology: sound, light and video. All channels and contact details.',
          logo: 'Logo of Simon Ostendorf, event technology',
        },
        dev: {
          tagline: 'DevOps & Cloud Engineer',
          description: 'Simon Ostendorf, DevOps and cloud engineer. GitHub, LinkedIn and contact.',
        },
      },
      switch: {
        label: 'Profile',
        vtech: 'Event technology',
        dev: 'Development',
        short: {
          vtech: 'Event',
          dev: 'Dev',
        },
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
        vtech: 'Event technology',
        dev: 'Development',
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
