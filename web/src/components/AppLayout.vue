<script setup lang="ts">
import { GovueFooter, GovueSkipLink } from '@ostendorf-cloud/govue'

import AppHeader from './AppHeader.vue'

// Skip link, header, the page and the footer: the frame of every page, the footer with the
// legal links included.
defineProps<{
  /** The route path of the page without a language prefix, for the language switch. */
  path: string
  /** The profile of the page, for the profile switch in the header. */
  profile?: 'vtech' | 'dev'
}>()
</script>

<template>
  <GovueSkipLink />
  <AppHeader :path="path" :profile="profile" />
  <slot />
  <GovueFooter :legal="['imprint', 'privacy']" />
</template>
