/**
 * The links of the page, in display order. Every value is public data from the issue that
 * defined the page. The VCF file is built on the Go side from cmd/website/contact.go, and
 * cmd/website/contact_test.go compares its phone number with the one here.
 */

export type IconName =
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'website'
  | 'email'
  | 'phone'
  | 'github'
  | 'linkedin'

/** The kind of a link without a brand name: its label is a translated word. */
export type LinkKind = 'website' | 'email' | 'phone'

export interface LinkEntry {
  id: string
  icon: IconName
  /** The brand name. A link without one takes the translated word of its kind. */
  label?: string
  kind?: LinkKind
  /** The handle line under the label: a handle, an address or a number. */
  handle: string
  href: string
}

export type GroupId = 'event' | 'dev'

export interface LinkGroup {
  id: GroupId
  links: readonly LinkEntry[]
}

export const PHONE_DISPLAY = '+49 1573 0971784'

export const groups: readonly LinkGroup[] = [
  {
    id: 'event',
    links: [
      {
        id: 'event-instagram',
        icon: 'instagram',
        label: 'Instagram',
        handle: '@simonostendorf.vtech',
        href: 'https://instagram.com/simonostendorf.vtech',
      },
      {
        id: 'event-facebook',
        icon: 'facebook',
        label: 'Facebook',
        handle: 'simonostendorf.vtech',
        href: 'https://facebook.com/simonostendorf.vtech/',
      },
      {
        id: 'event-whatsapp',
        icon: 'whatsapp',
        label: 'WhatsApp',
        handle: PHONE_DISPLAY,
        href: 'https://wa.me/15730971784',
      },
      {
        id: 'event-website',
        icon: 'website',
        kind: 'website',
        handle: 'www.simon-ostendorf.de',
        href: 'https://www.simon-ostendorf.de',
      },
      {
        id: 'event-email',
        icon: 'email',
        kind: 'email',
        handle: 'info@simon-ostendorf.de',
        href: 'mailto:info@simon-ostendorf.de',
      },
      {
        id: 'event-phone',
        icon: 'phone',
        kind: 'phone',
        handle: PHONE_DISPLAY,
        href: 'tel:+4915730971784',
      },
    ],
  },
  {
    id: 'dev',
    links: [
      {
        id: 'dev-github',
        icon: 'github',
        label: 'GitHub',
        handle: '@simonostendorf',
        href: 'https://github.com/simonostendorf',
      },
      {
        id: 'dev-linkedin',
        icon: 'linkedin',
        label: 'LinkedIn',
        handle: 'in/simonostendorf',
        href: 'https://linkedin.com/in/simonostendorf',
      },
      {
        id: 'dev-website-dev',
        icon: 'website',
        kind: 'website',
        handle: 'ostendorf.dev',
        href: 'https://ostendorf.dev',
      },
      {
        id: 'dev-website-tech',
        icon: 'website',
        kind: 'website',
        handle: 'ostendorf.tech',
        href: 'https://ostendorf.tech',
      },
      {
        id: 'dev-email-dev',
        icon: 'email',
        kind: 'email',
        handle: 'simon@ostendorf.dev',
        href: 'mailto:simon@ostendorf.dev',
      },
      {
        id: 'dev-email-tech',
        icon: 'email',
        kind: 'email',
        handle: 'simon@ostendorf.tech',
        href: 'mailto:simon@ostendorf.tech',
      },
    ],
  },
]
