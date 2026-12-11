<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useCompareStore } from '~/stores/compare'

const cart = useCartStore()
const auth = useAuthStore()
const compare = useCompareStore()
const route = useRoute()

const cartLabel = computed<string>(() => {
  const count = cart.itemCount
  return count === 0 ? 'Panier vide' : `Panier : ${count} article${count > 1 ? 's' : ''}`
})

const compareLabel = computed<string>(() =>
  compare.count === 0 ? 'Comparateur' : `Comparateur : ${compare.count} produit${compare.count > 1 ? 's' : ''}`,
)

const menuOpen = ref<boolean>(false)
const searchTerm = ref<string>(typeof route.query.q === 'string' ? route.query.q : '')

// Le champ de recherche suit l'URL (retour arrière, lien partagé) ; le menu se ferme à chaque navigation
watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
    searchTerm.value = route.path === '/produits' && typeof route.query.q === 'string' ? route.query.q : ''
  },
)

async function onSearch(): Promise<void> {
  const q = searchTerm.value.trim()
  menuOpen.value = false
  await navigateTo({ path: '/produits', query: q ? { q } : {} })
}

function onEscape(event: KeyboardEvent): void {
  if (event.key === 'Escape' && menuOpen.value) menuOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', onEscape))
</script>

<template>
  <div class="layout">
    <a class="skip-link" href="#contenu">Aller au contenu</a>

    <header class="header">
      <div class="container header__inner">
        <NuxtLink to="/" class="logo">
          <svg class="logo__mark" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false">
            <circle cx="10" cy="23" r="5" />
            <circle cx="21" cy="14" r="3.5" />
            <circle cx="12" cy="7" r="2.2" />
            <circle cx="25" cy="25" r="2" />
          </svg>
          <span>Champa<em>Shop</em></span>
        </NuxtLink>

        <button
          type="button"
          class="header__toggle"
          :aria-expanded="menuOpen"
          aria-controls="menu-principal"
          @click="menuOpen = !menuOpen"
        >
          <span class="header__burger" aria-hidden="true" />
          <span class="sr-only">{{ menuOpen ? 'Fermer le menu' : 'Ouvrir le menu' }}</span>
        </button>

        <div id="menu-principal" :class="['header__menu', { 'header__menu--open': menuOpen }]">
          <nav aria-label="Navigation principale">
            <ul class="nav">
              <li><NuxtLink to="/produits">Catalogue</NuxtLink></li>
              <li>
                <NuxtLink to="/comparer" :aria-label="compareLabel">
                  Comparer
                  <span v-if="compare.count > 0" :key="`c${compare.count}`" class="nav__count" aria-hidden="true">
                    {{ compare.count }}
                  </span>
                </NuxtLink>
              </li>
              <li>
                <NuxtLink to="/panier" :aria-label="cartLabel">
                  Panier
                  <span v-if="cart.itemCount > 0" :key="cart.itemCount" class="nav__badge" aria-hidden="true">
                    {{ cart.itemCount }}
                  </span>
                </NuxtLink>
              </li>
              <li v-if="auth.isLoggedIn && auth.user">
                <NuxtLink to="/compte">{{ auth.user.firstName }}</NuxtLink>
              </li>
              <li v-else><NuxtLink to="/connexion" class="nav__cta">Connexion</NuxtLink></li>
            </ul>
          </nav>

          <form class="search" role="search" action="/produits" method="get" @submit.prevent="onSearch">
            <label for="header-search" class="sr-only">Rechercher un produit</label>
            <input
              id="header-search"
              v-model="searchTerm"
              class="search__input"
              type="search"
              name="q"
              placeholder="Rechercher…"
              autocomplete="off"
            >
            <button type="submit" class="search__submit">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </svg>
              <span class="sr-only">Lancer la recherche</span>
            </button>
          </form>
        </div>
      </div>
    </header>

    <main id="contenu" class="container main" tabindex="-1">
      <slot />
    </main>

    <!-- Dans le layout : la sélection reste visible pendant toute la navigation -->
    <CompareBar />

    <footer class="footer">
      <div class="container">
        <div class="footer__grid">
          <div class="footer__about">
            <p class="footer__brand">Champa<em>Shop</em></p>
            <p class="footer__text">
              Une boutique en ligne rapide et accessible : catalogue, comparateur, panier avec promotions.
            </p>
          </div>

          <nav aria-labelledby="footer-shop" class="footer__col">
            <h2 id="footer-shop" class="footer__title">Boutique</h2>
            <ul>
              <li><NuxtLink to="/produits">Catalogue</NuxtLink></li>
              <li><NuxtLink to="/produits?category=beauty">Beauté</NuxtLink></li>
              <li><NuxtLink to="/comparer">Comparateur</NuxtLink></li>
              <li><NuxtLink to="/panier">Panier</NuxtLink></li>
            </ul>
          </nav>

          <nav aria-labelledby="footer-account" class="footer__col">
            <h2 id="footer-account" class="footer__title">Compte</h2>
            <ul>
              <li v-if="auth.isLoggedIn"><NuxtLink to="/compte">Mon compte</NuxtLink></li>
              <li v-else><NuxtLink to="/connexion">Connexion</NuxtLink></li>
            </ul>
          </nav>

          <div class="footer__col">
            <h2 class="footer__title">Conditions</h2>
            <ul>
              <li>Livraison offerte dès 80 € (hors mobilier)</li>
              <li>−10 € dès 50 € avec le code TROYES10</li>
              <li>−10 % dès 3 articles beauté</li>
            </ul>
          </div>
        </div>

        <p class="footer__legal">
          Boutique fictive réalisée dans le cadre du cours de Front avancé : aucune commande réelle. Données produits :
          <a href="https://dummyjson.com" rel="noopener">DummyJSON</a>.
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.skip-link {
  position: absolute;
  left: 16px;
  top: -80px;
  z-index: 40;
  padding: 10px 18px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  border-radius: var(--radius);
  font-weight: 600;
  transition: top var(--duration-fast) var(--ease-out);
}

.skip-link:focus {
  top: 12px;
  color: var(--color-on-primary);
}

.header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--color-header);
  border-bottom: 1px solid var(--color-text);
  backdrop-filter: blur(14px) saturate(1.4);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  min-height: 72px;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  text-decoration: none;
  color: var(--color-text);
}

