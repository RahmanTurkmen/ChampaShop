<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const auth = useAuthStore()

const cartLabel = computed<string>(() => {
  const count = cart.itemCount
  return count === 0 ? 'Panier vide' : `Panier : ${count} article${count > 1 ? 's' : ''}`
})

/** Région vide (sans bordure) tant qu'il n'y a pas de message de fusion */
const mergeNoticeClass = computed<string[]>(() => {
  const notice = cart.mergeNotice
  if (!notice) return []
  return ['alert', notice.error ? 'alert--error' : 'alert--info']
})

/**
 * Le bouton cliqué disparaît avec le message : le focus suit le pattern de CompareBar.vue et
 * RecentlyViewed.vue (retour au contenu principal) pour ne pas retomber sur `<body>`.
 */
async function dismissMergeNotice(): Promise<void> {
  cart.dismissMergeNotice()
  await nextTick()
  document.getElementById('contenu')?.focus()
}
</script>

<template>
  <div class="layout">
    <a class="skip-link" href="#contenu">Aller au contenu</a>

    <header class="header">
      <div class="container header__inner">
        <NuxtLink to="/" class="logo">Champa<span>Shop</span></NuxtLink>

        <nav aria-label="Navigation principale">
          <ul class="nav">
            <li><NuxtLink to="/produits">Catalogue</NuxtLink></li>
            <li>
              <NuxtLink to="/panier" :aria-label="cartLabel">
                Panier
                <span v-if="cart.itemCount > 0" class="nav__badge" aria-hidden="true">
                  {{ cart.itemCount }}
                </span>
              </NuxtLink>
            </li>
            <li v-if="auth.isLoggedIn && auth.user">
              <NuxtLink to="/compte">{{ auth.user.firstName }}</NuxtLink>
            </li>
            <li v-else><NuxtLink to="/connexion">Connexion</NuxtLink></li>
          </ul>
        </nav>
      </div>
    </header>

    <main id="contenu" class="container main" tabindex="-1">
      <!--
        Résultat de la fusion du panier à la connexion (F9b). Dans le layout : la région existe
        déjà quand le message arrive (sinon il ne serait pas lu) et reste visible après la
        redirection qui suit la connexion.
      -->
      <div class="merge-notice" :class="{ 'merge-notice--visible': cart.mergeNotice }">
        <p role="status" aria-live="polite" :class="mergeNoticeClass">
          {{ cart.mergeNotice?.message }}
        </p>
        <button
          v-if="cart.mergeNotice"
          type="button"
          class="btn btn--secondary"
          @click="dismissMergeNotice"
        >
          Fermer le message
        </button>
      </div>
      <slot />
    </main>

    <!-- Dans le layout : la sélection reste visible pendant toute la navigation -->
    <CompareBar />

    <footer class="footer">
      <div class="container">
        <p class="muted">
          ChampaShop, boutique fictive. Données :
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
  top: -60px;
  z-index: 10;
  padding: 10px 16px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  border-radius: var(--radius);
}

.skip-link:focus {
  top: 12px;
}

.header {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 64px;
  flex-wrap: wrap;
}

.logo {
  font-size: 1.4rem;
  font-weight: 800;
  text-decoration: none;
  color: var(--color-text);
  /* Cible tactile d'au moins 44 px de haut (relevé par l'audit : 34 px) */
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}

.logo span {
  color: var(--color-primary);
}

.nav {
  display: flex;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: var(--radius);
  color: var(--color-text);
  text-decoration: none;
  font-weight: 600;
}

.nav a:hover,
.nav a.router-link-active {
  background: var(--color-surface-muted);
}

.nav__badge {
  min-width: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: 0.8rem;
  text-align: center;
}

.main {
  flex: 1;
  padding-bottom: 48px;
}

.main:focus {
  outline: none;
}

.merge-notice p {
  margin: 0;
}

.merge-notice--visible {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-top: 16px;
}

.merge-notice--visible p {
  flex: 1 1 280px;
}

.footer {
  border-top: 1px solid var(--color-border);
  padding: 16px 0;
  font-size: 0.9rem;
}
</style>
