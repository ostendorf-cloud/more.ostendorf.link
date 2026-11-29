<script setup lang="ts">
import { GovuePage, useLanguage } from '@ostendorf-cloud/govue'

import AppLayout from '@/components/AppLayout.vue'
import EqualizerLogo from '@/components/EqualizerLogo.vue'
import LinkIcon from '@/components/LinkIcon.vue'
import ProfileSwitch from '@/components/ProfileSwitch.vue'
import VcfDownload from '@/components/VcfDownload.vue'
import { groupOf, labelOf } from '@/lib/links'

// The event technology profile: the links of the event group as channel strips.
const { t } = useLanguage()
const group = groupOf('event')
</script>

<template>
  <AppLayout path="/vtech">
    <GovuePage>
      <div class="vt-root">
        <!-- The beams are decoration behind the page. -->
        <div class="vt-stage" aria-hidden="true">
          <span class="vt-beam" />
          <span class="vt-beam" />
          <span class="vt-beam" />
          <span class="vt-beam" />
        </div>

        <div class="vt-card">
          <div class="vt-switch"><ProfileSwitch to="dev" /></div>

          <header class="vt-hero">
            <EqualizerLogo :label="t('site.profile.vtech.logo')" />
            <h1 class="vt-title">{{ t('site.title') }}</h1>
            <p class="vt-subtitle">{{ t('site.profile.vtech.subtitle') }}</p>
            <p class="vt-services">{{ t('site.profile.vtech.services') }}</p>
          </header>

          <nav :aria-label="t('site.group.event')">
            <ul class="vt-links">
              <li v-for="(link, index) in group.links" :key="link.id">
                <a :href="link.href" class="vt-link">
                  <span class="vt-channel" aria-hidden="true">{{
                    String(index + 1).padStart(2, '0')
                  }}</span>
                  <LinkIcon :name="link.icon" class="vt-icon" />
                  <span class="vt-text">
                    <span class="vt-label">{{ labelOf(link, t) }}</span>
                    <span class="vt-handle">{{ link.handle }}</span>
                  </span>
                  <span class="vt-meter" aria-hidden="true">
                    <span /><span /><span /><span /><span />
                  </span>
                </a>
              </li>
            </ul>
          </nav>

          <VcfDownload profile="vt" />
        </div>
      </div>
    </GovuePage>
  </AppLayout>
</template>
