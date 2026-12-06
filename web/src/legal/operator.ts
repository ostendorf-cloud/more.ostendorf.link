/**
 * The operator of this site: who the imprint and the privacy page name. The facts are not part
 * of the build. The deployment supplies them through the OPERATOR_* variables, and the Go
 * server writes them as JSON into the content of the meta tag below, in every page it serves.
 * One reader, so the pages and the profile links cannot disagree. The legal pages also carry the
 * operator as text, see `resolveOperator`.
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

/**
 * What a legal text renders: the operator, or the tokens of govue's operator.Fill. The prerender
 * has no document, so it renders the tokens and the Go server writes the values into the four
 * legal pages at start. A visitor without JavaScript then reads the operator in the HTML. The
 * browser renders the values of the meta tag, so it shows the same text.
 */
export type OperatorSource = Operator | 'tokens'

/** The operator of the page: the values of the meta tag, the tokens in the prerender, or
 * undefined where neither exists (the Vite dev server), so the text shows its fallback line. */
export function resolveOperator(): OperatorSource | undefined {
  const operator = readOperator()
  if (operator) return operator
  return typeof document === 'undefined' ? 'tokens' : undefined
}

const TOKEN_PREFIX = '__GOVUE_OPERATOR_'

/** The key of a field in a token, such as postalCode as POSTAL_CODE. */
function tokenKey(field: keyof Operator): string {
  return field.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()
}

/** The text of a field: the token `Fill` replaces, or the value. A token is only ever text
 * in a page, never an attribute, a script or a style, because Fill escapes for text. */
export function fact(source: OperatorSource, field: keyof Operator): string {
  return source === 'tokens' ? `${TOKEN_PREFIX}${tokenKey(field)}__` : (source[field] ?? '')
}

/** The line of an optional field starts with this token and ends with `lineEnd`. `Fill` drops
 * everything between them, and the two tokens, when the field is empty. */
export function lineStart(field: keyof Operator): string {
  return `${TOKEN_PREFIX}BEGIN_${tokenKey(field)}__`
}

export function lineEnd(field: keyof Operator): string {
  return `${TOKEN_PREFIX}END_${tokenKey(field)}__`
}

/** The text of the section "responsible for the content": the person named for it, or else
 * the operator on one line. The Go server sets the same line as the value of the field before
 * it fills the tokens, because a token cannot say "or else" (cmd/website/site.go). The two
 * formats must stay equal, `contentResponsibleFallback` in site.go pins it. */
export function contentResponsibleText(source: OperatorSource): string {
  if (source === 'tokens' || source.contentResponsible) return fact(source, 'contentResponsible')
  const parts = [source.name, source.street, `${source.postalCode} ${source.city}`]
  if (source.country) parts.push(source.country)
  return parts.join(', ')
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
