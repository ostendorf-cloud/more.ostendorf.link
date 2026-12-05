<script setup lang="ts">
import { phoneHref, type Operator } from './operator'

// The phone number and the email address of the operator as links. The phone line is left out
// when the deployment sets no number. The labels come from the text of the language.
defineProps<{ operator: Operator; phoneLabel: string; emailLabel: string }>()
</script>

<template>
  <p>
    <template v-if="operator.phone">
      {{ phoneLabel }}
      <a class="text-accent-text hover:underline" :href="phoneHref(operator.phone)">{{
        operator.phone
      }}</a><br />
    </template>
    {{ emailLabel }}
    <a class="text-accent-text hover:underline" :href="`mailto:${operator.email}`">{{
      operator.email
    }}</a>
  </p>
</template>
