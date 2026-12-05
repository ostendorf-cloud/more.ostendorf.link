/**
 * The links of the page, in display order. The phone number, the WhatsApp link and the
 * development email address are the operator's, so they come from the deployment, see
 * legal/operator.ts. A page without an operator, or an operator without a phone number,
 * lists the other links. The VCF file is built on the Go side from the same operator.
 */
import { phoneHref, whatsAppHref, type Operator } from '@/legal/operator'

export type IconName =
  'instagram' | 'facebook' | 'whatsapp' | 'website' | 'email' | 'phone' | 'github' | 'linkedin'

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

/** The links of the operator's phone number. None without one. */
function phoneLinks(operator: Operator | undefined): LinkEntry[] {
  if (operator?.phone === undefined) return []
  return [
    {
      id: 'event-phone',
      icon: 'phone',
      kind: 'phone',
      handle: operator.phone,
      href: phoneHref(operator.phone),
    },
    {
      id: 'event-whatsapp',
      icon: 'whatsapp',
      label: 'WhatsApp',
      handle: operator.phone,
      href: whatsAppHref(operator.phone),
    },
  ]
}

/** The link of the operator's email address. None without an operator. */
function emailLinks(operator: Operator | undefined): LinkEntry[] {
  if (operator === undefined) return []
  return [
    {
      id: 'dev-email',
      icon: 'email',
      kind: 'email',
      handle: operator.email,
      href: `mailto:${operator.email}`,
    },
  ]
}

/** Both groups for an operator, or for none (the prerender, a page without the tag). */
export function groupsFor(operator: Operator | undefined): readonly LinkGroup[] {
  return [
    {
      id: 'event',
      links: [
        ...phoneLinks(operator),
        {
          id: 'event-instagram',
          icon: 'instagram',
          label: 'Instagram',
          handle: '@simonostendorf.vtech',
          href: 'https://instagram.com/simonostendorf.vtech',
        },
        {
          id: 'event-website',
          icon: 'website',
          kind: 'website',
          handle: 'ostendorf.tech',
          href: 'https://ostendorf.tech',
        },
        {
          id: 'event-email',
          icon: 'email',
          kind: 'email',
          handle: 'simon@ostendorf.tech',
          href: 'mailto:simon@ostendorf.tech',
        },
        {
          id: 'event-facebook',
          icon: 'facebook',
          label: 'Facebook',
          handle: 'simonostendorf.vtech',
          href: 'https://facebook.com/simonostendorf.vtech/',
        },
      ],
    },
    {
      id: 'dev',
      links: [
        {
          id: 'dev-website',
          icon: 'website',
          kind: 'website',
          handle: 'ostendorf.dev',
          href: 'https://ostendorf.dev',
        },
        ...emailLinks(operator),
        {
          id: 'dev-linkedin',
          icon: 'linkedin',
          label: 'LinkedIn',
          handle: 'in/simonostendorf',
          href: 'https://linkedin.com/in/simonostendorf',
        },
        {
          id: 'dev-github',
          icon: 'github',
          label: 'GitHub',
          handle: '@simonostendorf',
          href: 'https://github.com/simonostendorf',
        },
      ],
    },
  ]
}
