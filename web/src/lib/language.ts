import type { App } from 'vue'
import { createGovueI18n } from '@ostendorf-cloud/govue'

import { siteMessages } from './texts'

/**
 * Installs the language layer the same way in the browser and in the prerender, so both say
 * the same. The server reads the choice from a cookie, and the site addresses the visitor
 * with the formal German register.
 */
export function installLanguage(app: App, locale: string): void {
  app.use(
    createGovueI18n({
      locale,
      formality: 'formal',
      storage: { kind: 'cookie' },
      messages: siteMessages,
    }),
  )
}
