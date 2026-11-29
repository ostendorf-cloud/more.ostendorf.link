import { fireEvent, render, screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { createGovueI18n } from '@ostendorf-cloud/govue'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { siteMessages } from '@/lib/texts'

import ProfileSwitch from './ProfileSwitch.vue'

type Lang = 'de' | 'en'
type Profile = 'vtech' | 'dev'

const names = {
  de: { label: 'Profil', vtech: 'Veranstaltungstechnik', dev: 'Entwicklung' },
  en: { label: 'Profile', vtech: 'Event technology', dev: 'Development' },
} as const

const SLIDE_MS = 180
const RECOVER_MS = 3000

function renderSwitch(current: Profile, locale: Lang, navigate?: (href: string) => void) {
  return render(ProfileSwitch, {
    props: { current, navigate },
    global: {
      plugins: [
        createGovueI18n({
          locale,
          formality: 'formal',
          storage: { kind: 'cookie' },
          messages: siteMessages,
        }),
      ],
    },
  })
}

/** jsdom has no matchMedia. The switch treats that as reduced motion, so a test sets it. */
function stubReducedMotion(reduced: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  })
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
  vi.useRealTimers()
})

describe('the profile switch', () => {
  describe.each(['de', 'en'] as const)('in %s', (locale) => {
    it('is a named navigation with one link per profile', () => {
      renderSwitch('vtech', locale)
      const nav = screen.getByRole('navigation', { name: names[locale].label })
      const links = within(nav).getAllByRole('link')
      expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
        names[locale].vtech,
        names[locale].dev,
      ])
    })

    it('links each profile in the language of the page', () => {
      renderSwitch('dev', locale)
      expect(screen.getByRole('link', { name: names[locale].vtech })).toHaveAttribute(
        'href',
        `/${locale}/vtech`,
      )
      expect(screen.getByRole('link', { name: names[locale].dev })).toHaveAttribute(
        'href',
        `/${locale}/dev`,
      )
    })

    it.each(['vtech', 'dev'] as const)('announces %s as the current page', (current) => {
      renderSwitch(current, locale)
      const other = current === 'vtech' ? 'dev' : 'vtech'
      expect(screen.getByRole('link', { name: names[locale][current] })).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(screen.getByRole('link', { name: names[locale][other] })).not.toHaveAttribute(
        'aria-current',
      )
    })
  })

  it('names each link by the full profile and draws a short name beside it', () => {
    const { container } = renderSwitch('vtech', 'de')
    const [first] = container.querySelectorAll('.ps-option')
    expect(first?.querySelector('.ps-full')).toHaveTextContent('Veranstaltungstechnik')
    expect(first?.querySelector('.ps-short')).toHaveTextContent('Technik')
    // The visible short name is part of the accessible name, as WCAG 2.5.3 asks.
    expect(first?.getAttribute('aria-label')?.toLowerCase()).toContain('technik')
  })

  it('puts the thumb under the current profile', () => {
    const { container, unmount } = renderSwitch('vtech', 'en')
    expect(container.querySelector('.ps')).toHaveAttribute('data-position', 'vtech')
    expect(container.querySelector('.ps-thumb')).toHaveAttribute('aria-hidden', 'true')
    unmount()
    const dev = renderSwitch('dev', 'en')
    expect(dev.container.querySelector('.ps')).toHaveAttribute('data-position', 'dev')
  })

  describe('with a keyboard', () => {
    beforeEach(() => stubReducedMotion(false))

    it('reaches the other profile with Tab and follows it with Enter after the slide', async () => {
      vi.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      const navigate = vi.fn()
      const { container } = renderSwitch('vtech', 'en', navigate)

      await user.tab()
      expect(screen.getByRole('link', { name: 'Event technology' })).toHaveFocus()
      await user.tab()
      const dev = screen.getByRole('link', { name: 'Development' })
      expect(dev).toHaveFocus()

      await user.keyboard('{Enter}')
      // The thumb moves at once, the page follows when the slide is done.
      expect(container.querySelector('.ps')).toHaveAttribute('data-position', 'dev')
      expect(navigate).not.toHaveBeenCalled()
      vi.advanceTimersByTime(SLIDE_MS)
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/en/dev')
    })

    it('follows the link of the language of the page', async () => {
      vi.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      const navigate = vi.fn()
      renderSwitch('dev', 'de', navigate)
      await user.click(screen.getByRole('link', { name: 'Veranstaltungstechnik' }))
      vi.advanceTimersByTime(SLIDE_MS)
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/de/vtech')
    })

    it('does nothing when the current profile is chosen', async () => {
      vi.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      const navigate = vi.fn()
      const { container } = renderSwitch('vtech', 'en', navigate)
      await user.click(screen.getByRole('link', { name: 'Event technology' }))
      vi.advanceTimersByTime(SLIDE_MS * 2)
      expect(navigate).not.toHaveBeenCalled()
      expect(container.querySelector('.ps')).toHaveAttribute('data-position', 'vtech')
    })

    describe('when the load never completes', () => {
      // The fake navigate leaves the page in place, as a stopped load does.
      async function slideAndStay() {
        vi.useFakeTimers()
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
        const navigate = vi.fn()
        const { container } = renderSwitch('vtech', 'en', navigate)
        await user.click(screen.getByRole('link', { name: 'Development' }))
        vi.advanceTimersByTime(SLIDE_MS)
        expect(navigate).toHaveBeenCalledTimes(1)
        const track = container.querySelector('.ps')
        expect(track).toHaveAttribute('data-position', 'dev')
        return { user, navigate, track }
      }

      it('puts the thumb back and works again after the recovery time', async () => {
        const { user, navigate, track } = await slideAndStay()
        vi.advanceTimersByTime(RECOVER_MS)
        await nextTick()
        expect(track).toHaveAttribute('data-position', 'vtech')
        await user.click(screen.getByRole('link', { name: 'Development' }))
        vi.advanceTimersByTime(SLIDE_MS)
        expect(navigate).toHaveBeenCalledTimes(2)
        expect(navigate).toHaveBeenLastCalledWith('/en/dev')
      })

      it('puts the thumb back when the visitor returns to the tab', async () => {
        const { track } = await slideAndStay()
        document.dispatchEvent(new Event('visibilitychange'))
        await nextTick()
        expect(track).toHaveAttribute('data-position', 'vtech')
      })

      it('puts the thumb back when the page comes from the back forward cache', async () => {
        const { track } = await slideAndStay()
        window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
        await nextTick()
        expect(track).toHaveAttribute('data-position', 'vtech')
      })

      it('ignores a tab that goes hidden during the slide and still follows the link', async () => {
        vi.useFakeTimers()
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
        const navigate = vi.fn()
        const { container } = renderSwitch('vtech', 'en', navigate)
        await user.click(screen.getByRole('link', { name: 'Development' }))
        vi.advanceTimersByTime(SLIDE_MS / 2)
        const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
        document.dispatchEvent(new Event('visibilitychange'))
        await nextTick()
        expect(container.querySelector('.ps')).toHaveAttribute('data-position', 'dev')
        vi.advanceTimersByTime(SLIDE_MS / 2)
        expect(navigate).toHaveBeenCalledExactlyOnceWith('/en/dev')
        state.mockRestore()
      })

      it('keeps the thumb while the tab is hidden and puts it back when it shows again', async () => {
        const { track } = await slideAndStay()
        const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
        document.dispatchEvent(new Event('visibilitychange'))
        await nextTick()
        expect(track).toHaveAttribute('data-position', 'dev')
        state.mockReturnValue('visible')
        document.dispatchEvent(new Event('visibilitychange'))
        await nextTick()
        expect(track).toHaveAttribute('data-position', 'vtech')
        state.mockRestore()
      })

      it('keeps the thumb during the slide when the tab stays visible', async () => {
        vi.useFakeTimers()
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
        const { container } = renderSwitch('vtech', 'en', vi.fn())
        await user.click(screen.getByRole('link', { name: 'Development' }))
        vi.advanceTimersByTime(SLIDE_MS / 2)
        expect(container.querySelector('.ps')).toHaveAttribute('data-position', 'dev')
      })
    })

    it('leaves a modified click to the browser', async () => {
      const navigate = vi.fn()
      const { container } = renderSwitch('vtech', 'en', navigate)
      // The listener runs after the component's own, and stops jsdom from navigating.
      let prevented: boolean | undefined
      container.addEventListener('click', (event) => {
        prevented = event.defaultPrevented
        event.preventDefault()
      })
      await fireEvent.click(screen.getByRole('link', { name: 'Development' }), { ctrlKey: true })
      expect(prevented).toBe(false)
      expect(navigate).not.toHaveBeenCalled()
    })
  })

  describe('with reduced motion', () => {
    it('follows the link at once and does not wait for a slide', async () => {
      stubReducedMotion(true)
      vi.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      const navigate = vi.fn()
      renderSwitch('vtech', 'en', navigate)
      await user.click(screen.getByRole('link', { name: 'Development' }))
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/en/dev')
    })

    it('treats a browser that cannot tell as reduced motion', async () => {
      const navigate = vi.fn()
      renderSwitch('dev', 'en', navigate)
      await userEvent.click(screen.getByRole('link', { name: 'Event technology' }))
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/en/vtech')
    })
  })
})
