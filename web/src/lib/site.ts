import { h, type Component } from 'vue'
import { legalRouteDefs, localeFromPath, type RouteDef } from '@ostendorf-cloud/govue'

import { START_PATH } from '@/lib/paths'
import DevPage from '@/pages/DevPage.vue'
import LegalPage from '@/pages/LegalPage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import VtechPage from '@/pages/VtechPage.vue'

/** The origin of canonical, hreflang and sitemap links. */
export const ORIGIN = 'https://more.ostendorf.link'

/** The theme this site ships. index.html names the same one on its html tag. */
export const THEME_NAME = 'link'

/**
 * The public routes: the two profiles and the two legal pages. The site sells nothing, so no
 * terms. The language root is no page: the server redirects it to the start profile.
 */
export const routeDefs: RouteDef[] = [
  { path: START_PATH, public: true },
  { path: '/dev', public: true },
  ...legalRouteDefs({}),
]

const pages: Record<string, Component> = {
  [START_PATH]: VtechPage,
  '/dev': DevPage,
  '/imprint': { render: () => h(LegalPage, { page: 'imprint' }) },
  '/privacy': { render: () => h(LegalPage, { page: 'privacy' }) },
}

/** The path without its language prefix: `/de/` is `/`, `/en/imprint` is `/imprint`. */
export function sourcePath(pathname: string): string {
  const code = localeFromPath(pathname)
  if (code === undefined) return pathname
  const rest = pathname.slice(code.length + 1)
  return rest === '' ? '/' : rest.length > 1 && rest.endsWith('/') ? rest.slice(0, -1) : rest
}

/** The page of a path, the not found page for a path no route names. */
export function pageFor(pathname: string): Component {
  return pages[sourcePath(pathname)] ?? NotFoundPage
}
