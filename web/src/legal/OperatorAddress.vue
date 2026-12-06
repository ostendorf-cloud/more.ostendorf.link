<script setup lang="ts">
import OptionalLine from './OptionalLine'
import { fact, type OperatorSource } from './operator'

// The name and the postal address of the operator, one line each. The country is left out
// when the deployment sets none.
defineProps<{ operator: OperatorSource }>()
</script>

<template>
  <p>
    {{ fact(operator, 'name') }}<br />{{ fact(operator, 'street') }}<br />{{
      fact(operator, 'postalCode')
    }}
    {{ fact(operator, 'city')
    }}<OptionalLine :source="operator" field="country"
      ><br />{{ fact(operator, 'country') }}</OptionalLine
    >
  </p>
</template>
