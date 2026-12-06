import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  clearOperatorMeta,
  FIXTURE_OPERATOR,
  MINIMAL_OPERATOR,
  setOperatorMeta,
} from '@/test/operatorFixture'

import {
  contentResponsibleText,
  fact,
  lineEnd,
  lineStart,
  phoneHref,
  readOperator,
  resolveOperator,
  whatsAppHref,
} from './operator'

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

describe('resolveOperator', () => {
  it('returns the operator of the meta tag', () => {
    setOperatorMeta(FIXTURE_OPERATOR)
    expect(resolveOperator()).toEqual(FIXTURE_OPERATOR)
  })

  it('returns nothing in a browser without the data, so the text shows its fallback line', () => {
    expect(resolveOperator()).toBeUndefined()
  })

  it('returns the tokens where there is no document, as in the prerender', () => {
    vi.stubGlobal('document', undefined)
    try {
      expect(resolveOperator()).toBe('tokens')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('fact', () => {
  it('names the token govue fills, in upper snake case', () => {
    expect(fact('tokens', 'name')).toBe('__GOVUE_OPERATOR_NAME__')
    expect(fact('tokens', 'postalCode')).toBe('__GOVUE_OPERATOR_POSTAL_CODE__')
    expect(fact('tokens', 'vatId')).toBe('__GOVUE_OPERATOR_VAT_ID__')
    expect(fact('tokens', 'dataProtection')).toBe('__GOVUE_OPERATOR_DATA_PROTECTION__')
  })

  it('returns the value, or nothing for an optional field that is not set', () => {
    expect(fact(FIXTURE_OPERATOR, 'city')).toBe('Exampletown')
    expect(fact(MINIMAL_OPERATOR, 'phone')).toBe('')
  })

  it('names the line tokens of an optional field', () => {
    expect(lineStart('vatId')).toBe('__GOVUE_OPERATOR_BEGIN_VAT_ID__')
    expect(lineEnd('vatId')).toBe('__GOVUE_OPERATOR_END_VAT_ID__')
  })
})

describe('contentResponsibleText', () => {
  it('returns the person named for it', () => {
    expect(contentResponsibleText(FIXTURE_OPERATOR)).toBe(FIXTURE_OPERATOR.contentResponsible)
  })

  it('falls back to the operator on one line', () => {
    expect(contentResponsibleText(MINIMAL_OPERATOR)).toBe(
      'Erika Example, Example Street 1, 00000 Exampletown',
    )
    expect(contentResponsibleText({ ...MINIMAL_OPERATOR, country: 'Exampleland' })).toBe(
      'Erika Example, Example Street 1, 00000 Exampletown, Exampleland',
    )
  })

  it('names the token of the field for the prerender', () => {
    expect(contentResponsibleText('tokens')).toBe('__GOVUE_OPERATOR_CONTENT_RESPONSIBLE__')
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
