<script setup lang="ts">
import { computed } from 'vue'
import { GovuePage, localizedPath, useLanguage, type LocaleCode } from '@ostendorf-cloud/govue'

import AppLayout from '@/components/AppLayout.vue'
import { START_PATH } from '@/lib/paths'

const { locale, t } = useLanguage()
const home = computed(() => localizedPath(START_PATH, locale.value as LocaleCode))
</script>

<template>
  <!-- No route names this page, so the language switch goes to the start page. -->
  <AppLayout :path="START_PATH">
    <GovuePage :title="t('site.notFound.title')">
      <p class="text-base text-text">{{ t('site.notFound.text') }}</p>
      <a
        :href="home"
        class="inline-flex min-h-11 items-center self-start text-base text-accent-text hover:underline"
      >
        {{ t('site.notFound.home') }}
      </a>
    </GovuePage>
  </AppLayout>
</template>
