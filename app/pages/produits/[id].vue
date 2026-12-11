<script setup lang="ts">
import { useCartStore } from '~/stores/cart'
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

function addToCart(): void {
  const current = product.value
  if (!current) return
  cart.add(current)
  addMessage.value = cart.notice
}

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
    <nav aria-label="Fil d'Ariane" class="breadcrumb">
      <NuxtLink to="/produits">Catalogue</NuxtLink>
      <span aria-hidden="true"> / </span>
      <NuxtLink :to="{ path: '/produits', query: { category: product.category } }">
        {{ categoryLabel(product.category) }}
      </NuxtLink>
    </nav>

    <article class="product">
      <ProductGallery :images="product.images" :title="product.title" />

      <div class="product__info card">
        <p v-if="product.brand" class="product__brand muted">{{ product.brand }}</p>
        <h1 class="product__title">{{ product.title }}</h1>
        <RatingStars :rating="product.rating" />

        <p class="product__price">
          {{ formatPrice(product.price) }}
          <span v-if="badge" class="product__badge">{{ badge }}</span>
        </p>

        <p :class="['product__stock', `product__stock--${stock.level}`]">{{ stock.label }}</p>

        <div class="product__buy">
          <button type="button" class="btn" :disabled="!canAddMore" @click="addToCart">
            {{ stock.available ? 'Ajouter au panier' : 'Rupture de stock' }}
          </button>
          <NuxtLink v-if="inCart > 0" to="/panier" class="btn btn--secondary">
            Voir le panier ({{ inCart }})
          </NuxtLink>
          <CompareToggle :product-id="product.id" :product-title="product.title" />
        </div>
        <p v-if="stock.available && !canAddMore" class="muted">
          Vous avez déjà tout le stock disponible dans votre panier.
        </p>
        <p class="product__notice" role="status" aria-live="polite">{{ addMessage }}</p>

        <h2>Description</h2>
        <p>{{ product.description }}</p>

        <dl class="product__details">
          <div>
            <dt>Marque</dt>
            <dd>{{ product.brand ?? 'Non renseignée' }}</dd>
          </div>
          <div>
            <dt>Stock</dt>
            <dd>{{ product.stock }} unité{{ product.stock > 1 ? 's' : '' }}</dd>
          </div>
          <div>
            <dt>Garantie</dt>
            <dd>{{ product.warrantyInformation }}</dd>
          </div>
          <div>
            <dt>Livraison</dt>
            <dd>{{ product.shippingInformation }}</dd>
          </div>
          <div>
            <dt>Retours</dt>
            <dd>{{ product.returnPolicy }}</dd>
          </div>
        </dl>
      </div>
    </article>

    <section v-if="product.reviews.length > 0" class="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Avis clients</h2>
      <ul>
        <li v-for="review in product.reviews" :key="`${review.reviewerEmail}-${review.date}`" class="card review">
          <RatingStars :rating="review.rating" />
          <p>{{ review.comment }}</p>
          <p class="muted">{{ review.reviewerName }}</p>
        </li>
      </ul>
    </section>

    <RecentlyViewed :exclude-id="productId" />
  </div>
</template>

<style scoped>
.breadcrumb {
  margin: 24px 0;
  font-size: 0.9rem;
  text-transform: capitalize;
}

.breadcrumb a {
  color: var(--color-text-muted);
}

.breadcrumb a:hover {
  color: var(--color-primary);
}

.product {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: clamp(24px, 5vw, 64px);
  animation: rise 0.6s var(--ease-out) both;
}

.product__info {
  align-self: start;
  position: sticky;
  top: 92px;
  padding: clamp(20px, 3vw, 36px);
  border-width: 2px;
  border-color: var(--color-text);
  box-shadow: 8px 8px 0 var(--color-accent);
}

.product__brand {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.85rem;
}

.product__title {
  margin: 4px 0 12px;
  font-size: clamp(2.2rem, 5vw, 3.6rem);
  line-height: 1;
  letter-spacing: -0.03em;
}

.product__price {
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: var(--font-display);
  font-size: 3rem;
  letter-spacing: -0.03em;
  font-weight: 700;
  margin: 20px 0 12px;
}

.product__badge {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--color-badge);
  color: #fff;
  font-size: 1rem;
}

.product__stock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  font-weight: 600;
}

.product__stock::before {
  content: '';
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: currentColor;
}

.product__stock--ok {
  color: var(--color-success);
}

.product__stock--low {
  color: var(--color-warning);
}

.product__stock--out {
  color: var(--color-danger);
}

.product__buy {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.product__notice {
  min-height: 1.5em;
}

.product__details {
  display: grid;
  margin: 24px 0 0;
  border-top: 1px solid var(--color-text);
}

.product__details div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--color-border);
}

.product__details dt {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.product__details dd {
  margin: 0;
}

.reviews ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  list-style: none;
  padding: 0;
}

.reviews {
  margin-top: 64px;
}

.review {
  padding: 20px;
}

.review p {
  margin: 8px 0 0;
}
</style>
