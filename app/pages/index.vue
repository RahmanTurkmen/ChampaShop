<script setup lang="ts">
useSeoMeta({
  title: 'Accueil',
  description:
    'ChampaShop, la boutique en ligne rapide et accessible : beauté, high-tech, maison, épicerie…',
  ogTitle: 'ChampaShop',
  ogDescription: 'La boutique en ligne rapide et accessible.',
  ogType: 'website',
})

const highlights = [
  { title: 'Beauté', text: '−10 % dès 3 articles beauté achetés.', to: '/produits?category=beauty' },
  { title: 'Code TROYES10', text: '−10,00 € dès 50,00 € d’achat.', to: '/produits' },
  { title: 'Livraison offerte', text: 'Dès 80,00 € d’achat (hors mobilier).', to: '/produits' },
]
</script>

<template>
  <div>
    <section class="hero" aria-labelledby="hero-title">
      <span v-for="n in 7" :key="n" :class="['bubble', `bubble--${n}`]" aria-hidden="true" />

      <p class="eyebrow hero__eyebrow">Boutique en ligne</p>
      <h1 id="hero-title" class="hero__title">
        Bienvenue chez <em>ChampaShop</em>
      </h1>
      <p class="hero__lead">Des milliers de sourires, quelques centaines de produits.</p>
      <div class="hero__actions">
        <NuxtLink to="/produits" class="btn hero__cta">
          Voir le catalogue <span aria-hidden="true" class="hero__arrow">→</span>
        </NuxtLink>
        <NuxtLink to="/produits?category=beauty" class="btn btn--secondary">Rayon beauté</NuxtLink>
      </div>
    </section>

    <section class="offers-section reveal" aria-labelledby="offers-title">
      <h2 id="offers-title">Nos offres</h2>
      <ul class="offers">
        <li v-for="(item, index) in highlights" :key="item.title" class="offer">
          <span class="offer__number" aria-hidden="true">0{{ index + 1 }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
          <NuxtLink :to="item.to" class="offer__link">
            En profiter<span class="sr-only"> : {{ item.title }}</span>
            <span aria-hidden="true" class="offer__arrow">→</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <RecentlyViewed />
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin-top: 28px;
  padding: clamp(48px, 9vw, 112px) clamp(24px, 6vw, 80px);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(120% 90% at 100% 0%, var(--color-accent-soft), transparent 60%),
    var(--color-surface);
  border: 1px solid var(--color-border);
}

.hero > :not(.bubble) {
  animation: rise 0.8s var(--ease-out) both;
}

.hero .hero__title {
  animation-delay: 80ms;
  max-width: 14ch;
  margin: 0 0 20px;
  font-size: clamp(2.6rem, 7.5vw, 5.4rem);
  line-height: 1;
  letter-spacing: -0.03em;
}

.hero__title em {
  display: block;
  color: var(--color-primary);
}

.hero .hero__lead {
  animation-delay: 170ms;
  max-width: 38ch;
  margin: 0 0 32px;
  font-size: clamp(1.05rem, 2vw, 1.3rem);
  color: var(--color-text-muted);
}

.hero .hero__actions {
  animation-delay: 260ms;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.hero__cta:hover .hero__arrow {
  transform: translateX(4px);
}

.hero__arrow {
  transition: transform var(--duration) var(--ease-out);
}

/* Bulles de champagne : décor pur, très discret */
.bubble {
  position: absolute;
  bottom: -40px;
  z-index: -1;
  border-radius: 50%;
  border: 2px solid var(--color-accent);
  opacity: 0;
  animation: float 9s linear infinite;
}

.bubble--1 { right: 8%; width: 18px; height: 18px; animation-delay: 0s; }
.bubble--2 { right: 15%; width: 34px; height: 34px; animation-delay: 1.8s; animation-duration: 11s; }
.bubble--3 { right: 24%; width: 12px; height: 12px; animation-delay: 3.4s; }
.bubble--4 { right: 33%; width: 24px; height: 24px; animation-delay: 5.2s; animation-duration: 12s; }
.bubble--5 { right: 4%; width: 42px; height: 42px; animation-delay: 2.6s; animation-duration: 13s; }
.bubble--6 { right: 42%; width: 14px; height: 14px; animation-delay: 6.5s; }
.bubble--7 { right: 20%; width: 20px; height: 20px; animation-delay: 7.8s; animation-duration: 10s; }

@keyframes float {
  0% {
    transform: translate(0, 0);
    opacity: 0;
  }

  12% {
    opacity: 0.55;
  }

  85% {
    opacity: 0.35;
  }

  100% {
    transform: translate(-18px, -520px);
    opacity: 0;
  }
}

.offers-section {
  margin-top: 72px;
}

.offers-section h2 {
  margin: 0 0 24px;
  font-size: clamp(1.6rem, 3vw, 2.2rem);
}

.offers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0;
  list-style: none;
  padding: 0;
  margin: 0;
  border-top: 1px solid var(--color-text);
}

.offer {
  position: relative;
  padding: 24px 24px 28px 0;
  border-bottom: 1px solid var(--color-border);
}

.offer__number {
  display: block;
  margin-bottom: 20px;
  font-family: var(--font-display);
  font-size: 2.6rem;
  line-height: 1;
  color: var(--color-accent);
}

.offer h3 {
  margin: 0 0 6px;
  font-size: 1.35rem;
}

.offer p {
  margin: 0 0 16px;
  color: var(--color-text-muted);
}

.offer__link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.offer__arrow {
  transition: transform var(--duration) var(--ease-out);
}

.offer__link:hover .offer__arrow {
  transform: translateX(5px);
}
</style>
