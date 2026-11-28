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

function text(locale: LocaleCode, key: 'title' | 'description' | 'notFound'): string {
  const site = siteMessages[locale]?.site
  if (typeof site !== 'object') throw new Error(`prerender: no site texts for ${locale}`)
  const value = key === 'notFound' ? (site.notFound as { title: string }).title : site[key]
  if (typeof value !== 'string') throw new Error(`prerender: no ${key} text for ${locale}`)
  return value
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
function withHead(content: string, locale: LocaleCode, indexable: boolean): string {
  if (!content.includes(TITLE)) throw new Error('prerender: the template lost its title')
  const title = indexable ? text(locale, 'title') : text(locale, 'notFound')
  const extra = indexable
    ? `<meta name="description" content="${escapeHtml(text(locale, 'description'))}">`
    : '<meta name="robots" content="noindex">'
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
    return { path: file.path, content: withHead(file.content, locale, true) }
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
    out.push({ path: `${locale}/404.html`, content: withHead(page, locale, false) })
  }
  return out
}
