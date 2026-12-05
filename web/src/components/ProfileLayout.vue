<script setup lang="ts">
import { computed } from 'vue'
import { GovuePage, useLanguage } from '@ostendorf-cloud/govue'

import type { GroupId } from '@/data/links'
import { readOperator } from '@/legal/operator'
import { groupOf, labelOf } from '@/lib/links'

import AppLayout from './AppLayout.vue'
import LinkIcon from './LinkIcon.vue'
import VcfDownload from './VcfDownload.vue'

// The skeleton both profile pages share: the title block at the top, the links as rows of one
// size and one structure, and the contact download below. A page fills the slots with its own
// details and sets its colours in its own stylesheet, see styles/profile.css.
const props = defineProps<{
  /** The profile of the page. It sets the route, the profile switch and the root class. */
  profile: 'vtech' | 'dev'
  /** The link group the page lists. */
  group: GroupId
  /** The line under the title. */
  subtitle: string
  /** A second line under the subtitle, for a page that has one. */
  detail?: string
}>()

const { t } = useLanguage()
// The operator's links need the deployment's operator. The prerender has none, so those rows
// appear once the bundle runs.
const operator = readOperator()
const links = computed(() => groupOf(props.group, operator).links)
const rootClass = computed(() => (props.profile === 'vtech' ? 'vt-root' : 'dv-root'))
</script>

<template>
  <AppLayout :path="`/${profile}`" :profile="profile">
    <GovuePage>
      <div :class="['pf-root', rootClass]">
        <!-- Decoration behind the page, hidden from a screen reader by the page itself. -->
        <slot name="backdrop" />

        <div class="pf-card">
          <header class="pf-hero">
            <div class="pf-mark">
              <slot name="mark" />
            </div>
            <h1 class="pf-title">{{ t('site.title') }}</h1>
            <p class="pf-subtitle">{{ subtitle }}</p>
            <p v-if="detail" class="pf-detail">{{ detail }}</p>
          </header>

          <nav :aria-label="t(`site.group.${group}`)">
            <ul class="pf-links">
              <li v-for="link in links" :key="link.id">
                <a :href="link.href" class="pf-row">
                  <span class="pf-tile"><LinkIcon :name="link.icon" /></span>
                  <span class="pf-text">
                    <span class="pf-label">{{ labelOf(link, t) }}</span>
                    <span class="pf-handle">{{ link.handle }}</span>
                  </span>
                  <span class="pf-trail" aria-hidden="true"><slot name="trail" /></span>
                </a>
              </li>
            </ul>
          </nav>

          <VcfDownload />
        </div>
      </div>
    </GovuePage>
  </AppLayout>
</template>
