<script setup lang="ts">
import type { IconName } from '@/data/links'

// Simple line pictograms drawn for this page, one inline SVG per name. They take the text
// colour, so they follow the theme in both modes, and they are decorative: the label next
// to each one carries the meaning.
defineProps<{ name: IconName }>()
</script>

<template>
  <svg
    class="size-6 shrink-0"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'instagram'">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" />
    </template>
    <template v-else-if="name === 'facebook'">
      <circle cx="12" cy="12" r="9" />
      <path d="M12.5 20v-9a3.5 3.5 0 0 1 3.5-3.5M9.5 12h6" />
    </template>
    <template v-else-if="name === 'whatsapp'">
      <path d="M4 20l1.3-4.2A8.5 8.5 0 1 1 8.2 18.7L4 20z" />
      <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z" />
    </template>
    <template v-else-if="name === 'website'">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </template>
    <template v-else-if="name === 'email'">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </template>
    <template v-else-if="name === 'phone'">
      <path
        d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"
      />
    </template>
    <template v-else-if="name === 'github'">
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <path d="M6 8.5v7M18 10.5c0 4-6 3-11 6.5" />
    </template>
    <template v-else-if="name === 'linkedin'">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 10.5V16M8 7.5v.01M11.5 16v-5.5M11.5 13c0-1.7 1-2.5 2.3-2.5S16 11.3 16 13v3" />
    </template>
  </svg>
</template>
