/**
 * The operator of this site: who the imprint and the privacy page name. The facts are not part
 * of the build. The deployment supplies them through the OPERATOR_* variables, and the Go
 * server writes them as JSON into the content of the meta tag below, in every page it serves.
 * One reader, so the pages and the profile links cannot disagree.
 */

/** The meta tag web/index.html carries. cmd/website/site.go fills its content at startup. */
export const OPERATOR_META = 'more-ostendorf-link-operator'

/** Who the pages name. The field names are the JSON tags of govue's operator.Operator. The
 * five required fields are set on every served page, because the server refuses to start
 * without them. */
export interface Operator {
  name: string
  street: string
  postalCode: string
  city: string
  email: string
  country?: string
  phone?: string
  representative?: string
  register?: string
  vatId?: string
  contentResponsible?: string
  dataProtection?: string
}

const REQUIRED = ['name', 'street', 'postalCode', 'city', 'email'] as const
const OPTIONAL = [
  'country',
  'phone',
  'representative',
  'register',
  'vatId',
  'contentResponsible',
  'dataProtection',
] as const

/**
 * Reads the operator out of the meta tag. It returns undefined when there is no document (the
 * prerender), the tag is missing, still holds the placeholder (the Vite dev server serves
 * index.html as it is), is no JSON, or lacks a required field. A page then says the details
 * are not available instead of printing a blank name. An optional field that is empty or no
 * string is left out.
 */
export function readOperator(doc?: Document): Operator | undefined {
  const target = doc ?? (typeof document === 'undefined' ? undefined : document)
  const content = target?.querySelector(`meta[name="${OPERATOR_META}"]`)?.getAttribute('content')
  if (!content) return undefined

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    return undefined
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined
  const record = parsed as Record<string, unknown>

  const operator: Partial<Operator> = {}
  for (const field of REQUIRED) {
    const value = record[field]
    if (typeof value !== 'string' || value.trim() === '') return undefined
    operator[field] = value.trim()
  }
  for (const field of OPTIONAL) {
    const value = record[field]
    if (typeof value === 'string' && value.trim() !== '') operator[field] = value.trim()
  }
  return operator as Operator
}

/** The postal address, one line each: the street, the postal code with the city, and the
 * country where one is set. */
export function addressLines(operator: Operator): string[] {
  const lines = [operator.street, `${operator.postalCode} ${operator.city}`]
  if (operator.country) lines.push(operator.country)
  return lines
}

/** The digits of a phone number and a leading plus, what a tel: link takes. */
function dialable(phone: string): string {
  return phone.replace(/[^+\d]/g, '')
}

/** The tel: link of a phone number. */
export function phoneHref(phone: string): string {
  return `tel:${dialable(phone)}`
}

/** The wa.me link of a phone number: its digits, with no plus. The number is meant to be in
 * the international form, as OPERATOR_PHONE documents. */
export function whatsAppHref(phone: string): string {
  return `https://wa.me/${dialable(phone).replace(/\D/g, '')}`
}

/** The keys under which this site keeps a visitor's choice, named in the privacy text. */
export const STORAGE = {
  languageCookie: 'govue-language',
  themeKey: 'govue-theme',
} as const
