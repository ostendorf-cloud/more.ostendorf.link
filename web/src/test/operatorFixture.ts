import { OPERATOR_META, type Operator } from '@/legal/operator'

/** A fixture operator with every optional field set. Nothing in it is a real person or place. */
export const FIXTURE_OPERATOR: Operator = {
  name: 'Erika Example',
  street: 'Example Street 1',
  postalCode: '00000',
  city: 'Exampletown',
  email: 'contact@example.org',
  country: 'Exampleland',
  phone: '+00 000 0000000',
  representative: 'Max Example, managing director',
  register: 'Example register, number 000000',
  vatId: 'XX000000000',
  contentResponsible: 'Erika Example, Example Street 1, 00000 Exampletown',
  dataProtection: 'privacy@example.org',
}

/** The fixture with only the five required fields. */
export const MINIMAL_OPERATOR: Operator = {
  name: FIXTURE_OPERATOR.name,
  street: FIXTURE_OPERATOR.street,
  postalCode: FIXTURE_OPERATOR.postalCode,
  city: FIXTURE_OPERATOR.city,
  email: FIXTURE_OPERATOR.email,
}

/** Puts the meta tag, as the Go server writes it, into the document head. A string is set as
 * the content as it is, so a test can pass broken JSON. */
export function setOperatorMeta(content: Operator | string): void {
  clearOperatorMeta()
  const meta = document.createElement('meta')
  meta.name = OPERATOR_META
  meta.content = typeof content === 'string' ? content : JSON.stringify(content)
  document.head.appendChild(meta)
}

/** Removes the meta tag. */
export function clearOperatorMeta(): void {
  document.head.querySelectorAll(`meta[name="${OPERATOR_META}"]`).forEach((m) => m.remove())
}
