<script setup lang="ts">
import { formatCents } from '~/utils/money'
import type { AppliedDiscount } from '~/utils/promotions'

/** Récapitulatif des montants (étapes 4 et 5) : les valeurs viennent du moteur de promotions. */
defineProps<{
  grossCents: number
  discounts: AppliedDiscount[]
  shippingCents: number
  totalCents: number
}>()
</script>

<template>
  <dl class="recap">
    <div>
      <dt>Sous-total</dt>
      <dd>{{ formatCents(grossCents) }}</dd>
    </div>
    <div v-for="discount in discounts" :key="discount.id">
      <dt>{{ discount.label }}</dt>
      <dd>−{{ formatCents(discount.amountCents) }}</dd>
    </div>
    <div>
      <dt>Livraison standard</dt>
      <dd>{{ shippingCents === 0 ? 'Offerte' : formatCents(shippingCents) }}</dd>
    </div>
    <div class="recap__total">
      <dt>Total</dt>
      <dd>{{ formatCents(totalCents) }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.recap {
  display: grid;
  gap: 8px;
  margin: 0;
  max-width: 28rem;
}

.recap div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.recap dt,
.recap dd {
  margin: 0;
}

.recap__total {
  border-top: 2px solid var(--color-border);
  padding-top: 8px;
  font-weight: 700;
}
</style>
