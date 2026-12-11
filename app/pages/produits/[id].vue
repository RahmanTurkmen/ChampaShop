<script setup lang="ts">
import type { ProductSummary } from '~/types/dummyjson'
import { useCartStore } from '~/stores/cart'
import { DEFAULT_CATALOG_QUERY } from '~/utils/catalog'
import { categoryLabel } from '~/utils/category'
import { getHttpStatus } from '~/utils/http'
import { formatPrice } from '~/utils/money'
import { discountBadge, stockStatus, type StockStatus } from '~/utils/stock'

const route = useRoute()
const api = useProductsApi()
const cart = useCartStore()
const { siteUrl } = useRuntimeConfig().public

const productId = Number(route.params.id)

// Identifiant non numérique : vraie 404 sans même appeler l'API
if (!Number.isInteger(productId) || productId <= 0) {
  throw createError({ statusCode: 404, statusMessage: 'Produit introuvable', fatal: true })
}

const { data: product, error } = await useAsyncData(`product:${productId}`, (_nuxtApp, { signal }) =>
  api.getProduct(productId, signal),
)

// Identifiant inexistant (l'API répond 404) : on renvoie une vraie page 404, pas une page vide
if (error.value || !product.value) {
  const status = getHttpStatus(error.value) ?? 500
  throw createError({
    statusCode: status === 404 ? 404 : 500,
    statusMessage: status === 404 ? 'Produit introuvable' : 'Impossible de charger le produit',
    fatal: true,
  })
}

// Produit trouvé (jamais sur une 404 ci-dessus) : on l'ajoute à l'historique « vus récemment ».
useRecentlyViewed().push(productId)

const stock = computed<StockStatus>(() => stockStatus(product.value?.stock ?? 0))
const badge = computed<string | null>(() => discountBadge(product.value?.discountPercentage ?? 0))
const inCart = computed<number>(() => cart.quantityOf(productId))
// Limite connue : le stock utilisé ici est celui chargé avec la page. S'il baisse pendant que
// la page reste ouverte, il n'est pas relu avant l'ajout. Il est revérifié au rechargement de /panier.
const canAddMore = computed<boolean>(() => stock.value.available && inCart.value < (product.value?.stock ?? 0))
const addMessage = ref<string | null>(null)

/** Quantité choisie : jamais plus que ce qu'il reste en stock une fois le panier déduit */
const quantity = ref<number>(1)
const maxQuantity = computed<number>(() => Math.max(0, (product.value?.stock ?? 0) - inCart.value))

function setQuantity(value: number): void {
  quantity.value = Math.min(Math.max(1, Math.trunc(value) || 1), Math.max(1, maxQuantity.value))
}

function addToCart(): void {
  const current = product.value
  if (!current) return
  cart.add(current, quantity.value)
  addMessage.value = cart.notice
  setQuantity(quantity.value)
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date)
}

const averageRating = computed<number>(() => {
  const reviews = product.value?.reviews ?? []
  if (reviews.length === 0) return 0
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
})

/** Produits de la même catégorie (données réelles de l'API), hors produit courant */
const { data: related } = await useAsyncData<ProductSummary[]>(
  `related:${productId}`,
  async (_nuxtApp, { signal }) => {
    const category = product.value?.category
    if (!category) return []
    try {
      const page = await api.getCatalogPage({ ...DEFAULT_CATALOG_QUERY, category }, signal)
      return page.products.filter((item) => item.id !== productId).slice(0, 4)
    } catch {
      return []
    }
  },
  { default: () => [] },
)

