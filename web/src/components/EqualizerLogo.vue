<script setup lang="ts">
// The logo of the event technology profile: seven equalizer bars, each split by a fader gap.
// The bars take their colours from the profile palette, so the logo follows light and dark.
defineProps<{
  /** The accessible name of the logo. */
  label: string
}>()
</script>

<template>
  <svg
    class="vt-logo"
    viewBox="0 0 120 100"
    width="120"
    height="100"
    role="img"
    :aria-label="label"
  >
    <defs>
      <linearGradient
        id="vt-logo-gradient"
        x1="0"
        y1="0"
        x2="0"
        y2="100"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" style="stop-color: var(--vt-deco-cyan)" />
        <stop offset="1" style="stop-color: var(--vt-deco-purple)" />
      </linearGradient>
    </defs>
    <g fill="url(#vt-logo-gradient)">
      <g class="vt-logo-bar">
        <rect x="7" y="32" width="10" height="20" rx="5" />
        <rect x="7" y="56" width="10" height="12" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="23" y="21" width="10" height="15" rx="5" />
        <rect x="23" y="40" width="10" height="39" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="39" y="10" width="10" height="52" rx="5" />
        <rect x="39" y="66" width="10" height="24" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="55" y="2" width="10" height="22" rx="5" />
        <rect x="55" y="28" width="10" height="70" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="71" y="10" width="10" height="38" rx="5" />
        <rect x="71" y="52" width="10" height="38" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="87" y="21" width="10" height="39" rx="5" />
        <rect x="87" y="64" width="10" height="15" rx="5" />
      </g>
      <g class="vt-logo-bar">
        <rect x="103" y="32" width="10" height="10" rx="5" />
        <rect x="103" y="46" width="10" height="22" rx="5" />
      </g>
    </g>
  </svg>
</template>
