import { describe, expect, it } from 'vitest'

import DevPage from '@/pages/DevPage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import VtechPage from '@/pages/VtechPage.vue'

import { pageFor, routeDefs, sourcePath } from './site'

describe('sourcePath', () => {
  it.each([
    ['/de/', '/'],
    ['/de', '/'],
    ['/en/', '/'],
    ['/de/vtech', '/vtech'],
    ['/en/dev/', '/dev'],
    ['/en/imprint', '/imprint'],
    ['/en/imprint/', '/imprint'],
    ['/nowhere', '/nowhere'],
  ])('%s is %s', (input, want) => {
    expect(sourcePath(input)).toBe(want)
  })
})

describe('pageFor', () => {
  it.each(['/de/vtech', '/en/vtech'])('renders the event technology profile at %s', (path) => {
    expect(pageFor(path)).toBe(VtechPage)
  })

  it.each(['/de/dev', '/en/dev'])('renders the development profile at %s', (path) => {
    expect(pageFor(path)).toBe(DevPage)
  })

  it('has a page for each legal route and none for terms', () => {
    expect(pageFor('/de/imprint')).not.toBe(NotFoundPage)
    expect(pageFor('/en/privacy')).not.toBe(NotFoundPage)
    expect(pageFor('/de/terms')).toBe(NotFoundPage)
  })

  it('has no page at the language root, the server redirects it', () => {
    expect(pageFor('/de/')).toBe(NotFoundPage)
    expect(pageFor('/en')).toBe(NotFoundPage)
    expect(routeDefs.map((r) => r.path)).toEqual(['/vtech', '/dev', '/imprint', '/privacy'])
  })

  it('renders the not found page for an unknown path', () => {
    expect(pageFor('/de/terms')).toBe(NotFoundPage)
    expect(pageFor('/404')).toBe(NotFoundPage)
  })
})
