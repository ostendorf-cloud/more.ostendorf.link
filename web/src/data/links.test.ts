import { describe, expect, it } from 'vitest'

import { groups } from './links'

function linksOf(id: 'event' | 'dev') {
  const group = groups.find((g) => g.id === id)
  if (group === undefined) throw new Error(`no group ${id}`)
  return group.links
}

function hrefs(id: 'event' | 'dev'): string[] {
  return linksOf(id).map((l) => l.href)
}

describe('link groups', () => {
  it('lists event technology first and development second', () => {
    expect(groups.map((g) => g.id)).toEqual(['event', 'dev'])
  })

  it('keeps the event technology links in their order', () => {
    expect(hrefs('event')).toEqual([
      'tel:+4915730971784',
      'https://wa.me/4915730971784',
      'https://instagram.com/simonostendorf.vtech',
      'https://ostendorf.tech',
      'mailto:simon@ostendorf.tech',
      'https://facebook.com/simonostendorf.vtech/',
    ])
  })

  it('puts Facebook last in the event technology group', () => {
    const links = linksOf('event')
    expect(links[links.length - 1]?.id).toBe('event-facebook')
  })

  it('keeps the development links in their order', () => {
    expect(hrefs('dev')).toEqual([
      'https://ostendorf.dev',
      'mailto:simon@ostendorf.dev',
      'https://linkedin.com/in/simonostendorf',
      'https://github.com/simonostendorf',
    ])
  })

  it('lists no Facebook and no ostendorf.tech address in the development group', () => {
    const everything = JSON.stringify(linksOf('dev'))
    expect(everything).not.toMatch(/facebook/i)
    expect(everything).not.toContain('ostendorf.tech')
  })

  it('does not link the event technology address or site in the development group', () => {
    for (const link of linksOf('dev')) {
      expect(link.href).not.toContain('simon-ostendorf.de')
      expect(link.handle).not.toContain('simon-ostendorf.de')
    }
  })

  it('links WhatsApp to the digits of the tel number, country code included', () => {
    const digits = (value: string) => value.replace(/\D/g, '')
    const whatsapp = linksOf('event').find((l) => l.id === 'event-whatsapp')
    const phone = linksOf('event').find((l) => l.id === 'event-phone')
    if (whatsapp === undefined || phone === undefined) throw new Error('missing link')
    expect(phone.href).toMatch(/^tel:\+\d+$/)
    expect(whatsapp.href).toBe(`https://wa.me/${digits(phone.href)}`)
  })

  it('gives every link a unique id', () => {
    const ids = groups.flatMap((g) => g.links.map((l) => l.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})
