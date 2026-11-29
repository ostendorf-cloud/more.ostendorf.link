/**
 * The SSR entry of the prerender, the shape govue-prerender --out-dir takes: one page per
 * public route and language, the sitemap and the 404 page of each language. Run through
 * "task prerender" after "task web:build" has written the bundle and the template into
 * cmd/website/dist.
 *
 * The head carries no favicon link, no theme-color tag and no theme boot script: govue's
 * frontend server injects them at startup and refuses a page that has one already.
 */
import { h } from 'vue'
import { localeCodes, useTheme, type LocaleCode } from '@ostendorf-cloud/govue'
import {
  DEFAULT_PLACEHOLDER,
  HEAD_PLACEHOLDER,
  injectIntoTemplate,
  localizedFiles,
  render,
  type PrerenderFile,
} from '@ostendorf-cloud/govue/server'

import { installLanguage } from '../src/lib/language'
import { ORIGIN, pageFor, routeDefs, THEME_NAME } from '../src/lib/site'
import { siteMessages } from '../src/lib/texts'

// The same call main.ts makes, so the theme switch is prerendered on the state it will be
// in once the bundle has loaded. There is no document here, so only the state is set.
useTheme({ theme: THEME_NAME, mode: 'system' })

const TITLE = '<title>Simon Ostendorf</title>'

type PageKind = 'vtech' | 'dev' | 'imprint' | 'privacy' | 'notFound'

/** The text at a dotted key under `site`, such as `pageTitle.imprint`. */
function text(locale: LocaleCode, key: string): string {
  let node: unknown = siteMessages[locale]?.site
  for (const part of key.split('.')) {
    node =
      typeof node === 'object' && node !== null
        ? (node as Record<string, unknown>)[part]
        : undefined
  }
  if (typeof node !== 'string') throw new Error(`prerender: no site.${key} text for ${locale}`)
  return node
}

/** The page of a prerendered file: `de/imprint/index.html` is the imprint. */
function kindOf(path: string): PageKind {
  if (path.includes('/vtech/')) return 'vtech'
  if (path.includes('/dev/')) return 'dev'
  if (path.includes('/imprint/')) return 'imprint'
  if (path.includes('/privacy/')) return 'privacy'
  throw new Error(`prerender: no page kind for ${path}`)
}

function renderPath(path: string, locale: LocaleCode): Promise<string> {
  return render(
    { render: () => h(pageFor(path)) },
    { setup: (app) => installLanguage(app, locale) },
  )
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

/** The title and the description of a page, written over the template's fixed title. */
function withHead(content: string, locale: LocaleCode, kind: PageKind): string {
  if (!content.includes(TITLE)) throw new Error('prerender: the template lost its title')
  const brand = text(locale, 'title')
  const title =
    kind === 'notFound'
      ? text(locale, 'notFound.title')
      : `${text(locale, `pageTitle.${kind}`)} | ${brand}`
  const description =
    kind === 'vtech' || kind === 'dev'
      ? text(locale, `profile.${kind}.description`)
      : text(locale, 'description')
  const extra =
    kind === 'notFound'
      ? '<meta name="robots" content="noindex">'
      : `<meta name="description" content="${escapeHtml(description)}">`
  return content.replace(TITLE, `<title>${escapeHtml(title)}</title>\n    ${extra}`)
}

export async function files(template: string): Promise<PrerenderFile[]> {
  const pages = await localizedFiles(routeDefs, {
    origin: ORIGIN,
    template,
    render: (variant) => renderPath(variant.source, variant.locale),
  })
  const out: PrerenderFile[] = pages.map((file) => {
    if (!file.path.endsWith('.html')) return file
    const locale = file.path.split('/')[0] as LocaleCode
    return { path: file.path, content: withHead(file.content, locale, kindOf(file.path)) }
  })

  // The 404 page of each language answers no route, so it is not in the sitemap.
  for (const locale of localeCodes) {
    const html = await renderPath('/404', locale)
    const page = injectIntoTemplate(
      injectIntoTemplate(
        template.replace(/<html lang="[^"]*"/, `<html lang="${locale}"`),
        '',
        HEAD_PLACEHOLDER,
      ),
      html,
      DEFAULT_PLACEHOLDER,
    )
    out.push({ path: `${locale}/404.html`, content: withHead(page, locale, 'notFound') })
  }
  return out
}
