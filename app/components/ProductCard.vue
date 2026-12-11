<script setup lang="ts">
import type { ProductSummary } from '~/types/dummyjson'
import { useCartStore } from '~/stores/cart'
import { formatPrice } from '~/utils/money'
import { discountBadge } from '~/utils/stock'

const props = defineProps<{ product: ProductSummary }>()

const cart = useCartStore()

const badge = computed<string | null>(() => discountBadge(props.product.discountPercentage))
const outOfStock = computed<boolean>(() => props.product.stock <= 0)
const atLimit = computed<boolean>(() => cart.quantityOf(props.product.id) >= props.product.stock)

const justAdded = ref<boolean>(false)
const feedback = ref<string>('')
let timer: ReturnType<typeof setTimeout> | undefined

function quickAdd(): void {
  const added = cart.add(props.product)
  feedback.value = cart.notice ?? ''
  if (!added) return
  justAdded.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (justAdded.value = false), 1600)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <article class="product">
    <NuxtLink :to="`/produits/${product.id}`" class="product__link">
      <div class="product__image">
        <img :src="product.thumbnail" :alt="product.title" loading="lazy" width="300" height="300" >
        <span v-if="badge" class="product__badge">
          <span class="sr-only">Remise de </span>{{ badge }}
        </span>
      </div>
      <h2 class="product__title">{{ product.title }}</h2>
    </NuxtLink>

    <div class="product__meta">
      <p class="product__price">{{ formatPrice(product.price) }}</p>
      <RatingStars :rating="product.rating" />
    </div>

    <div class="product__actions">
      <button
        type="button"
        :class="['btn', 'product__add', { 'product__add--done': justAdded }]"
        :disabled="outOfStock || atLimit"
        @click="quickAdd"
      >
        <template v-if="outOfStock">Rupture</template>
        <template v-else-if="justAdded">Ajouté ✓</template>
        <template v-else>Ajouter</template>
        <span class="sr-only"> « {{ product.title }} » au panier</span>
      </button>
      <CompareToggle :product-id="product.id" :product-title="product.title" compact />
    </div>
    <p class="sr-only" role="status" aria-live="polite">{{ feedback }}</p>
  </article>
</template>

<style scoped>
.product {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  transition:
    transform var(--duration) var(--ease-out),
    border-color var(--duration) ease;
}

.product:hover,
.product:focus-within {
  transform: translateY(-4px);
  border-color: var(--color-text);
}

.product__link {
  color: inherit;
  text-decoration: none;
  flex: 1;
}

.product__image {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--color-surface-muted);
}

.product__image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 8%;
  transition: transform 0.7s var(--ease-out);
}

.product:hover .product__image img {
  transform: scale(1.08);
}

.product__badge {
  position: absolute;
  top: 0;
  left: 0;
  padding: 5px 10px;
  background: var(--color-badge);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.product__title {
  margin: 16px 16px 4px;
  font-family: var(--font-body);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1.3;
}

.product__link:hover .product__title {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.product__meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  padding: 0 16px 14px;
}

.product__price {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.45rem;
  letter-spacing: -0.02em;
}

.product__actions {
  display: flex;
  gap: 8px;
  padding: 0 16px 16px;
}

.product__add {
  flex: 1;
  min-width: 0;
}

.product__add--done {
  background: var(--color-success);
  color: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .product:hover,
  .product:focus-within {
    transform: none;
  }
}
</style>
