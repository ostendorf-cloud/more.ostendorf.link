<script setup lang="ts">
import { useLanguage } from '@ostendorf-cloud/govue'

import ProfileLayout from '@/components/ProfileLayout.vue'

// The development profile: the shared skeleton with a shell prompt and cursor above the
// title and an arrow at the end of every row.
const { t } = useLanguage()
</script>

<template>
  <ProfileLayout profile="dev" group="dev" :subtitle="t('site.profile.dev.tagline')">
    <template #mark>
      <!-- The prompt is a picture of a shell, not text to read: a screen reader gets the h1. -->
      <p class="dv-prompt" aria-hidden="true">
        <span class="dv-prompt-user">simon@ostendorf</span><span>:~$</span>{{ ' '
        }}<span class="dv-prompt-cmd">whoami</span><span class="dv-cursor" />
      </p>
    </template>

    <template #trail>
      <span class="dv-arrow">&rarr;</span>
    </template>
  </ProfileLayout>
</template>
