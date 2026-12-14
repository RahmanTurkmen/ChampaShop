<script setup lang="ts">
import type { PublicProduct } from '~/types/dummyjson'
import { useCartStore } from '~/stores/cart'
import { categoryLabel } from '~/utils/category'
import { getHttpStatus } from '~/utils/http'
import { formatPrice } from '~/utils/money'
import {
  mergeReviewQuery,
  parseReviewQuery,
  toPublicReview,
  type ReviewQuery,
} from '~/utils/reviews'
import { discountBadge, stockStatus, type StockStatus } from '~/utils/stock'

const route = useRoute()
const api = useProductsApi()
const cart = useCartStore()
const { siteUrl, reviewsFixtures } = useRuntimeConfig().public

const productId = Number(route.params.id)

// Identifiant non numérique : vraie 404 sans même appeler l'API
if (!Number.isInteger(productId) || productId <= 0) {
  throw createError({ statusCode: 404, statusMessage: 'Produit introuvable', fatal: true })
}

/**
 * Démo, en développement seulement (`npm run dev` avec NUXT_PUBLIC_REVIEWS_FIXTURES=true) : les
 * avis du produit sont remplacés par le jeu de 52 avis des tests, dont les e-mails passent eux
 * aussi par `toPublicReview`.
 * `import.meta.dev` vaut `false` au build : Vite retire alors la branche et l'`import()`, et le
 * jeu de test n'est jamais copié dans les fichiers publics de production (sinon il le serait,
 * même avec la démo désactivée).
 */
async function withFixtureReviews(loaded: PublicProduct): Promise<PublicProduct> {
  if (!import.meta.dev || !reviewsFixtures) return loaded
  const { default: fixtures } = await import('~~/tests/fixtures/reviews.json')
  return { ...loaded, reviews: fixtures.map(toPublicReview) }
}

// Clé fixe : changer le tri ou le filtre des avis (route.query) ne relance pas ce chargement.
const { data: product, error } = await useAsyncData(
  `product:${productId}`,
  async (_nuxtApp, { signal }) => withFixtureReviews(await api.getProduct(productId, signal)),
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

/** L'URL est la source de vérité des avis : ?avis_tri=note_desc&avis_notes=4,5 */
const reviewQuery = computed<ReviewQuery>(() => parseReviewQuery(route.query))

/**
 * Seule la query change (même chemin) : Nuxt ne remonte pas en haut de la page et ne recharge
 * pas le produit. `replace` évite d'ajouter une entrée d'historique à chaque case cochée.
 */
async function updateReviewQuery(next: ReviewQuery): Promise<void> {
  await navigateTo(
    { path: route.path, query: mergeReviewQuery(route.query, next) },
    { replace: true },
  )
}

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

      <div class="product__info">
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

    <ReviewList :reviews="product.reviews" :query="reviewQuery" @update="updateReviewQuery" />

    <RecentlyViewed :exclude-id="productId" />
  </div>
</template>

<style scoped>
.breadcrumb {
  margin: 16px 0;
  text-transform: capitalize;
}

.product {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 32px;
}

.product__brand {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.85rem;
}

.product__title {
  margin: 4px 0 8px;
}

.product__price {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 1.8rem;
  font-weight: 800;
  margin: 16px 0 8px;
}

.product__badge {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--color-badge);
  color: #fff;
  font-size: 1rem;
}

.product__stock {
  font-weight: 600;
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
  gap: 8px;
  margin: 0;
}

.product__details div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 8px;
}

.product__details dt {
  font-weight: 600;
}

.product__details dd {
  margin: 0;
}
</style>
