import { createApp, h } from 'vue'
import { localeFromPath, useTheme } from '@ostendorf-cloud/govue'

import { installLanguage } from './lib/language'
import { pageFor, THEME_NAME } from './lib/site'
import './styles.css'

// The prerendered page is a plain document and the first paint of the theme comes from the
// server's boot script. This call brings govue's reactive theme state in line with what that
// script wrote, with the same default storage key and no pinned mode: the page follows the
// operating system until the visitor picks one.
useTheme({ theme: THEME_NAME, mode: 'system' })

const pathname = window.location.pathname
// createApp, never createSSRApp: the markup knows no stored choice and no browser language.
const app = createApp({ render: () => h(pageFor(pathname)) })
installLanguage(app, localeFromPath(pathname) ?? 'de')
app.mount('#app')
