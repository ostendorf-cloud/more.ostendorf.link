/**
 * The operator of this site: the facts the imprint and the privacy page both name. One place,
 * so the two pages cannot disagree. The address, the phone number and the VAT ID are the
 * owner's published business data. The email address is an assumption the owner confirms:
 * see the open questions in docs/concepts/link-page.md.
 */
export const OPERATOR = {
  name: 'Simon Ostendorf',
  street: 'Frankenstr. 8',
  postalCode: '52070',
  city: 'Aachen',
  country: 'Germany',
  phone: '+49 1573 0971784',
  phoneHref: 'tel:+4915730971784',
  email: 'simon@ostendorf.dev',
  vatId: 'DE362164357',
} as const

/** The keys under which this site keeps a visitor's choice, named in the privacy text. */
export const STORAGE = {
  languageCookie: 'govue-language',
  themeKey: 'govue-theme',
} as const
