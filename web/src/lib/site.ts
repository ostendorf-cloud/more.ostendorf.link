import type { Component } from 'vue'
import { localeFromPath, type RouteDef } from '@ostendorf-cloud/govue'

import HomePage from '@/pages/HomePage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'

/** The origin of canonical, hreflang and sitemap links. */
export const ORIGIN = 'https://more.ostendorf.link'

/** The theme this site ships. index.html names the same one on its html tag. */
export const THEME_NAME = 'link'

/** The public routes: the start page now, the legal pages join them with their own step. */
export const routeDefs: RouteDef[] = [{ path: '/', public: true }]

const pages: Record<string, Component> = {
  '/': HomePage,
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
