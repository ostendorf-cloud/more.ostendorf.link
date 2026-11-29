<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { localizedPath, useLanguage, type LocaleCode } from '@ostendorf-cloud/govue'

// The two position switch between the profiles, in the header bar. Each position is a real
// link to the profile page in the language of the visitor, so the switch works without script
// and a screen reader announces the current one as the current page. A click slides the thumb
// to the other position first and follows the link when the slide is done. A visitor who asks
// for reduced motion follows the link at once. A new tab, a modified click and the current
// position keep the browser's own behaviour. Colours come from the shared role tokens, which
// the profile files map to the colours of the profile, see the bars section in vtech.css and
// dev.css.
type Profile = 'vtech' | 'dev'

const props = defineProps<{
  /** The profile of the page the switch sits on. */
  current: Profile
  /** Follows a link after the slide. Defaults to a plain page load, tests replace it. */
  navigate?: (href: string) => void
}>()

/** The thumb transition in profile-switch.css, in milliseconds. */
const SLIDE_MS = 180
/** How long a followed link may take before the switch assumes the load did not happen. */
const RECOVER_MS = 3000

const profiles: readonly Profile[] = ['vtech', 'dev']

const { locale, t } = useLanguage()

// The position the thumb shows. It leads the current profile for the length of a slide.
const target = ref<Profile | null>(null)
const position = computed(() => target.value ?? props.current)
let timer: ReturnType<typeof setTimeout> | undefined

function hrefFor(profile: Profile): string {
  return localizedPath(`/${profile}`, locale.value as LocaleCode)
}

function reducedMotion(): boolean {
  return (
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function go(href: string): void {
  if (props.navigate) props.navigate(href)
  else window.location.assign(href)
}

function onClick(event: MouseEvent, profile: Profile): void {
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  if (event.defaultPrevented || event.button !== 0 || modified) return
  event.preventDefault()
  if (profile === props.current || target.value !== null) return
  const href = hrefFor(profile)
  if (reducedMotion()) {
    go(href)
    return
  }
  target.value = profile
  timer = setTimeout(() => {
    go(href)
    // A load that never completes, because the visitor stopped it or the server is away, leaves
    // this page in place. A page that does unload takes the timer with it.
    timer = setTimeout(reset, RECOVER_MS)
  }, SLIDE_MS)
}

/** Puts the thumb back under the current profile and takes any pending timer away. */
function reset(): void {
  clearTimeout(timer)
  timer = undefined
  target.value = null
}

// A page restored from the back forward cache still holds the finished slide.
function onPageShow(event: PageTransitionEvent): void {
  if (event.persisted) reset()
}

// A visitor who comes back to a tab after a stopped or failed load gets a working switch.
function onVisibilityChange(): void {
  if (document.visibilityState === 'visible' && target.value !== null) reset()
}

onMounted(() => {
  window.addEventListener('pageshow', onPageShow)
  document.addEventListener('visibilitychange', onVisibilityChange)
})
onBeforeUnmount(() => {
  window.removeEventListener('pageshow', onPageShow)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  clearTimeout(timer)
})
</script>

<template>
  <nav :aria-label="t('site.switch.label')" class="ps" :data-position="position">
    <span class="ps-thumb" aria-hidden="true" />
    <a
      v-for="profile in profiles"
      :key="profile"
      :href="hrefFor(profile)"
      :aria-label="t(`site.switch.${profile}`)"
      :aria-current="profile === current ? 'page' : undefined"
      :data-profile="profile"
      :data-active="profile === position ? 'true' : undefined"
      class="ps-option"
      @click="onClick($event, profile)"
    >
      <!-- The link has its own accessible name, so the two texts are only what is drawn:
           the short one while the switch is narrow, the full name when it has room. -->
      <span class="ps-full" aria-hidden="true">{{ t(`site.switch.${profile}`) }}</span>
      <span class="ps-short" aria-hidden="true">{{ t(`site.switch.short.${profile}`) }}</span>
    </a>
  </nav>
</template>
