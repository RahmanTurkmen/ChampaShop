<script setup lang="ts">
import { formatCents } from '~/utils/money'
import type { CartSummary } from '~/utils/promotions'

const props = defineProps<{
  summary: CartSummary
  promoCode: string
}>()

const emit = defineEmits<{
  'apply-code': [code: string]
}>()

const code = ref<string>(props.promoCode)

/** vide : aucun code · applied : la remise TROYES10 est active · refused : code saisi mais pas de remise */
const promoState = computed<'empty' | 'applied' | 'refused'>(() => {
  if (props.promoCode === '') return 'empty'
  return props.summary.discounts.some((discount) => discount.id === 'TROYES10') ? 'applied' : 'refused'
})

function onSubmit(): void {
  emit('apply-code', code.value)
}

function removeCode(): void {
  code.value = ''
  emit('apply-code', '')
}
</script>

<template>
  <aside class="summary" aria-labelledby="summary-title">
    <h2 id="summary-title" class="summary__title">Récapitulatif</h2>

    <dl class="summary__rows">
      <div>
        <dt>Sous-total</dt>
        <dd>{{ formatCents(summary.grossCents) }}</dd>
      </div>
      <div v-for="discount in summary.discounts" :key="discount.id" class="summary__discount">
        <dt>{{ discount.label }}</dt>
        <dd>−{{ formatCents(discount.amountCents) }}</dd>
      </div>
      <div>
        <dt>Livraison</dt>
        <dd>{{ summary.shippingCents === 0 ? 'Offerte' : formatCents(summary.shippingCents) }}</dd>
      </div>
      <div class="summary__total">
        <dt>Total</dt>
        <dd>{{ formatCents(summary.totalCents) }}</dd>
      </div>
    </dl>

    <form class="summary__code" @submit.prevent="onSubmit">
      <div class="field">
        <label for="promo-code">Code promo</label>
        <div class="summary__code-row">
          <input
            id="promo-code"
            v-model="code"
            :class="['input', `input--${promoState}`]"
            type="text"
            autocomplete="off"
            :aria-invalid="promoState === 'refused'"
            aria-describedby="promo-status"
          >
          <button type="submit" class="btn">Appliquer</button>
        </div>
      </div>
      <p id="promo-status" :class="['summary__status', `summary__status--${promoState}`]" role="status" aria-live="polite">
        <template v-if="promoState === 'applied'">✓ Code « {{ promoCode }} » appliqué.</template>
        <template v-else-if="promoState === 'refused'">Ce code n’a pas pu être appliqué.</template>
      </p>
      <button v-if="promoCode" type="button" class="summary__remove" @click="removeCode">
        Retirer le code « {{ promoCode }} »
      </button>
    </form>

    <ul v-if="summary.messages.length > 0" class="summary__messages">
      <li v-for="message in summary.messages" :key="message">{{ message }}</li>
    </ul>

    <p class="muted summary__hint">Livraison offerte dès 80,00 € (hors mobilier).</p>
    <NuxtLink to="/produits" class="summary__more">← Continuer mes achats</NuxtLink>
  </aside>
</template>

<style scoped>
.summary {
  position: sticky;
  top: 96px;
  padding: 28px;
  background: var(--color-surface);
  border: 1px solid var(--color-text);
  border-radius: var(--radius-lg);
}

.summary__title {
  margin: 0 0 20px;
  font-size: 1.7rem;
}

.summary__rows {
  display: grid;
  gap: 10px;
  margin: 0;
}

.summary__rows div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.summary__rows dd {
  margin: 0;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.summary__discount {
  color: var(--color-success);
}

.summary__total {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid var(--color-text);
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.summary__code {
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px dashed var(--color-border-strong);
}

.summary__code-row {
  display: flex;
  gap: 8px;
}

.summary__code-row .input {
  flex: 1;
  min-width: 0;
  text-transform: uppercase;
}

.input--applied {
  border-color: var(--color-success);
}

.input--refused {
  border-color: var(--color-danger);
}

.summary__status {
  min-height: 1.5em;
  margin: 8px 0 0;
  font-size: 0.9rem;
  font-weight: 600;
}

.summary__status--applied {
  color: var(--color-success);
  animation: rise 0.35s var(--ease-out);
}

.summary__status--refused {
  color: var(--color-danger);
}

.summary__remove {
  background: none;
  border: 0;
  padding: 4px 0;
  color: var(--color-text);
  text-decoration: underline;
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
}

.summary__messages {
  margin: 12px 0 0;
  padding-left: 20px;
  color: var(--color-warning);
  font-size: 0.9rem;
}

.summary__hint {
  margin: 20px 0 0;
  font-size: 0.85rem;
}

.summary__more {
  display: inline-block;
  margin-top: 12px;
  font-size: 0.9rem;
  font-weight: 600;
}
</style>
