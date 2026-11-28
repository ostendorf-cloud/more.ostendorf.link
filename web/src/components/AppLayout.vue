<script setup lang="ts">
import { GovueFooter, GovueSkipLink } from '@ostendorf-cloud/govue'

import AppHeader from './AppHeader.vue'

// Skip link, header, the page and the footer: the frame of every page, the footer with the
// legal links included.
defineProps<{
  /** The route path of the page without a language prefix, for the language switch. */
  path: string
}>()
</script>

<template>
  <GovueSkipLink />
  <AppHeader :path="path" />
  <slot />
  <GovueFooter :legal="['imprint', 'privacy']" />
</template>
