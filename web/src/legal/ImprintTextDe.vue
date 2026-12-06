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
    <p class="text-text-muted">Rechtlich verbindlich ist die deutsche Fassung.</p>

    <p v-if="!operator" role="status">
      Die Angaben zum Betreiber dieser Website werden beim Laden der Seite eingefügt und sind gerade
      nicht verfügbar. Bitte laden Sie die Seite mit aktiviertem JavaScript neu.
    </p>

    <template v-else>
      <section class="flex flex-col gap-3">
        <OperatorAddress :operator="operator" />
        <OptionalLine :source="operator" field="representative"
          ><p>Vertreten durch: {{ fact(operator, 'representative') }}</p></OptionalLine
        >
        <OptionalLine :source="operator" field="register"
          ><p>Registereintrag: {{ fact(operator, 'register') }}</p></OptionalLine
        >
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Kontakt</h2>
        <OperatorContact :operator="operator" phone-label="Telefon:" email-label="E-Mail:" />
      </section>

      <OptionalLine :source="operator" field="vatId"
        ><section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">Umsatzsteuer-ID</h2>
          <p>
            Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz:
            {{ fact(operator, 'vatId') }}
          </p>
        </section></OptionalLine
      >

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">
          Redaktionell verantwortlich nach § 18 Abs. 2 MStV
        </h2>
        <p>{{ contentResponsibleText(operator) }}</p>
      </section>
    </template>
  </div>
</template>
