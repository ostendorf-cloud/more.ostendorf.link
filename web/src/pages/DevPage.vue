<script setup lang="ts">
import { GovuePage, useLanguage } from '@ostendorf-cloud/govue'

import AppLayout from '@/components/AppLayout.vue'
import LinkIcon from '@/components/LinkIcon.vue'
import ProfileSwitch from '@/components/ProfileSwitch.vue'
import VcfDownload from '@/components/VcfDownload.vue'
import { groupOf, labelOf } from '@/lib/links'

// The development profile: the links of the dev group as rows of a shell session.
const { t } = useLanguage()
const group = groupOf('dev')
</script>

<template>
  <AppLayout path="/dev">
    <GovuePage>
      <div class="dv-root">
        <div class="dv-card">
          <div class="dv-switch"><ProfileSwitch to="vtech" /></div>

          <!-- The prompt is a picture of a shell, not text to read: a screen reader gets the h1. -->
          <p class="dv-prompt" aria-hidden="true">
            <span class="dv-prompt-user">simon@ostendorf</span><span>:~$</span>{{ ' '
            }}<span class="dv-prompt-cmd">whoami</span><span class="dv-cursor" />
          </p>

          <h1 class="dv-title">{{ t('site.title') }}</h1>
          <p class="dv-tagline">{{ t('site.profile.dev.tagline') }}</p>

          <nav :aria-label="t('site.group.dev')">
            <ul class="dv-links">
              <li v-for="link in group.links" :key="link.id">
                <a :href="link.href" class="dv-row">
                  <LinkIcon :name="link.icon" class="dv-icon" />
                  <span class="dv-text">
                    <span class="dv-label">{{ labelOf(link, t) }}</span>
                    <span class="dv-handle">{{ link.handle }}</span>
                  </span>
                  <span class="dv-arrow" aria-hidden="true">&rarr;</span>
                </a>
              </li>
            </ul>
          </nav>

          <VcfDownload profile="dv" />
        </div>
      </div>
    </GovuePage>
  </AppLayout>
</template>
