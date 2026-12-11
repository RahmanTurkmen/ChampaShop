<script setup lang="ts">
import {
  PAGE_SIZE,
  clampPage,
  parseCatalogQuery,
  toRouteQuery,
  type CatalogQuery,
} from '~/utils/catalog'

const route = useRoute()
const api = useProductsApi()

/** L'URL est la source de vérité : tout l'état du catalogue est dérivé de route.query */
const state = computed<CatalogQuery>(() => parseCatalogQuery(route.query))

const { data: categories } = await useAsyncData(
  'categories',
  (_nuxtApp, { signal }) => api.getCategories(signal),
  { default: () => [] },
)

/**
 * Une clé par combinaison de filtres : la réponse d'une ancienne recherche est rangée sous
 * son ancienne clé et ne peut donc jamais écraser l'affichage de la recherche la plus récente.
 * Le `signal` annule en plus la requête HTTP devenue inutile.
 */
const {
  data: catalog,
  status,
  refresh,
} = await useAsyncData(
  () => `catalog:${JSON.stringify(toRouteQuery(state.value))}`,
  (_nuxtApp, { signal }) => api.getCatalogPage(state.value, signal),
)

const categoryName = computed<string>(
  () => categories.value.find((item) => item.slug === state.value.category)?.name ?? '',
)

useSeoMeta({
  title: () => (categoryName.value ? `Catalogue : ${categoryName.value}` : 'Catalogue'),
  description: 'Parcourez le catalogue ChampaShop : recherche, filtres par catégorie, prix et note.',
  ogTitle: 'Catalogue ChampaShop',
  ogDescription: 'Parcourez le catalogue ChampaShop.',
})

async function updateUrl(patch: Partial<CatalogQuery>, replace = false): Promise<void> {
  const next: CatalogQuery = { ...state.value, ...patch, page: patch.page ?? 1 }
  await navigateTo({ path: '/produits', query: toRouteQuery(next) }, { replace })
}

function linkFor(page: number): { path: string; query: Record<string, string> } {
  return { path: '/produits', query: toRouteQuery({ ...state.value, page }) }
}

/**
 * Page hors limites (?page=999 alors qu'il n'y a que 3 pages) : on redirige vers la dernière
 * page valide plutôt que d'afficher « Aucun produit ». `replace` évite de garder l'URL invalide
 * dans l'historique.
 */
async function redirectIfPageOutOfRange(): Promise<void> {
  if (!catalog.value) return
  const validPage = clampPage(state.value.page, catalog.value.pageCount)
  if (validPage !== state.value.page) {
    await navigateTo(linkFor(validPage), { replace: true })
  }
}

await redirectIfPageOutOfRange()
watch(catalog, redirectIfPageOutOfRange)

const SORT_LABELS: Record<string, string> = { price: 'prix', rating: 'note', title: 'titre' }

interface ActiveFilter {
  key: string
  label: string
  to: { path: string; query: Record<string, string> }
}

/** Filtres actifs sous forme de pastilles : chacune est un lien qui retire uniquement ce filtre. */
const activeFilters = computed<ActiveFilter[]>(() => {
  const current = state.value
  const without = (patch: Partial<CatalogQuery>): ActiveFilter['to'] => ({
    path: '/produits',
    query: toRouteQuery({ ...current, ...patch, page: 1 }),
  })
  const list: ActiveFilter[] = []
  if (current.q) list.push({ key: 'q', label: `Recherche : ${current.q}`, to: without({ q: '' }) })
  if (current.category) {
    list.push({ key: 'category', label: categoryName.value || current.category, to: without({ category: '' }) })
  }
  if (current.minPrice !== null) {
    list.push({ key: 'min', label: `Dès ${current.minPrice} €`, to: without({ minPrice: null }) })
  }
  if (current.maxPrice !== null) {
    list.push({ key: 'max', label: `Jusqu’à ${current.maxPrice} €`, to: without({ maxPrice: null }) })
  }
  if (current.sortBy) list.push({ key: 'sort', label: `Tri : ${SORT_LABELS[current.sortBy] ?? current.sortBy}`, to: without({ sortBy: null }) })
  return list
})

/** Tiroir de filtres (mobile) : ouverture/fermeture, Échap, retour du focus sur le bouton. */
const filtersOpen = ref<boolean>(false)
const filtersButton = ref<HTMLButtonElement | null>(null)
const filtersTitle = ref<HTMLElement | null>(null)

async function openFilters(): Promise<void> {
  filtersOpen.value = true
  await nextTick()
  filtersTitle.value?.focus()
}

function closeFilters(): void {
  filtersOpen.value = false
  filtersButton.value?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && filtersOpen.value) closeFilters()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
// Une navigation (filtre appliqué) referme le tiroir
watch(() => route.fullPath, () => (filtersOpen.value = false))

const resultLabel = computed<string>(() => {
  const total = catalog.value?.total ?? 0
  return total === 0 ? 'Aucun produit' : `${total} produit${total > 1 ? 's' : ''}`
})
</script>

