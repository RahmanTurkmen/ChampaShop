<script setup lang="ts">
import type { RecentlyViewedProduct } from '~/types/dummyjson'
import { formatPrice } from '~/utils/money'

const props = defineProps<{
  /** Produit courant à exclure de la liste (ex. : sa propre fiche produit) */
  excludeId?: number
  /** Affiche un message quand l'historique est vide (accueil) au lieu de masquer la section */
  showEmpty?: boolean
}>()

const api = useProductsApi()
const recentlyViewed = useRecentlyViewed()

const visibleIds = computed<number[]>(() =>
  recentlyViewed.ids.filter((id: number) => id !== props.excludeId),
)

/**
 * Chargement en parallèle, résilient : DummyJSON n'a pas d'appel multi-id, donc un appel
 * léger par produit (select réduit). Avec Promise.allSettled, l'échec d'un produit (ex. :
 * supprimé depuis de l'API) n'empêche pas l'affichage des autres ; on les retire simplement.
 */
const { data: products } = await useAsyncData<RecentlyViewedProduct[]>(
  () => `recently-viewed:${visibleIds.value.join(',')}`,
  async (_nuxtApp, { signal }) => {
    if (visibleIds.value.length === 0) return []
    const results = await Promise.allSettled(
      visibleIds.value.map((id) => api.getRecentlyViewedProduct(id, signal)),
    )
    const byId = new Map<number, RecentlyViewedProduct>()
    for (const result of results) {
      if (result.status === 'fulfilled') {
        byId.set(result.value.id, result.value)
      }
    }
    // L'ordre de la liste (plus récent en premier) doit être conservé, Promise.allSettled
    // ne le garantit pas forcément selon les temps de réponse de chaque appel.
    return visibleIds.value.flatMap((id) => {
      const product = byId.get(id)
      return product ? [product] : []
    })
  },
  { default: () => [], watch: [visibleIds] },
)

/** La section disparaît après un effacement : le focus suit le pattern de CompareBar.vue. */
async function handleClear(): Promise<void> {
  recentlyViewed.clear()
  await nextTick()
  document.getElementById('contenu')?.focus()
}
</script>

<template>
  <section
    v-if="(products && products.length > 0) || showEmpty"
    class="recently-viewed"
    aria-labelledby="recently-viewed-title"
  >
    <div class="recently-viewed__header">
      <h2 id="recently-viewed-title" class="recently-viewed__title">Vus récemment</h2>
      <button v-if="products && products.length > 0" type="button" class="chip" @click="handleClear">
        Effacer l'historique
      </button>
    </div>

    <ul v-if="products && products.length > 0" class="recently-viewed__list">
      <li v-for="product in products" :key="product.id">
        <NuxtLink :to="`/produits/${product.id}`" class="recently-viewed__card">
          <img :src="product.thumbnail" alt="" width="120" height="120" class="recently-viewed__image" >
          <p class="recently-viewed__name">{{ product.title }}</p>
          <p class="recently-viewed__price">{{ formatPrice(product.price) }}</p>
        </NuxtLink>
      </li>
    </ul>
    <p v-else class="recently-viewed__empty muted">
      Les produits que vous consultez apparaîtront ici, pour les retrouver en un clic.
      <NuxtLink to="/produits">Parcourir le catalogue</NuxtLink>
    </p>
  </section>
</template>

<style scoped>
.recently-viewed {
  margin-top: clamp(64px, 9vw, 112px);
}

.recently-viewed__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-text);
}

.recently-viewed__title {
  margin: 0;
  font-size: clamp(1.8rem, 3.4vw, 2.6rem);
}

.recently-viewed__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.recently-viewed__card {
  display: block;
  color: inherit;
  text-decoration: none;
  transition: transform var(--duration) var(--ease-out);
}

.recently-viewed__card:hover {
  transform: translateY(-3px);
  color: inherit;
}

.recently-viewed__image {
  width: 100%;
  aspect-ratio: 1;
  padding: 10%;
  object-fit: contain;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
}

.recently-viewed__card:hover .recently-viewed__image {
  border-color: var(--color-text);
}

.recently-viewed__name {
  margin: 10px 0 2px;
  font-size: 0.9rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recently-viewed__price {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
}

.recently-viewed__empty {
  margin: 0;
  padding: 32px;
  border: 1px dashed var(--color-border-strong);
}
</style>
