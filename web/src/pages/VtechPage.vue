<script setup lang="ts">
import { useLanguage } from '@ostendorf-cloud/govue'

import EqualizerLogo from '@/components/EqualizerLogo.vue'
import ProfileLayout from '@/components/ProfileLayout.vue'

// The event technology profile: the shared skeleton with the stage lights, the equalizer logo
// and a level meter on every row.
const { t } = useLanguage()
</script>

<template>
  <ProfileLayout
    profile="vtech"
    group="event"
    :subtitle="t('site.profile.vtech.subtitle')"
    :detail="t('site.profile.vtech.services')"
  >
    <template #backdrop>
      <!-- The beams are decoration behind the page. -->
      <div class="vt-stage" aria-hidden="true">
        <span class="vt-beam" />
        <span class="vt-beam" />
        <span class="vt-beam" />
        <span class="vt-beam" />
      </div>
    </template>

    <template #mark>
      <EqualizerLogo :label="t('site.profile.vtech.logo')" />
    </template>

    <template #trail>
      <span class="vt-meter"><span /><span /><span /><span /><span /></span>
    </template>
  </ProfileLayout>
</template>
