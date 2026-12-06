<script setup lang="ts">
import { computed } from 'vue'

import OptionalLine from './OptionalLine'
import { fact, phoneHref, type OperatorSource } from './operator'

// The phone number and the email address of the operator. The phone line is left out when the
// deployment sets no number. The labels come from the text of the language. The browser renders
// links. The prerender renders the plain text, because a token is only ever text and a mailto:
// or tel: link is an attribute, so a visitor without JavaScript reads the address and no link.
const props = defineProps<{ operator: OperatorSource; phoneLabel: string; emailLabel: string }>()

const values = computed(() => (props.operator === 'tokens' ? undefined : props.operator))
const phone = computed(() => (values.value?.phone ? phoneHref(values.value.phone) : undefined))
const email = computed(() => (values.value ? `mailto:${values.value.email}` : undefined))
</script>

<template>
  <p>
    <OptionalLine :source="operator" field="phone">
      {{ phoneLabel }}
      <a v-if="phone" class="text-accent-text hover:underline" :href="phone">{{
        fact(operator, 'phone')
      }}</a><template v-else>{{ fact(operator, 'phone') }}</template
      ><br />
    </OptionalLine>
    {{ emailLabel }}
    <a v-if="email" class="text-accent-text hover:underline" :href="email">{{
      fact(operator, 'email')
    }}</a><template v-else>{{ fact(operator, 'email') }}</template>
  </p>
</template>