useSeoMeta({
  title: () => product.value?.title ?? 'Produit',
  description: () => product.value?.description ?? '',
  ogTitle: () => product.value?.title ?? '',
  ogDescription: () => product.value?.description ?? '',
  ogImage: () => product.value?.thumbnail ?? '',
  ogImageAlt: () => product.value?.title ?? '',
  ogType: 'website',
  ogUrl: () => `${siteUrl}/produits/${productId}`,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <div v-if="product">
    <nav aria-label="Fil d'Ariane" class="breadcrumb-nav">
      <ol>
        <li><NuxtLink to="/">Accueil</NuxtLink></li>
        <li><NuxtLink to="/produits">Catalogue</NuxtLink></li>
        <li>
          <NuxtLink :to="{ path: '/produits', query: { category: product.category } }">
            {{ categoryLabel(product.category) }}
          </NuxtLink>
        </li>
        <li><span aria-current="page">{{ product.title }}</span></li>
      </ol>
    </nav>

    <article class="pdp">
      <ProductGallery :images="product.images" :title="product.title" />

      <div class="product__info">
        <p class="eyebrow">
          {{ categoryLabel(product.category) }}<template v-if="product.brand"> · {{ product.brand }}</template>
        </p>
        <h1 class="product__title">{{ product.title }}</h1>
        <RatingStars :rating="product.rating" />

        <p class="product__price">
          {{ formatPrice(product.price) }}
          <span v-if="badge" class="product__badge">{{ badge }}</span>
        </p>

        <p :class="['product__stock', `product__stock--${stock.level}`]">{{ stock.label }}</p>

        <div class="product__buy">
          <div class="qty" role="group" aria-label="Quantité">
            <button type="button" class="qty__btn" :disabled="quantity <= 1 || !stock.available" @click="setQuantity(quantity - 1)">
              <span aria-hidden="true">−</span><span class="sr-only">Diminuer la quantité</span>
            </button>
            <input
              class="qty__input"
              type="number"
              inputmode="numeric"
              min="1"
              :max="Math.max(1, maxQuantity)"
              :value="quantity"
              :disabled="!canAddMore"
              aria-label="Quantité à ajouter"
              @change="setQuantity(Number(($event.target as HTMLInputElement).value))"
            >
            <button
              type="button"
              class="qty__btn"
              :disabled="quantity >= maxQuantity || !stock.available"
              @click="setQuantity(quantity + 1)"
            >
              <span aria-hidden="true">+</span><span class="sr-only">Augmenter la quantité</span>
            </button>
          </div>
          <button type="button" class="btn product__add" :disabled="!canAddMore" @click="addToCart">
            {{ stock.available ? 'Ajouter au panier' : 'Rupture de stock' }}
          </button>
        </div>
        <div class="product__secondary">
          <CompareToggle :product-id="product.id" :product-title="product.title" />
          <NuxtLink v-if="inCart > 0" to="/panier" class="btn btn--secondary">
            Voir le panier ({{ inCart }})
          </NuxtLink>
        </div>
        <p v-if="stock.available && !canAddMore" class="muted">
          Vous avez déjà tout le stock disponible dans votre panier.
        </p>
        <p class="product__notice" role="status" aria-live="polite">{{ addMessage }}</p>

        <ul class="product__promises">
          <li>{{ product.shippingInformation }}</li>
          <li>{{ product.returnPolicy }}</li>
          <li>{{ product.warrantyInformation }}</li>
        </ul>

        <div class="product__sections">
          <details open class="fold">
            <summary>Description</summary>
            <p>{{ product.description }}</p>
          </details>
          <details class="fold">
            <summary>Caractéristiques</summary>
            <dl class="product__details">
              <div>
                <dt>Marque</dt>
                <dd>{{ product.brand ?? 'Non renseignée' }}</dd>
              </div>
              <div>
                <dt>Référence</dt>
                <dd>{{ product.sku }}</dd>
              </div>
              <div>
                <dt>Poids</dt>
                <dd>{{ product.weight }} g</dd>
              </div>
              <div>
                <dt>Dimensions</dt>
                <dd>{{ product.dimensions.width }} × {{ product.dimensions.height }} × {{ product.dimensions.depth }} cm</dd>
              </div>
              <div>
                <dt>Stock</dt>
                <dd>{{ product.stock }} unité{{ product.stock > 1 ? 's' : '' }}</dd>
              </div>
            </dl>
          </details>
          <details class="fold">
            <summary>Livraison</summary>
            <p>{{ product.shippingInformation }}</p>
            <p class="muted">Livraison offerte dès 80,00 € d’achat (hors mobilier).</p>
          </details>
          <details class="fold">
            <summary>Retours et garantie</summary>
            <p>{{ product.returnPolicy }}</p>
            <p>{{ product.warrantyInformation }}</p>
          </details>
        </div>
      </div>
    </article>

    <section v-if="product.reviews.length > 0" class="reviews" aria-labelledby="reviews-title">
      <div class="reviews__head">
        <h2 id="reviews-title">Avis clients</h2>
        <p class="reviews__summary">
          <span class="reviews__avg">{{ averageRating.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) }}</span>
          <span class="muted">/5 · {{ product.reviews.length }} avis</span>
        </p>
      </div>
      <ul class="reviews__list">
        <li v-for="(review, index) in product.reviews" :key="`${index}-${review.date}`" class="review">
          <RatingStars :rating="review.rating" />
          <p class="review__comment">{{ review.comment }}</p>
          <p class="review__meta">
            <strong>{{ review.reviewerName }}</strong>
            <time :datetime="review.date">{{ formatDate(review.date) }}</time>
          </p>
        </li>
      </ul>
    </section>

    <section v-if="related.length > 0" class="related" aria-labelledby="related-title">
      <h2 id="related-title" class="related__title">Dans le même rayon</h2>
      <ul class="related__grid">
        <li v-for="item in related" :key="item.id"><ProductCard :product="item" /></li>
      </ul>
    </section>

    <RecentlyViewed :exclude-id="productId" />
  </div>
</template>

<style scoped>
.pdp {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(28px, 5vw, 72px);
  margin-top: 28px;
  animation: rise 0.6s var(--ease-out) both;
}

.pdp > :first-child {
  position: sticky;
  top: 96px;
}

@media (max-width: 900px) {
  .pdp {
    grid-template-columns: 1fr;
  }

  .pdp > :first-child {
    position: static;
  }
}

.product__title {
  margin: 4px 0 14px;
  font-size: clamp(2.2rem, 4.6vw, 3.8rem);
  line-height: 1;
  letter-spacing: -0.035em;
}

.product__price {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 22px 0 6px;
  font-family: var(--font-display);
  font-size: 3rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}

.product__badge {
  padding: 4px 10px;
  background: var(--color-badge);
  color: #fff;
  font-family: var(--font-body);
  font-size: 0.85rem;
  letter-spacing: 0.04em;
}

.product__stock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 24px;
  font-weight: 600;
}

