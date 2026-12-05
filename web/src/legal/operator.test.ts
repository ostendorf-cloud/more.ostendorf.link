import { afterEach, describe, expect, it } from 'vitest'

import {
  clearOperatorMeta,
  FIXTURE_OPERATOR,
  MINIMAL_OPERATOR,
  setOperatorMeta,
} from '@/test/operatorFixture'

import { addressLines, phoneHref, readOperator, whatsAppHref } from './operator'

afterEach(clearOperatorMeta)

describe('readOperator', () => {
  it('reads every field of the meta tag', () => {
    setOperatorMeta(FIXTURE_OPERATOR)
    expect(readOperator()).toEqual(FIXTURE_OPERATOR)
  })

  it('reads an operator with the required fields only', () => {
    setOperatorMeta(MINIMAL_OPERATOR)
    expect(readOperator()).toEqual(MINIMAL_OPERATOR)
  })

  it('returns nothing without the tag', () => {
    expect(readOperator()).toBeUndefined()
  })

  it('returns nothing for an empty content', () => {
    setOperatorMeta('')
    expect(readOperator()).toBeUndefined()
  })

  it('returns nothing while the build placeholder is still in the tag', () => {
    setOperatorMeta('__MORE_OSTENDORF_LINK_OPERATOR__')
    expect(readOperator()).toBeUndefined()
  })

  it.each([
    ['broken JSON', '{"name":'],
    ['an array', '[]'],
    ['a string', '"Erika"'],
    ['null', 'null'],
  ])('returns nothing for %s', (_name, content) => {
    setOperatorMeta(content)
    expect(readOperator()).toBeUndefined()
  })

  it.each(['name', 'street', 'postalCode', 'city', 'email'] as const)(
    'returns nothing when the required field %s is missing',
    (field) => {
      const record: Record<string, string> = { ...MINIMAL_OPERATOR }
      delete record[field]
      setOperatorMeta(JSON.stringify(record))
      expect(readOperator()).toBeUndefined()
    },
  )

  it('returns nothing when a required field is blank', () => {
    setOperatorMeta({ ...MINIMAL_OPERATOR, city: '   ' })
    expect(readOperator()).toBeUndefined()
  })

  it('trims values and leaves out an empty or non string optional field', () => {
    setOperatorMeta(
      JSON.stringify({ ...MINIMAL_OPERATOR, name: '  Erika Example ', phone: '', vatId: 7 }),
    )
    expect(readOperator()).toEqual(MINIMAL_OPERATOR)
  })

  it('reads the tag of the document it is given', () => {
    const other = document.implementation.createHTMLDocument('other')
    const meta = other.createElement('meta')
    meta.name = 'more-ostendorf-link-operator'
    meta.content = JSON.stringify(MINIMAL_OPERATOR)
    other.head.appendChild(meta)
    expect(readOperator(other)).toEqual(MINIMAL_OPERATOR)
    expect(readOperator()).toBeUndefined()
  })

  it('keeps a value with markup as text, so a page prints it escaped', () => {
    const name = '<img src=x onerror=alert(1)> & "Co"'
    setOperatorMeta({ ...MINIMAL_OPERATOR, name })
    expect(readOperator()?.name).toBe(name)
  })
})

describe('addressLines', () => {
  it('lists the street and the postal code with the city', () => {
    expect(addressLines(MINIMAL_OPERATOR)).toEqual(['Example Street 1', '00000 Exampletown'])
  })

  it('adds the country when one is set', () => {
    expect(addressLines(FIXTURE_OPERATOR)).toEqual([
      'Example Street 1',
      '00000 Exampletown',
      'Exampleland',
    ])
  })
})

describe('phone links', () => {
  it('builds a tel link of the dialable characters', () => {
    expect(phoneHref('+00 000 000 0000')).toBe('tel:+000000000000')
    expect(phoneHref('+00 (0) 000-0000000')).toBe('tel:+0000000000000')
  })

  it('builds a wa.me link of the digits only', () => {
    expect(whatsAppHref('+00 000 000 0000')).toBe('https://wa.me/000000000000')
  })
})
