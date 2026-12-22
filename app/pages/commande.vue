<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useCheckoutStore } from '~/stores/checkout'
import {
  LAST_STEP,
  nextStep,
  previousStep,
  resolveStep,
  stepLabel,
  stepTitle,
  type CheckoutStepId,
} from '~/utils/checkout'

// Un invité est renvoyé vers /connexion?redirect=/commande, puis revient ici automatiquement.
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const cart = useCartStore()
const auth = useAuthStore()
const checkout = useCheckoutStore()

await useAsyncData('checkout-products', async () => {
  await cart.loadProducts()
  return true
})

// Panier vide : retour au panier avec un message, au chargement comme quand on supprime la dernière ligne
async function leaveIfCartEmpty(): Promise<void> {
  // Après la commande le panier est vide : on reste sur la confirmation
  if (cart.lines.length > 0 || checkout.order) return
  cart.notice = 'Votre panier est vide : ajoutez des produits avant de passer commande.'
  await navigateTo('/panier', { replace: true })
}

await leaveIfCartEmpty()
watch(() => cart.lines.length, leaveIfCartEmpty)

const progress = computed(() => ({
  hasItems: cart.lines.length > 0,
  isLoggedIn: auth.isLoggedIn,
  hasCustomer: checkout.customer !== null,
  hasDelivery: checkout.delivery !== null,
  hasOrder: checkout.order !== null,
}))

/** Étape affichée : celle de l'URL si les données le permettent, sinon la plus avancée possible. */
const step = computed<CheckoutStepId>(() => resolveStep(route.query.etape, progress.value))

const canContinue = computed<boolean>(
  () => checkout.maxStep >= nextStep(step.value) && step.value < 5,
)

async function goTo(target: CheckoutStepId, replace = false): Promise<void> {
  await navigateTo({ path: '/commande', query: { etape: String(target) } }, { replace })
}

// Étapes 3 et 4 : « Continuer » soumet le formulaire de l'étape (attribut `form`), qui valide avant
const shippingFormId = useId()
const deliveryFormId = useId()

// Les coordonnées ne restent pas en mémoire après la commande
onBeforeRouteLeave(() => {
  if (checkout.order) checkout.reset()
})

// Une URL non autorisée (rechargement, lien copié) est corrigée sans erreur
watchEffect(() => {
  if (
    (progress.value.hasItems || progress.value.hasOrder) &&
    String(step.value) !== route.query.etape
  )
    void goTo(step.value, true)
})

// Le titre complet vient de stepTitle : on neutralise le gabarit du site pour ne pas répéter le nom
useHead({ title: () => stepTitle(step.value), titleTemplate: '%s' })
useSeoMeta({ robots: 'noindex' })

// À chaque changement d'étape, le focus va sur le titre pour que le lecteur d'écran l'annonce
const heading = ref<HTMLHeadingElement | null>(null)

// Étape 1 : le focus ne doit pas tomber sur <body> quand une ligne du panier disparaît
const linesList = ref<HTMLUListElement | null>(null)
useCartRemovalFocus(linesList, heading)
watch(step, async () => {
  await nextTick()
  heading.value?.focus()
})
</script>

<template>
  <div>
    <CheckoutStepIndicator :current="step" />

    <h1 ref="heading" class="page-title" tabindex="-1">{{ stepLabel(step) }}</h1>

    <section v-if="step === 1" aria-label="Récapitulatif du panier">
      <p v-if="cart.notice" class="cart__notice" role="status">{{ cart.notice }}</p>
      <div class="checkout__cart">
        <ul ref="linesList" class="checkout__lines">
          <CartLineItem
            v-for="line in cart.displayLines"
            :key="line.product.id"
            :product="line.product"
            :quantity="line.quantity"
            @update-quantity="cart.setQuantity"
            @remove="cart.remove"
          />
        </ul>
        <CartSummaryPanel
          :summary="cart.summary"
          :promo-code="cart.promoCode"
          @apply-code="cart.applyPromoCode"
        />
      </div>
    </section>

    <section v-else-if="step === 2" aria-label="Connexion">
      <p v-if="auth.isLoggedIn && auth.user" class="alert alert--info">
        Vous êtes connecté en tant que {{ auth.user.firstName }}. Votre panier a été conservé.
      </p>
      <p v-else class="alert alert--info">Connexion requise pour continuer.</p>
    </section>

    <CheckoutStepCustomer v-else-if="step === 3" :form-id="shippingFormId" @done="goTo(4)" />
    <CheckoutStepDelivery v-else-if="step === 4" :form-id="deliveryFormId" @done="goTo(5)" />
    <CheckoutStepConfirmation v-else />

    <div v-if="!checkout.order" class="checkout__nav">
      <button
        v-if="step > 1"
        type="button"
        class="btn btn--secondary"
        @click="goTo(previousStep(step))"
      >
        Retour
      </button>
      <button v-if="step === 3" type="submit" class="btn" :form="shippingFormId">Continuer</button>
      <button v-else-if="step === 4" type="submit" class="btn" :form="deliveryFormId">
        Continuer
      </button>
      <button
        v-else-if="step < LAST_STEP"
        type="button"
        class="btn"
        :disabled="!canContinue"
        @click="goTo(nextStep(step))"
      >
        Continuer
      </button>
    </div>
  </div>
</template>

<style scoped>
.checkout__cart {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 24px;
  align-items: start;
}

.checkout__lines {
  display: grid;
  gap: 12px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.checkout__nav {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

@media (max-width: 800px) {
  .checkout__cart {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
