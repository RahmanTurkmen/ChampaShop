<script setup lang="ts">
import type { ProductSummary } from '~/types/dummyjson'
import { formatPrice } from '~/utils/money'
import { discountBadge } from '~/utils/stock'

const props = defineProps<{ product: ProductSummary }>()

const badge = computed<string | null>(() => discountBadge(props.product.discountPercentage))
</script>

<template>
  <article class="product card">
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
      <RatingStars :rating="product.rating" />
      <p class="product__price">{{ formatPrice(product.price) }}</p>
    </div>
    <div class="product__actions">
      <CompareToggle :product-id="product.id" :product-title="product.title" />
    </div>
  </article>
</template>

<style scoped>
.product {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition:
    transform var(--duration) var(--ease-out),
    box-shadow var(--duration) var(--ease-out),
    border-color var(--duration) ease;
}

.product:hover,
.product:focus-within {
  transform: translate(-3px, -3px);
  box-shadow: 6px 6px 0 var(--color-accent);
  border-color: var(--color-text);
}

.product__link {
  color: inherit;
  text-decoration: none;
  flex: 1;
}

.product__image {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--color-surface-muted);
}

.product__image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.6s var(--ease-out);
}

.product:hover .product__image img {
  transform: scale(1.07);
}

.product__badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--color-badge);
  color: #fff;
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.02em;
}

.product__title {
  margin: 14px 16px 6px;
  font-family: var(--font-body);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1.3;
}

.product__link:hover .product__title {
  color: var(--color-primary);
}

.product__meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 0 16px 14px;
}

.product__price {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.4rem;
  letter-spacing: -0.02em;
}

.product__actions {
  display: flex;
  padding: 0 16px 16px;
}

.product__actions .btn {
  flex: 1;
}

@media (prefers-reduced-motion: reduce) {
  .product:hover,
  .product:focus-within {
    transform: none;
  }
}
</style>
