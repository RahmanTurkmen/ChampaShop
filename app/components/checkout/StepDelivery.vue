<script setup lang="ts">
import { useCartStore } from '~/stores/cart'
import { useCheckoutStore } from '~/stores/checkout'
import { formatCents } from '~/utils/money'
import { FREE_SHIPPING_THRESHOLD_CENTS } from '~/utils/promotions'
import { PAYMENT_METHODS, isPaymentMethod, type PaymentMethod } from '~/utils/order'

defineProps<{ formId: string }>()
const emit = defineEmits<{ done: [] }>()

const cart = useCartStore()
const checkout = useCheckoutStore()

const payment = ref<PaymentMethod>(checkout.delivery?.payment ?? 'card')
const summary = computed(() => cart.summary)
const uid = useId()
const deliveryTitleId = `${uid}-delivery-title`
const recapTitleId = `${uid}-recap-title`

function onSubmit(): void {
  if (!isPaymentMethod(payment.value)) return
  checkout.setDelivery({ method: 'standard', payment: payment.value })
  emit('done')
}
</script>

<template>
  <form :id="formId" class="delivery" @submit.prevent="onSubmit">
    <section :aria-labelledby="deliveryTitleId">
      <h2 :id="deliveryTitleId" class="delivery__title">Livraison</h2>
      <p>
        Livraison standard :
        <strong>{{
          summary.shippingCents === 0 ? 'offerte' : formatCents(summary.shippingCents)
        }}</strong
        >. Elle est offerte dès {{ formatCents(FREE_SHIPPING_THRESHOLD_CENTS) }} d'achat (hors mobilier).
      </p>
    </section>

    <fieldset class="delivery__payment">
      <legend>Moyen de paiement</legend>
      <p class="muted">Paiement fictif : aucun numéro de carte n'est demandé.</p>
      <div v-for="method in PAYMENT_METHODS" :key="method.id" class="delivery__option">
        <input
          :id="`${formId}-${method.id}`"
          v-model="payment"
          type="radio"
          name="payment"
          :value="method.id">
        <label :for="`${formId}-${method.id}`">{{ method.label }}</label>
      </div>
    </fieldset>

    <section :aria-labelledby="recapTitleId">
      <h2 :id="recapTitleId" class="delivery__title">Récapitulatif</h2>
      <CheckoutOrderRecap
        :gross-cents="summary.grossCents"
        :discounts="summary.discounts"
        :shipping-cents="summary.shippingCents"
        :total-cents="summary.totalCents"
      />
    </section>
  </form>
</template>

<style scoped>
.delivery {
  display: grid;
  gap: 24px;
  max-width: 40rem;
}

.delivery__title {
  font-size: 1.1rem;
  margin: 0 0 8px;
}

.delivery__payment {
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 12px 16px;
}

.delivery__payment legend {
  font-weight: 600;
  padding: 0 6px;
}

.delivery__option {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}

.delivery__option input {
  width: 1.2rem;
  height: 1.2rem;
  margin: 0;
}
</style>