.logo:hover {
  color: var(--color-text);
}

.logo em,
.footer__brand em {
  font-style: italic;
  color: var(--color-primary);
}

.logo__mark {
  fill: var(--color-accent);
  overflow: visible;
}

.logo__mark circle {
  transition: transform 0.6s var(--ease-out);
}

.logo:hover .logo__mark circle:nth-child(1) { transform: translateY(-3px); }
.logo:hover .logo__mark circle:nth-child(2) { transform: translateY(-5px); }
.logo:hover .logo__mark circle:nth-child(3) { transform: translateY(-7px); }
.logo:hover .logo__mark circle:nth-child(4) { transform: translateY(-4px); }

.header__menu {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: 1;
  justify-content: flex-end;
}

.header__toggle {
  display: none;
  width: 44px;
  height: 44px;
  border: 1px solid var(--color-text);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
}

.header__burger,
.header__burger::before,
.header__burger::after {
  display: block;
  width: 18px;
  height: 2px;
  margin: 0 auto;
  background: currentcolor;
  transition: transform var(--duration) var(--ease-out), opacity var(--duration-fast) ease;
}

.header__burger {
  position: relative;
}

.header__burger::before,
.header__burger::after {
  content: '';
  position: absolute;
  left: 0;
}

.header__burger::before { top: -6px; }
.header__burger::after { top: 6px; }

.header__toggle[aria-expanded='true'] .header__burger { background: transparent; }
.header__toggle[aria-expanded='true'] .header__burger::before { transform: translateY(6px) rotate(45deg); }
.header__toggle[aria-expanded='true'] .header__burger::after { transform: translateY(-6px) rotate(-45deg); }