.product__stock::before {
  content: '';
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: currentcolor;
}

.product__stock--ok { color: var(--color-success); }
.product__stock--low { color: var(--color-warning); }
.product__stock--out { color: var(--color-danger); }

.product__buy {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.product__add {
  flex: 1;
  min-width: 200px;
  min-height: 52px;
}

.product__secondary {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.qty {
  display: inline-flex;
  align-items: stretch;
  border: 1px solid var(--color-text);
  border-radius: var(--radius);
  background: var(--color-surface);
}

.qty__btn {
  width: 48px;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font-size: 1.3rem;
  cursor: pointer;
  transition: background-color var(--duration-fast) ease;
}

.qty__btn:hover:not(:disabled) {
  background: var(--color-surface-muted);
}

.qty__btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.qty__input {
  width: 56px;
  border: 0;
  border-inline: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-weight: 700;
  text-align: center;
  appearance: textfield;
  -moz-appearance: textfield;
}

.qty__input::-webkit-outer-spin-button,
.qty__input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}

.product__notice {
  min-height: 1.5em;
  margin: 12px 0;
  font-weight: 600;
  color: var(--color-success);
}

.product__promises {
  display: grid;
  gap: 8px;
  margin: 8px 0 32px;
  padding: 18px 0;
  border-block: 1px solid var(--color-border);
  list-style: none;
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.product__promises li::before {
  content: '✦';
  margin-right: 10px;
  color: var(--color-accent);
}

/* Sections repliables */
.fold {
  border-bottom: 1px solid var(--color-border);
}

.fold summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 56px;
  font-family: var(--font-display);
  font-size: 1.35rem;
  cursor: pointer;
  list-style: none;
}

.fold summary::-webkit-details-marker {
  display: none;
}

.fold summary::after {
  content: '+';
  font-family: var(--font-body);
  font-size: 1.4rem;
  transition: transform var(--duration) var(--ease-out);
}

.fold[open] summary::after {
  transform: rotate(45deg);
}

.fold[open] > :not(summary) {
  animation: rise 0.4s var(--ease-out) both;
}

.fold p {
  margin: 0 0 14px;
}

.product__details {
  display: grid;
  margin: 0 0 14px;
}

.product__details div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--color-border);
}

.product__details dt {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.product__details dd {
  margin: 0;
}

/* Avis */
.reviews {
  margin-top: clamp(64px, 9vw, 112px);
}

.reviews__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 8px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-text);
}

.reviews__head h2 {
  margin: 0;
  font-size: clamp(1.8rem, 3.4vw, 2.6rem);
}

.reviews__avg {
  font-family: var(--font-display);
  font-size: 2.6rem;
  font-weight: 700;
}

.reviews__summary {
  margin: 0;
}

.reviews__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 0 40px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.review {
  padding: 22px 0;
  border-bottom: 1px solid var(--color-border);
}

.review__comment {
  margin: 10px 0;
  font-family: var(--font-display);
  font-size: 1.15rem;
  line-height: 1.4;
}

.review__meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

/* Produits liés */
.related {
  margin-top: clamp(64px, 9vw, 112px);
}

.related__title {
  margin: 0 0 28px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-text);
  font-size: clamp(1.8rem, 3.4vw, 2.6rem);
}

.related__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.related__grid > li {
  display: flex;
}

.related__grid > li > * {
  flex: 1;
}
</style>
