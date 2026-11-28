import { describe, expect, it } from 'vitest'

import HomePage from '@/pages/HomePage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'

import { pageFor, routeDefs, sourcePath } from './site'

describe('sourcePath', () => {
  it.each([
    ['/de/', '/'],
    ['/de', '/'],
    ['/en/', '/'],
    ['/en/imprint', '/imprint'],
    ['/en/imprint/', '/imprint'],
    ['/nowhere', '/nowhere'],
  ])('%s is %s', (input, want) => {
    expect(sourcePath(input)).toBe(want)
  })
})

describe('pageFor', () => {
  it('renders the start page in both languages', () => {
    expect(pageFor('/de/')).toBe(HomePage)
    expect(pageFor('/en/')).toBe(HomePage)
  })

  it('has a page for each legal route and none for terms', () => {
    expect(pageFor('/de/imprint')).not.toBe(NotFoundPage)
    expect(pageFor('/en/privacy')).not.toBe(NotFoundPage)
    expect(pageFor('/de/terms')).toBe(NotFoundPage)
    expect(routeDefs.map((r) => r.path)).toEqual(['/', '/imprint', '/privacy'])
  })

  it('renders the not found page for an unknown path', () => {
    expect(pageFor('/de/terms')).toBe(NotFoundPage)
    expect(pageFor('/404')).toBe(NotFoundPage)
  })
})