.nav {
  display: flex;
  align-items: center;
  gap: 2px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav a {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  color: var(--color-text);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  letter-spacing: 0.02em;
}

.nav a::after {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 8px;
  height: 2px;
  background: var(--color-accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--duration) var(--ease-out);
}

.nav a:hover::after,
.nav a.router-link-active::after {
  transform: scaleX(1);
}

.nav__cta {
  border: 1px solid var(--color-text);
  border-radius: var(--radius);
}

.nav__cta::after {
  display: none;
}

.nav__cta:hover {
  background: var(--color-text);
  color: var(--color-bg);
}

.nav__badge,
.nav__count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
  animation: badge-pop 0.45s var(--ease-out);
}

.nav__count {
  background: var(--color-accent);
  color: var(--color-on-accent);
}

@keyframes badge-pop {
  0% { transform: scale(0.4); }
  60% { transform: scale(1.25); }
  100% { transform: scale(1); }
}

.search {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--color-text);
  transition: border-color var(--duration-fast) ease;
}

.search:focus-within {
  border-bottom-color: var(--color-accent);
  box-shadow: 0 1px 0 var(--color-accent);
}

.search__input {
  width: 140px;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 0.92rem;
  transition: width var(--duration) var(--ease-out);
}

.search__input:focus {
  width: 220px;
}

.search__input:focus-visible {
  outline: none;
}

.search__input::placeholder {
  color: var(--color-text-muted);
}

.search__submit {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
}

.search__submit svg {
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
}

@media (max-width: 860px) {
  .header__toggle {
    display: block;
  }

  .header__menu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    flex-direction: column-reverse;
    align-items: stretch;
    gap: 8px;
    padding: 12px 20px 24px;
    background: var(--color-bg);
    border-bottom: 1px solid var(--color-text);
    visibility: hidden;
    opacity: 0;
    transform: translateY(-8px);
    transition:
      opacity var(--duration) ease,
      transform var(--duration) var(--ease-out),
      visibility 0s linear var(--duration);
  }

  .header__menu--open {
    visibility: visible;
    opacity: 1;
    transform: none;
    transition-delay: 0s;
  }

  .nav {
    flex-direction: column;
    align-items: stretch;
  }

  .nav a {
    justify-content: space-between;
    min-height: 52px;
    border-bottom: 1px solid var(--color-border);
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 400;
  }

  .nav a::after {
    display: none;
  }

  .search__input,
  .search__input:focus {
    width: 100%;
    flex: 1;
  }

  .search {
    margin-bottom: 8px;
  }
}

.main {
  flex: 1;
  padding-bottom: 96px;
}

.main:focus {
  outline: none;
}

.footer {
  margin-top: 40px;
  padding: 64px 0 32px;
  background: var(--color-text);
  color: var(--color-bg);
}

.footer a {
  color: var(--color-bg);
}

.footer a:hover {
  color: var(--color-accent);
}

.footer__grid {
  display: grid;
  grid-template-columns: 1.6fr repeat(3, 1fr);
  gap: 40px;
}

.footer__brand {
  margin: 0 0 12px;
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.footer__brand em {
  color: var(--color-accent);
}

.footer__text {
  max-width: 34ch;
  margin: 0;
  opacity: 0.75;
}

.footer__title {
  margin: 0 0 16px;
  font-family: var(--font-body);
  font-size: 0.75rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.6;
}

.footer__col ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.95rem;
}

.footer__legal {
  margin: 56px 0 0;
  padding-top: 24px;
  border-top: 1px solid rgb(255 255 255 / 0.18);
  font-size: 0.82rem;
  opacity: 0.65;
}

@media (max-width: 860px) {
  .footer__grid {
    grid-template-columns: 1fr 1fr;
  }

  .footer__about {
    grid-column: 1 / -1;
  }
}
</style>
