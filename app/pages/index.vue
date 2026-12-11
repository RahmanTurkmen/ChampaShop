<script setup lang="ts">
import type { CompareThumbnail, ProductSummary } from '~/types/dummyjson'
import { DEFAULT_CATALOG_QUERY } from '~/utils/catalog'

useSeoMeta({
  title: 'Accueil',
  description:
    'ChampaShop, la boutique en ligne rapide et accessible : beauté, high-tech, maison, épicerie…',
  ogTitle: 'ChampaShop',
  ogDescription: 'La boutique en ligne rapide et accessible.',
  ogType: 'website',
})

const api = useProductsApi()

interface Shelf {
  name: string
  slug: string
}

const shelves: Shelf[] = [
  { name: 'Beauté', slug: 'beauty' },
  { name: 'Parfums', slug: 'fragrances' },
  { name: 'Mobilier', slug: 'furniture' },
  { name: 'Ordinateurs', slug: 'laptops' },
  { name: 'Smartphones', slug: 'smartphones' },
]

const ticker = [
  '−10 % beauté dès 3 articles',
  'Code TROYES10',
  'Livraison offerte dès 80 €',
  'Comparez jusqu’à 4 produits',
]

const offers = [
  { figure: '−10 %', title: 'Rayon beauté', text: 'Dès 3 articles beauté dans le panier.', to: '/produits?category=beauty' },
  { figure: '−10 €', title: 'Code TROYES10', text: 'Dès 50,00 € d’achat, à saisir dans le panier.', to: '/panier' },
  { figure: '0 €', title: 'Livraison offerte', text: 'Dès 80,00 € d’achat, hors mobilier.', to: '/produits' },
]

/**
 * Sélection du moment : les mieux notés (même appel léger que le catalogue).
 * Les couvertures de rayons : un produit réel par catégorie. Promise.allSettled : un rayon
 * sans image n'empêche pas l'affichage des autres.
 */
const { data: home } = await useAsyncData('home', async (_nuxtApp, { signal }) => {
  const [featuredResult, ...coverResults] = await Promise.allSettled([
    api.getCatalogPage({ ...DEFAULT_CATALOG_QUERY, sortBy: 'rating', order: 'desc' }, signal),
    ...shelves.map((shelf) => api.getCategoryCover(shelf.slug, signal)),
  ])
  const featured: ProductSummary[] = featuredResult.status === 'fulfilled' ? featuredResult.value.products : []
  const covers: Record<string, CompareThumbnail | null> = {}
  shelves.forEach((shelf, index) => {
    const result = coverResults[index]
    covers[shelf.slug] = result?.status === 'fulfilled' ? result.value : null
  })
  return { featured, covers }
})

const featured = computed<ProductSummary[]>(() => home.value?.featured ?? [])
const heroProducts = computed<ProductSummary[]>(() => featured.value.slice(0, 3))
const gridProducts = computed<ProductSummary[]>(() => featured.value.slice(3, 11))
</script>

