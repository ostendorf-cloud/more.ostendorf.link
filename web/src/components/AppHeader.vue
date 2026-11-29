<script setup lang="ts">
import { computed } from 'vue'
import {
  GovueHeader,
  GovueLanguageSwitch,
  GovueThemeSwitch,
  localizedPath,
  useLanguage,
  type LocaleCode,
} from '@ostendorf-cloud/govue'

import { START_PATH } from '@/lib/paths'

import ProfileSwitch from './ProfileSwitch.vue'

// The header of every page. The narrow setup below 1024px is the cycle theme button and the
// link to the other language only, so the row stays one row on a phone. From 1024px the
// compact switch and every language link. Both are real links, so the switch works without
// script.
//
// A profile page also gets the profile switch. It sits in the navigation slot, placed at the
// end of the row next to the theme switch, and drops to a row of its own below 480px.
const props = defineProps<{
  /** The route path of the page without a language prefix, such as `/imprint`. */
  path: string
  /** The profile of the page. The legal pages have none and show no profile switch. */
  profile?: 'vtech' | 'dev'
}>()

const { locale, t } = useLanguage()

const home = computed(() => localizedPath(START_PATH, locale.value as LocaleCode))

function linkFor(code: string): string {
  return localizedPath(props.path, code as LocaleCode)
}
</script>

<template>
  <GovueHeader nav-placement="end">
    <template #brand>
      <a :href="home" class="font-semibold text-text">{{ t('site.brand') }}</a>
    </template>
    <template v-if="profile" #default>
      <ProfileSwitch :current="profile" />
    </template>
    <template #theme>
      <span class="contents lg:hidden"><GovueThemeSwitch cycle /></span>
      <span class="hidden lg:contents"><GovueThemeSwitch compact /></span>
    </template>
    <template #actions>
      <span class="contents lg:hidden">
        <GovueLanguageSwitch :link-for="linkFor" others-only />
      </span>
      <span class="hidden lg:contents"><GovueLanguageSwitch :link-for="linkFor" /></span>
    </template>
  </GovueHeader>
</template>
