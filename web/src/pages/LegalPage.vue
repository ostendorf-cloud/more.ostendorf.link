<script setup lang="ts">
import { computed } from 'vue'
import { GovueLegalPage, useLanguage, type LegalPage } from '@ostendorf-cloud/govue'

import AppLayout from '@/components/AppLayout.vue'
import ImprintTextDe from '@/legal/ImprintTextDe.vue'
import ImprintTextEn from '@/legal/ImprintTextEn.vue'
import PrivacyTextDe from '@/legal/PrivacyTextDe.vue'
import PrivacyTextEn from '@/legal/PrivacyTextEn.vue'

// One page for both legal routes. The layout carries the skip link and the header with the
// language switch, so the shell leaves its own two off. The text is this site's own, one
// component per page and language.
const props = defineProps<{ page: Exclude<LegalPage, 'terms' | 'agreement'> }>()

const { locale } = useLanguage()

const texts = {
  imprint: { de: ImprintTextDe, en: ImprintTextEn },
  privacy: { de: PrivacyTextDe, en: PrivacyTextEn },
} as const

const text = computed(() => texts[props.page][locale.value === 'de' ? 'de' : 'en'])
</script>

<template>
  <AppLayout :path="`/${page}`">
    <!-- lg-root marks the page for legal.css: the neutral look, and the growth that keeps the
         footer at the bottom, because this wrapper hides main from govue's #app > main rule. -->
    <div class="lg-root">
      <GovueLegalPage :page="page" :skip-link="false" :language-switch="false">
        <component :is="text" />
      </GovueLegalPage>
    </div>
  </AppLayout>
</template>
