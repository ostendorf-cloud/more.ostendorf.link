import { render } from '@testing-library/vue'
import { describe, expect, it } from 'vitest'

import { FIXTURE_OPERATOR, MINIMAL_OPERATOR } from '@/test/operatorFixture'

import OperatorAddress from './OperatorAddress.vue'
import OperatorContact from './OperatorContact.vue'

// The prerender renders the tokens that govue's operator.Fill replaces. These tests pin the
// markup around them: a token only in text, never in an attribute, and an optional part between
// its begin and end token with nothing between the tokens and the part.

const labels = { phoneLabel: 'Phone:', emailLabel: 'Email:' }

describe('the operator block of the prerender', () => {
  it('writes the address as tokens, the optional country between its line tokens', () => {
    const { container } = render(OperatorAddress, { props: { operator: 'tokens' } })
    expect(container.innerHTML).toContain(
      '__GOVUE_OPERATOR_NAME__<br>__GOVUE_OPERATOR_STREET__<br>__GOVUE_OPERATOR_POSTAL_CODE__ ' +
        '__GOVUE_OPERATOR_CITY____GOVUE_OPERATOR_BEGIN_COUNTRY__<br>__GOVUE_OPERATOR_COUNTRY__' +
        '__GOVUE_OPERATOR_END_COUNTRY__',
    )
  })

  it('writes the contact as text with no link and no token in an attribute', () => {
    const { container } = render(OperatorContact, { props: { operator: 'tokens', ...labels } })
    expect(container.querySelectorAll('a')).toHaveLength(0)
    expect(container.innerHTML).toContain('__GOVUE_OPERATOR_BEGIN_PHONE__')
    expect(container.innerHTML).toContain('__GOVUE_OPERATOR_END_PHONE__')
    expect(container.textContent).toContain('__GOVUE_OPERATOR_EMAIL__')
    for (const el of container.querySelectorAll('*')) {
      for (const attr of el.attributes) {
        expect(attr.value).not.toContain('__GOVUE_OPERATOR_')
      }
    }
  })
})

describe('the operator block of the browser', () => {
  it('writes the same lines with the values, and the links', () => {
    const { container } = render(OperatorContact, {
      props: { operator: FIXTURE_OPERATOR, ...labels },
    })
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['tel:+000000000000', 'mailto:contact@example.org'])
    expect(container.textContent).not.toContain('__GOVUE_OPERATOR_')
  })

  it('leaves the phone line and the country out when they are not set', () => {
    const contact = render(OperatorContact, { props: { operator: MINIMAL_OPERATOR, ...labels } })
    expect(contact.container.textContent).not.toContain('Phone:')
    const address = render(OperatorAddress, { props: { operator: MINIMAL_OPERATOR } })
    expect(address.container.querySelectorAll('br')).toHaveLength(2)
  })
})
