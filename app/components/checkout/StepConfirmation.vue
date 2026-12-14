<script setup lang="ts">
import { useCartStore } from '~/stores/cart'
import { useCheckoutStore } from '~/stores/checkout'
import { paymentLabel } from '~/utils/order'

const cart = useCartStore()
const checkout = useCheckoutStore()

const confirmedTitle = ref<HTMLHeadingElement | null>(null)

async function confirm(): Promise<void> {
  const ok = await checkout.submitOrder()
  if (ok) {
    // La page ne change pas d'étape : on place le focus sur le titre de la commande confirmée
    await nextTick()
    confirmedTitle.value?.focus()
  }
}
</script>

<template>
  <section v-if="checkout.order" aria-labelledby="confirmed-title" class="confirmation">
    <h2 id="confirmed-title" ref="confirmedTitle" tabindex="-1">
      Commande n° {{ checkout.order.id }} confirmée
    </h2>
    <p role="status">
      Merci {{ checkout.order.customer.name }} : votre commande de
      {{ checkout.order.itemCount }} article{{ checkout.order.itemCount > 1 ? 's' : '' }} est
      enregistrée et votre panier est vide.
    </p>
    <p class="alert alert--info">
      ChampaShop est une boutique fictive : DummyJSON simule la commande, rien n'est réellement
      enregistré ni expédié, et aucun paiement n'a eu lieu.
    </p>

    <h3>Livraison</h3>
    <address class="confirmation__address">
      {{ checkout.order.customer.name }}<br>
      {{ checkout.order.customer.address }}<br>
      {{ checkout.order.customer.postalCode }} {{ checkout.order.customer.city }}<br>
      Tél. {{ checkout.order.customer.phone }}
    </address>
    <p>Paiement : {{ paymentLabel(checkout.order.payment) }} (fictif)</p>

    <h3>Montants</h3>
    <CheckoutOrderRecap
      :gross-cents="checkout.order.grossCents"
      :discounts="checkout.order.discounts"
      :shipping-cents="checkout.order.shippingCents"
      :total-cents="checkout.order.totalCents"
    />

    <NuxtLink to="/produits" class="btn">Continuer mes achats</NuxtLink>
  </section>

  <section v-else aria-labelledby="validate-title" class="confirmation">
    <h2 id="validate-title">Vérifiez et validez votre commande</h2>

    <template v-if="checkout.customer && checkout.delivery">
      <h3>Livraison</h3>
      <address class="confirmation__address">
        {{ checkout.customer.name }}<br>
        {{ checkout.customer.address }}<br>
        {{ checkout.customer.postalCode }} {{ checkout.customer.city }}<br>
        Tél. {{ checkout.customer.phone }}
      </address>
      <p>Paiement : {{ paymentLabel(checkout.delivery.payment) }} (fictif)</p>
    </template>

    <CheckoutOrderRecap
      :gross-cents="cart.summary.grossCents"
      :discounts="cart.summary.discounts"
      :shipping-cents="cart.summary.shippingCents"
      :total-cents="cart.summary.totalCents"
    />

    <p class="alert alert--info">
      Boutique fictive : DummyJSON simule la commande, rien n'est enregistré et aucun paiement n'a
      lieu.
    </p>

    <!-- Région toujours présente : le message est annoncé quand il apparaît -->
    <p class="confirmation__status" role="status" aria-live="polite">
      {{ checkout.submitting ? 'Envoi de la commande en cours…' : '' }}
    </p>
    <div v-if="checkout.errors.length > 0" class="alert alert--error" role="alert">
      <p v-for="message in checkout.errors" :key="message">{{ message }}</p>
      <div class="confirmation__actions">
        <button type="button" class="btn" :disabled="checkout.submitting" @click="confirm">
          Réessayer
        </button>
        <NuxtLink to="/panier" class="btn btn--secondary">Modifier le panier</NuxtLink>
      </div>
    </div>

    <button
      v-if="checkout.errors.length === 0"
      type="button"
      class="btn"
      :disabled="checkout.submitting"
      :aria-disabled="checkout.submitting"
      @click="confirm"
    >
      {{ checkout.submitting ? 'Envoi en cours…' : 'Confirmer la commande' }}
    </button>
  </section>
</template>

<style scoped>
.confirmation {
  display: grid;
  gap: 12px;
  max-width: 40rem;
}

.confirmation h2,
.confirmation h3 {
  margin: 0;
}

.confirmation__address {
  font-style: normal;
}

.confirmation__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.confirmation__status {
  margin: 0;
  min-height: 1.5em;
}
</style>
