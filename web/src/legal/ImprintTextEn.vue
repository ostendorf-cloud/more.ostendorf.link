<script setup lang="ts">
import OperatorAddress from './OperatorAddress.vue'
import OperatorContact from './OperatorContact.vue'
import OptionalLine from './OptionalLine'
import { contentResponsibleText, fact, resolveOperator } from './operator'

// The operator comes from the deployment, see operator.ts. Without it the page says so and
// names nobody.
const operator = resolveOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">
      This English text is a convenience translation. The German version is the legally binding one.
      <a class="text-accent-text hover:underline" href="/de/imprint" lang="de" hreflang="de"
        >View the German version</a
      >
    </p>

    <p v-if="!operator" role="status">
      The details of the operator of this website are inserted when the page loads and are not
      available right now. Please reload the page with JavaScript enabled.
    </p>

    <template v-else>
      <section class="flex flex-col gap-3">
        <OperatorAddress :operator="operator" />
        <OptionalLine :source="operator" field="representative"
          ><p>Represented by: {{ fact(operator, 'representative') }}</p></OptionalLine
        >
        <OptionalLine :source="operator" field="register"
          ><p>Register entry: {{ fact(operator, 'register') }}</p></OptionalLine
        >
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Contact</h2>
        <OperatorContact :operator="operator" phone-label="Phone:" email-label="Email:" />
      </section>

      <OptionalLine :source="operator" field="vatId"
        ><section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">VAT ID</h2>
          <p>
            VAT identification number per Section 27a of the German VAT Act:
            {{ fact(operator, 'vatId') }}
          </p>
        </section></OptionalLine
      >

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">
          Editorially responsible under Section 18(2) of the German Interstate Media Treaty (MStV)
        </h2>
        <p>{{ contentResponsibleText(operator) }}</p>
      </section>
    </template>
  </div>
</template>
