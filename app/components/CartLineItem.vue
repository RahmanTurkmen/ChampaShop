<script setup lang="ts">
import type { CartProduct } from '~/utils/cart'
import { categoryLabel } from '~/utils/category'
import { formatCents, toCents } from '~/utils/money'

const props = defineProps<{
  product: CartProduct
  quantity: number
}>()

const emit = defineEmits<{
  'update-quantity': [productId: number, quantity: number]
  remove: [productId: number]
}>()

const inputId = computed<string>(() => `qty-${props.product.id}`)
const lineTotal = computed<string>(() => formatCents(toCents(props.product.price) * props.quantity))

// Les attributs min/max de l'input ne bloquent pas une saisie au clavier : la valeur est
// envoyée telle quelle, et c'est le store (setQuantity → checkQuantity) qui la borne
// entre 1 et le stock, avec un message pour l'utilisateur.
function onChange(event: Event): void {
  const target = event.target
  if (target instanceof HTMLInputElement) {
    const value = Number.parseInt(target.value, 10)
    emit('update-quantity', props.product.id, Number.isNaN(value) ? 1 : value)
  }
}
</script>

<template>
  <li class="line card">
    <img :src="product.thumbnail" alt="" width="80" height="80" class="line__image" >
    <div class="line__info">
      <NuxtLink :to="`/produits/${product.id}`" class="line__title">{{ product.title }}</NuxtLink>
      <p class="muted line__unit">{{ formatCents(toCents(product.price)) }} l'unité · {{ categoryLabel(product.category) }}</p>
    </div>
    <div class="line__qty">
      <button
        type="button"
        class="btn btn--secondary"
        :aria-label="`Retirer un ${product.title}`"
        @click="emit('update-quantity', product.id, quantity - 1)"
      >
        −
      </button>
      <label :for="inputId" class="sr-only">Quantité de {{ product.title }}</label>
      <input
        :id="inputId"
        class="input line__input"
        type="number"
        min="1"
        :max="product.stock"
        :value="quantity"
        @change="onChange"
      >
      <button
        type="button"
        class="btn btn--secondary"
        :aria-label="`Ajouter un ${product.title}`"
        :disabled="quantity >= product.stock"
        @click="emit('update-quantity', product.id, quantity + 1)"
      >
        +
      </button>
    </div>
    <p class="line__total">{{ lineTotal }}</p>
    <button type="button" class="btn btn--danger" @click="emit('remove', product.id)">
      Supprimer<span class="sr-only"> {{ product.title }}</span>
    </button>
  </li>
</template>

<style scoped>
.line {
  display: grid;
  grid-template-columns: 96px 1fr auto auto auto;
  align-items: center;
  gap: 20px;
  padding: 20px 0;
  border-bottom: 1px solid var(--color-border);
  list-style: none;
  animation: rise 0.45s var(--ease-out) both;
}

.line__image {
  width: 96px;
  height: 96px;
  padding: 8px;
  object-fit: contain;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
}

.line__title {
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--color-text);
  text-decoration: none;
}

.line__title:hover {
  text-decoration: underline;
}

.line__unit {
  margin: 4px 0 0;
  font-size: 0.88rem;
}

.line__qty {
  display: flex;
  align-items: center;
  border: 1px solid var(--color-text);
  border-radius: var(--radius);
  background: var(--color-surface);
}

.line__qty .btn {
  width: 44px;
  padding: 0;
  border: 0;
  border-radius: 0;
  font-size: 1.2rem;
}

.line__input {
  width: 56px;
  min-height: 42px;
  padding: 0;
  border: 0;
  border-inline: 1px solid var(--color-border);
  border-radius: 0;
  background: transparent;
  text-align: center;
  font-weight: 700;
  appearance: textfield;
  -moz-appearance: textfield;
}

.line__input::-webkit-outer-spin-button,
.line__input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}

.line__total {
  margin: 0;
  min-width: 90px;
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 700;
  text-align: right;
}

@media (max-width: 720px) {
  .line {
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 12px 16px;
  }

  .line__image {
    width: 72px;
    height: 72px;
  }

  .line__total {
    text-align: left;
  }
}
</style>
