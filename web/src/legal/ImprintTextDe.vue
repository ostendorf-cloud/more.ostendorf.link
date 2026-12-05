<script setup lang="ts">
import OperatorAddress from './OperatorAddress.vue'
import OperatorContact from './OperatorContact.vue'
import { readOperator } from './operator'

// The operator comes from the deployment, see operator.ts. Without it the page says so and
// names nobody.
const operator = readOperator()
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
        <p v-if="operator.representative">Vertreten durch: {{ operator.representative }}</p>
        <p v-if="operator.register">Registereintrag: {{ operator.register }}</p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Kontakt</h2>
        <OperatorContact :operator="operator" phone-label="Telefon:" email-label="E-Mail:" />
      </section>

      <section v-if="operator.vatId" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Umsatzsteuer-ID</h2>
        <p>
          Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz: {{ operator.vatId }}
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">
          Redaktionell verantwortlich nach § 18 Abs. 2 MStV
        </h2>
        <p v-if="operator.contentResponsible">{{ operator.contentResponsible }}</p>
        <OperatorAddress v-else :operator="operator" />
      </section>
    </template>
  </div>
</template>
