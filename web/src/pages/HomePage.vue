<script setup lang="ts">
import { GovueCard, GovuePage, useLanguage } from '@ostendorf-cloud/govue'

import AppLayout from '@/components/AppLayout.vue'
import LinkIcon from '@/components/LinkIcon.vue'
import { groups, type LinkEntry } from '@/data/links'

const { t } = useLanguage()

function labelOf(link: LinkEntry): string {
  return link.label ?? t(`site.kind.${link.kind ?? 'website'}`)
}

// A web link opens in the same tab. mailto and tel hand over to the system.
</script>

<template>
  <AppLayout path="/">
    <GovuePage :title="t('site.title')" :lead="t('site.lead')">
      <!-- govue has no link variant of its button, so the download link takes the primary
           button's tokens. It is a real link with the download attribute: it works without
           script and the server names the file. -->
      <div class="flex flex-col items-start gap-2">
        <a
          href="/contact.vcf"
          download
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-accent-strong px-4 text-base font-medium text-accent-on transition-colors hover:bg-accent-strong-hover"
          data-testid="vcf-download"
        >
          {{ t('site.vcf.button') }}
        </a>
        <p class="text-sm text-text-muted">{{ t('site.vcf.hint') }}</p>
      </div>

      <GovueCard
        v-for="group in groups"
        :key="group.id"
        as="section"
        :title="t(`site.group.${group.id}`)"
      >
        <ul class="flex flex-col gap-1">
          <li v-for="link in group.links" :key="link.id">
            <a
              :href="link.href"
              class="flex min-h-14 items-center gap-3 rounded-md px-2 py-2 text-text transition-colors hover:bg-surface-hover"
            >
              <LinkIcon :name="link.icon" class="text-accent-text" />
              <span class="flex min-w-0 flex-col">
                <span class="text-base font-medium">{{ labelOf(link) }}</span>
                <span class="break-words text-sm text-text-muted">{{ link.handle }}</span>
              </span>
            </a>
          </li>
        </ul>
      </GovueCard>
    </GovuePage>
  </AppLayout>
</template>
