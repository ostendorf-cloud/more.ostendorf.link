<script setup lang="ts">
import { useLanguage } from '@ostendorf-cloud/govue'

// The contact download. govue has no link variant of its button, so it takes the classes of
// the shared profile skeleton. It is a real link with the download attribute: it works without
// script and the server names the file.
const { t } = useLanguage()
</script>

<template>
  <div class="pf-save">
    <a href="/contact.vcf" download class="pf-vcf" data-testid="vcf-download">
      {{ t('site.vcf.button') }}
    </a>
    <p class="pf-hint">{{ t('site.vcf.hint') }}</p>
  </div>
</template>