<template>
  <div>
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero__text">
        <p class="eyebrow">Boutique en ligne · Troyes</p>
        <h1 id="hero-title" class="display hero__title">
          Le goût<br>
          du <em>beau</em>,<br>
          sans chichi.
        </h1>
        <p class="hero__lead">
          Beauté, mobilier, high-tech : un catalogue à comparer, des promotions calculées au centime.
        </p>
        <div class="hero__actions">
          <NuxtLink to="/produits" class="btn">
            Voir le catalogue <span aria-hidden="true" class="hero__arrow">→</span>
          </NuxtLink>
          <NuxtLink to="/comparer" class="btn btn--secondary">Comparer</NuxtLink>
        </div>
      </div>

      <ul v-if="heroProducts.length > 0" class="hero__visual" aria-label="Sélection du moment">
        <li v-for="(product, index) in heroProducts" :key="product.id" :class="['hero__tile', `hero__tile--${index + 1}`]">
          <NuxtLink :to="`/produits/${product.id}`" class="hero__tile-link">
            <img :src="product.thumbnail" :alt="product.title" :width="320" :height="320" :loading="index === 0 ? 'eager' : 'lazy'" >
            <span class="hero__tile-label">{{ product.title }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <div class="ticker">
      <div class="ticker__track" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="ticker__group">
          <span v-for="item in ticker" :key="item" class="ticker__item">{{ item }}</span>
        </span>
      </div>
      <p class="sr-only">{{ ticker.join(', ') }}</p>
    </div>

    <section class="section reveal" aria-labelledby="shelves-title">
      <div class="section__head">
        <h2 id="shelves-title" class="section__title">Les rayons</h2>
        <NuxtLink to="/produits" class="section__link">Tout le catalogue <span aria-hidden="true">→</span></NuxtLink>
      </div>
      <ul class="shelves">
        <li v-for="(shelf, index) in shelves" :key="shelf.slug" :class="['shelves__item', `shelves__item--${index + 1}`]">
          <NuxtLink :to="`/produits?category=${shelf.slug}`" class="shelf">
            <img
              v-if="home?.covers[shelf.slug]"
              :src="home.covers[shelf.slug]!.thumbnail"
              alt=""
              width="300"
              height="300"
              loading="lazy"
              class="shelf__image"
            >
            <span class="shelf__name">{{ shelf.name }}</span>
            <span class="shelf__num" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="section reveal" aria-labelledby="offers-title">
      <div class="section__head">
        <h2 id="offers-title" class="section__title">Les offres</h2>
        <p class="muted section__note">Calculées automatiquement dans votre panier.</p>
      </div>
      <ul class="offers">
        <li v-for="offer in offers" :key="offer.title">
          <NuxtLink :to="offer.to" class="offer">
            <span class="offer__figure">{{ offer.figure }}</span>
            <span class="offer__title">{{ offer.title }}</span>
            <span class="offer__text">{{ offer.text }}</span>
            <span class="offer__arrow" aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section v-if="gridProducts.length > 0" class="section reveal" aria-labelledby="featured-title">
      <div class="section__head">
        <h2 id="featured-title" class="section__title">Les mieux notés</h2>
        <NuxtLink to="/produits?sortBy=rating&order=desc" class="section__link">
          Voir la sélection <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
      <ul class="featured stagger">
        <li v-for="product in gridProducts" :key="product.id"><ProductCard :product="product" /></li>
      </ul>
    </section>

    <RecentlyViewed show-empty />
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(24px, 5vw, 72px);
  padding: clamp(40px, 7vw, 96px) 0 clamp(48px, 8vw, 104px);
}

.hero__text > * {
  animation: rise 0.8s var(--ease-out) both;
}

.hero__text > :nth-child(2) { animation-delay: 70ms; }
.hero__text > :nth-child(3) { animation-delay: 160ms; }
.hero__text > :nth-child(4) { animation-delay: 240ms; }

.hero__title {
  margin: 0 0 28px;
}

.hero__title em {
  color: var(--color-primary);
}

.hero__lead {
  max-width: 40ch;
  margin: 0 0 32px;
  font-size: clamp(1.05rem, 1.6vw, 1.25rem);
  color: var(--color-text-muted);
}

.hero__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.hero__arrow {
  transition: transform var(--duration) var(--ease-out);
}

.btn:hover .hero__arrow {
  transform: translateX(4px);
}

/* Composition en escalier de trois vrais produits */
.hero__visual {
  position: relative;
  min-height: clamp(360px, 44vw, 560px);
  margin: 0;
  padding: 0;
  list-style: none;
}

.hero__tile {
  position: absolute;
  width: 56%;
  aspect-ratio: 4 / 5;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  overflow: hidden;
  animation: rise 0.9s var(--ease-out) both;
}

.hero__tile--1 { top: 0; left: 0; animation-delay: 120ms; }
.hero__tile--2 { top: 14%; right: 0; animation-delay: 240ms; background: var(--color-accent-soft); }
.hero__tile--3 { bottom: 0; left: 18%; width: 44%; animation-delay: 360ms; }

.hero__tile-link {
  display: block;
  height: 100%;
  color: inherit;
  text-decoration: none;
}

.hero__tile img {
  width: 100%;
  height: 100%;
  padding: 10%;
  object-fit: contain;
  transition: transform 0.8s var(--ease-out);
}

.hero__tile:hover img {
  transform: scale(1.08) rotate(-2deg);
}