<template>
  <div>
    <nav class="breadcrumb-nav" aria-label="Fil d'Ariane">
      <ol>
        <li><NuxtLink to="/">Accueil</NuxtLink></li>
        <li><span aria-current="page">Catalogue</span></li>
      </ol>
    </nav>

    <header class="catalog__head">
      <h1 class="display">Catalogue</h1>
      <p class="catalog__intro">
        Beauté, parfums, mobilier, high-tech : cherchez, filtrez, puis comparez jusqu’à quatre produits côte à côte.
      </p>
    </header>

    <div class="catalog__bar">
      <p class="catalog__count" role="status" aria-live="polite">
        <template v-if="status === 'pending'">Chargement des produits…</template>
        <template v-else-if="catalog">{{ resultLabel }}</template>
      </p>
      <button
        ref="filtersButton"
        type="button"
        class="btn btn--secondary catalog__open"
        aria-controls="catalog-filters"
        :aria-expanded="filtersOpen"
        @click="openFilters"
      >
        Filtres<span v-if="activeFilters.length > 0"> ({{ activeFilters.length }})</span>
      </button>
    </div>

    <ul v-if="activeFilters.length > 0" class="catalog__chips" aria-label="Filtres actifs">
      <li v-for="filter in activeFilters" :key="filter.key">
        <NuxtLink :to="filter.to" class="chip">
          {{ filter.label }}
          <span aria-hidden="true">×</span>
          <span class="sr-only">Retirer ce filtre</span>
        </NuxtLink>
      </li>
      <li><NuxtLink to="/produits" class="catalog__clear">Tout effacer</NuxtLink></li>
    </ul>

    <div class="catalog__layout">
      <div v-if="filtersOpen" class="catalog__overlay" aria-hidden="true" @click="closeFilters" />
      <aside
        id="catalog-filters"
        :class="['catalog__side', { 'catalog__side--open': filtersOpen }]"
        aria-label="Filtres du catalogue"
      >
        <div class="catalog__side-head">
          <h2 ref="filtersTitle" class="catalog__side-title" tabindex="-1">Filtres</h2>
          <button type="button" class="chip" @click="closeFilters">Fermer</button>
        </div>
        <CatalogFilters
          :state="state"
          :categories="categories"
          @search="(q) => updateUrl({ q }, true)"
          @apply="(patch) => updateUrl(patch)"
        />
      </aside>

      <div class="catalog__main">
        <div v-if="status === 'error'" class="alert alert--error catalog__error" role="alert">
          <p>Impossible de charger les produits. Vérifiez votre connexion.</p>
          <button type="button" class="btn" @click="() => refresh()">Réessayer</button>
        </div>

        <ul v-else-if="status === 'pending' && !catalog" class="catalog__grid" aria-hidden="true">
          <li v-for="index in PAGE_SIZE" :key="index"><ProductCardSkeleton /></li>
        </ul>

        <div v-else-if="catalog && catalog.products.length === 0" class="catalog__empty">
          <p class="catalog__empty-title">Aucun résultat.</p>
          <p class="muted">Essayez un autre mot, élargissez la fourchette de prix ou retirez un filtre.</p>
          <NuxtLink to="/produits" class="btn">Voir tous les produits</NuxtLink>
        </div>

        <template v-else-if="catalog">
          <ul class="catalog__grid stagger">
            <li v-for="product in catalog.products" :key="product.id">
              <ProductCard :product="product" />
            </li>
          </ul>

          <CatalogPagination :page="catalog.page" :page-count="catalog.pageCount" :link-for="linkFor" />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.catalog__head {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: end;
  gap: 24px 48px;
  margin: 24px 0 36px;
  padding-bottom: 28px;
  border-bottom: 1px solid var(--color-text);
}

.catalog__intro {
  margin: 0;
  max-width: 36ch;
  color: var(--color-text-muted);
}

@media (max-width: 860px) {
  .catalog__head {
    grid-template-columns: 1fr;
  }
}

.catalog__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
  margin-bottom: 12px;
}

.catalog__count {
  margin: 0;
  font-weight: 600;
}

.catalog__open {
  display: none;
}

.catalog__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0 0 24px;
  padding: 0;
  list-style: none;
}

.catalog__clear {
  font-size: 0.85rem;
  font-weight: 600;
}

.catalog__layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 40px;
  align-items: start;
}

.catalog__side {
  position: sticky;
  top: 96px;
}

.catalog__side-head {
  display: none;
}

.catalog__overlay {
  display: none;
}

.catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 20px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.catalog__grid > li {
  display: flex;
}

.catalog__grid > li > * {
  flex: 1;
}

.catalog__error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.catalog__empty {
  padding: 64px 32px;
  border: 1px dashed var(--color-border-strong);
  text-align: center;
}

.catalog__empty-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 2.4rem;
}

@media (max-width: 960px) {
  .catalog__layout {
    grid-template-columns: 1fr;
  }

  .catalog__open {
    display: inline-flex;
  }

  /* Tiroir : le panneau glisse depuis le bas, le reste de la page est assombri */
  .catalog__side {
    position: fixed;
    inset: auto 0 0;
    z-index: 50;
    max-height: 88vh;
    overflow-y: auto;
    padding: 20px 20px 28px;
    background: var(--color-bg);
    border-top: 1px solid var(--color-text);
    visibility: hidden;
    transform: translateY(100%);
    transition:
      transform var(--duration) var(--ease-out),
      visibility 0s linear var(--duration);
  }

  .catalog__side--open {
    visibility: visible;
    transform: none;
    transition-delay: 0s;
  }

  .catalog__side-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .catalog__side-title {
    margin: 0;
    font-size: 1.6rem;
  }

  .catalog__overlay {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 45;
    background: rgb(15 20 17 / 0.55);
    animation: fade 0.25s ease;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
}
</style>
