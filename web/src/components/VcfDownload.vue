<script setup lang="ts">
import { useLanguage } from '@ostendorf-cloud/govue'

// The contact download. govue has no link variant of its button, so each profile styles it
// through its own class. It is a real link with the download attribute: it works without
// script and the server names the file.
defineProps<{
  /** The profile class prefix, `vt` or `dv`. */
  profile: 'vt' | 'dv'
}>()

const { t } = useLanguage()
</script>

<template>
  <div :class="`${profile}-save`">
    <a href="/contact.vcf" download :class="`${profile}-vcf`" data-testid="vcf-download">
      {{ t('site.vcf.button') }}
    </a>
    <p :class="`${profile}-hint`">{{ t('site.vcf.hint') }}</p>
  </div>
</template>