.hero__tile-label {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 12px;
  background: var(--color-text);
  color: var(--color-bg);
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transform: translateY(100%);
  transition: transform var(--duration) var(--ease-out);
}

.hero__tile:hover .hero__tile-label,
.hero__tile:focus-within .hero__tile-label {
  transform: none;
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
  }

  .hero__visual {
    min-height: 420px;
  }
}

/* Bandeau défilant : quatre groupes identiques, on avance d'un quart = boucle sans saut */
.ticker {
  overflow: hidden;
  margin: 0 calc(50% - 50vw);
  padding: 16px 0;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.ticker__track {
  display: flex;
  width: max-content;
  animation: ticker 36s linear infinite;
}

.ticker:hover .ticker__track {
  animation-play-state: paused;
}

.ticker__group {
  display: flex;
}

.ticker__item {
  padding: 0 28px;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-style: italic;
  white-space: nowrap;
}

.ticker__item::after {
  content: '✦';
  margin-left: 56px;
  font-style: normal;
  opacity: 0.7;
}

@keyframes ticker {
  to {
    transform: translateX(-25%);
  }
}

.section {
  margin-top: clamp(64px, 9vw, 112px);
}

.section__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 28px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-text);
}

.section__title {
  margin: 0;
  font-size: clamp(1.8rem, 3.4vw, 2.6rem);
}

.section__note {
  margin: 0;
  font-size: 0.9rem;
}

.section__link {
  font-weight: 600;
  font-size: 0.92rem;
}

/* Rayons : mosaïque éditoriale asymétrique */
.shelves {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: clamp(150px, 20vw, 240px);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.shelves__item--1 { grid-column: span 3; grid-row: span 2; }
.shelves__item--2 { grid-column: span 3; }
.shelves__item--3 { grid-column: span 3; }
.shelves__item--4 { grid-column: span 3; }
.shelves__item--5 { grid-column: span 3; }

.shelf {
  position: relative;
  display: block;
  height: 100%;
  overflow: hidden;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  text-decoration: none;
}

.shelves__item--1 .shelf,
.shelves__item--4 .shelf {
  background: var(--color-accent-soft);
}

.shelf__image {
  position: absolute;
  right: -4%;
  bottom: -6%;
  width: 62%;
  height: 90%;
  object-fit: contain;
  transition: transform 0.8s var(--ease-out);
}

.shelf:hover .shelf__image {
  transform: scale(1.1) translate(-3%, -3%);
}

.shelf__name {
  position: absolute;
  top: 18px;
  left: 20px;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.6vw, 2.4rem);
  letter-spacing: -0.02em;
}

.shelf__num {
  position: absolute;
  bottom: 18px;
  left: 20px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text-muted);
}

.shelf::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 2px solid transparent;
  transition: border-color var(--duration) ease;
  pointer-events: none;
}

.shelf:hover::after {
  border-color: var(--color-text);
}

@media (max-width: 720px) {
  .shelves {
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 180px;
  }

  .shelves__item--1 { grid-column: span 2; grid-row: span 1; }
  .shelves__item--2,
  .shelves__item--3,
  .shelves__item--4,
  .shelves__item--5 { grid-column: span 1; }
}

/* Offres : trois colonnes typographiques */
.offers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border-left: 1px solid var(--color-border);
}

.offer {
  position: relative;
  display: grid;
  gap: 6px;
  height: 100%;
  padding: 28px 28px 56px;
  border-right: 1px solid var(--color-border);
  color: var(--color-text);
  text-decoration: none;
  transition: background-color var(--duration) ease;
}

.offer:hover {
  background: var(--color-surface);
  color: var(--color-text);
}

.offer__figure {
  font-family: var(--font-display);
  font-size: clamp(3.4rem, 6vw, 5.2rem);
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--color-primary);
}

.offer__title {
  font-weight: 700;
}

.offer__text {
  color: var(--color-text-muted);
  max-width: 28ch;
}

.offer__arrow {
  position: absolute;
  left: 28px;
  bottom: 22px;
  font-size: 1.4rem;
  transition: transform var(--duration) var(--ease-out);
}

.offer:hover .offer__arrow {
  transform: translateX(8px);
}

.featured {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
