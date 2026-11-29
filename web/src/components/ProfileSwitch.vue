<script setup lang="ts">
import { computed } from 'vue'
import { localizedPath, useLanguage, type LocaleCode } from '@ostendorf-cloud/govue'

// The link from one profile to the other, in the language of the visitor. It is a real link,
// so it works without script. The page names the profile it leads to.
const props = defineProps<{
  to: 'vtech' | 'dev'
}>()

const { locale, t } = useLanguage()

const href = computed(() => localizedPath(`/${props.to}`, locale.value as LocaleCode))
const label = computed(() => t(props.to === 'dev' ? 'site.switch.toDev' : 'site.switch.toVtech'))
</script>

<template>
  <a :href="href" data-testid="profile-switch">{{ label }}</a>
</template>
