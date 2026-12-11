<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()

// Le cookie est lu côté serveur : les produits du panier sont chargés dès le rendu SSR
const { status, refresh } = await useAsyncData('cart-products', async () => {
  await cart.loadProducts()
  return true
})

const dialog = ref<HTMLDialogElement | null>(null)
const clearButton = ref<HTMLButtonElement | null>(null)

function askClear(): void {
  dialog.value?.showModal()
}

function cancelClear(): void {
  dialog.value?.close()
  clearButton.value?.focus()
}

async function confirmClear(): Promise<void> {
  cart.clear()
  dialog.value?.close()
  await nextTick()
  document.getElementById('contenu')?.focus()
}

useSeoMeta({
  title: 'Panier',
  robots: 'noindex',
})
</script>

<template>
  <div>
    <nav class="breadcrumb-nav" aria-label="Fil d'Ariane">
      <ol>
        <li><NuxtLink to="/">Accueil</NuxtLink></li>
        <li><span aria-current="page">Panier</span></li>
      </ol>
    </nav>

    <header class="cart__head">
      <h1 class="display">Panier</h1>
      <p v-if="cart.itemCount > 0" class="cart__count">
        {{ cart.itemCount }} article{{ cart.itemCount > 1 ? 's' : '' }}
      </p>
    </header>

    <p class="cart__notice" role="status" aria-live="polite">{{ cart.notice }}</p>

    <div v-if="cart.lines.length === 0" class="cart__empty">
      <p class="cart__empty-title">Votre panier est vide.</p>
      <p class="muted">Parcourez le catalogue : les promotions se calculent toutes seules dans le panier.</p>
      <div class="cart__empty-actions">
        <NuxtLink to="/produits" class="btn">Découvrir le catalogue</NuxtLink>
        <NuxtLink to="/produits?category=beauty" class="btn btn--secondary">Rayon beauté</NuxtLink>
      </div>
    </div>

    <div v-else-if="status === 'error'" class="alert alert--error" role="alert">
      <p>Impossible de charger les produits du panier.</p>
      <button type="button" class="btn" @click="() => refresh()">Réessayer</button>
    </div>

    <div v-else class="cart">
      <section aria-labelledby="cart-lines-title">
        <h2 id="cart-lines-title" class="sr-only">Articles</h2>
        <ul class="cart__lines">
          <CartLineItem
            v-for="line in cart.displayLines"
            :key="line.product.id"
            :product="line.product"
            :quantity="line.quantity"
            @update-quantity="cart.setQuantity"
            @remove="cart.remove"
          />
        </ul>
        <button ref="clearButton" type="button" class="btn btn--secondary cart__clear" @click="askClear">
          Vider le panier
        </button>
      </section>

      <CartSummaryPanel
        :summary="cart.summary"
        :promo-code="cart.promoCode"
        @apply-code="cart.applyPromoCode"
      />
    </div>

    <dialog ref="dialog" class="dialog" aria-labelledby="clear-title">
      <h2 id="clear-title">Vider le panier ?</h2>
      <p class="muted">Les {{ cart.itemCount }} articles et le code promo seront retirés. Cette action est immédiate.</p>
      <div class="dialog__actions">
        <button type="button" class="btn btn--secondary" @click="cancelClear">Annuler</button>
        <button type="button" class="btn" @click="confirmClear">Oui, vider</button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.cart__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 24px 0 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--color-text);
}

.cart__count {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-style: italic;
}

.cart {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
  gap: clamp(24px, 4vw, 56px);
  align-items: start;
}

.cart__lines {
  display: grid;
  gap: 0;
  list-style: none;
  padding: 0;
  margin: 0;
  border-top: 1px solid var(--color-border);
}

.cart__clear {
  margin-top: 24px;
}

.cart__notice {
  min-height: 1.5em;
  margin: 0 0 8px;
  font-weight: 600;
}

.cart__empty {
  padding: clamp(48px, 9vw, 112px) 24px;
  border: 1px dashed var(--color-border-strong);
  text-align: center;
}

.cart__empty-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: clamp(2rem, 5vw, 3.4rem);
  letter-spacing: -0.03em;
}

.cart__empty-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 24px;
}

@media (max-width: 900px) {
  .cart {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
