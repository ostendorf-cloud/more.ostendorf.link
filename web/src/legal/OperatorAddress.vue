<script setup lang="ts">
import { computed } from 'vue'

import { addressLines, type Operator } from './operator'

// The name and the postal address of the operator, one line each. The country is left out
// when the deployment sets none.
const props = defineProps<{ operator: Operator }>()

const lines = computed(() => [props.operator.name, ...addressLines(props.operator)])
</script>

<template>
  <p>
    <template v-for="(line, index) in lines" :key="index">
      <br v-if="index > 0" />{{ line }}
    </template>
  </p>
</template>
