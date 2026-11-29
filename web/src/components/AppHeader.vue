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

// The header of every page. The narrow setup below 1024px is the cycle theme button and the
// link to the other language only, so the row stays one row on a phone. From 1024px the
// compact switch and every language link. Both are real links, so the switch works without
// script.
const props = defineProps<{
  /** The route path of the page without a language prefix, such as `/imprint`. */
  path: string
}>()

const { locale, t } = useLanguage()

const home = computed(() => localizedPath(START_PATH, locale.value as LocaleCode))

function linkFor(code: string): string {
  return localizedPath(props.path, code as LocaleCode)
}
</script>

<template>
  <GovueHeader>
    <template #brand>
      <a :href="home" class="font-semibold text-text">{{ t('site.brand') }}</a>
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
