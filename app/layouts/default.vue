<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const auth = useAuthStore()

const cartLabel = computed<string>(() => {
  const count = cart.itemCount
  return count === 0 ? 'Panier vide' : `Panier : ${count} article${count > 1 ? 's' : ''}`
})
</script>

<template>
  <div class="layout">
    <a class="skip-link" href="#contenu">Aller au contenu</a>

    <header class="header">
      <div class="container header__inner">
        <NuxtLink to="/" class="logo">
          <svg class="logo__mark" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false">
            <circle cx="10" cy="23" r="5" />
            <circle cx="21" cy="14" r="3.5" />
            <circle cx="12" cy="7" r="2.2" />
            <circle cx="25" cy="25" r="2" />
          </svg>
          <span>Champa<em>Shop</em></span>
        </NuxtLink>

        <nav aria-label="Navigation principale">
          <ul class="nav">
            <li><NuxtLink to="/produits">Catalogue</NuxtLink></li>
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
      </div>
    </header>

    <main id="contenu" class="container main" tabindex="-1">
      <slot />
    </main>

    <!-- Dans le layout : la sélection reste visible pendant toute la navigation -->
    <CompareBar />

    <footer class="footer">
      <div class="container footer__inner">
        <p class="footer__brand">Champa<em>Shop</em></p>
        <p class="muted footer__text">
          Boutique fictive réalisée dans le cadre du cours de Front avancé. Données :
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
  z-index: 20;
  padding: 10px 18px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  border-radius: 999px;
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
  z-index: 10;
  background: var(--color-header);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(14px) saturate(1.4);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 68px;
  flex-wrap: wrap;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 700;
  letter-spacing: -0.02em;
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

/* Les bulles montent d'un cran au survol du logo */
.logo__mark circle {
  transition: transform 0.6s var(--ease-out);
}

.logo:hover .logo__mark circle:nth-child(1) { transform: translateY(-3px); }
.logo:hover .logo__mark circle:nth-child(2) { transform: translateY(-5px); }
.logo:hover .logo__mark circle:nth-child(3) { transform: translateY(-7px); }
.logo:hover .logo__mark circle:nth-child(4) { transform: translateY(-4px); }

.nav {
  display: flex;
  align-items: center;
  gap: 4px;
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
  border-radius: 999px;
  color: var(--color-text);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.95rem;
}

/* Soulignement qui se dessine au survol et sur la page courante */
.nav a::after {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 8px;
  height: 2px;
  border-radius: 2px;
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
  border: 1px solid var(--color-border-strong);
}

.nav__cta::after {
  display: none;
}

.nav__cta:hover {
  background: var(--color-surface-muted);
}

.nav__badge {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: 0.78rem;
  font-weight: 700;
  text-align: center;
  animation: badge-pop 0.45s var(--ease-out);
}

@keyframes badge-pop {
  0% {
    transform: scale(0.4);
  }

  60% {
    transform: scale(1.25);
  }

  100% {
    transform: scale(1);
  }
}

.main {
  flex: 1;
  padding-bottom: 72px;
}

.main:focus {
  outline: none;
}

.footer {
  border-top: 1px solid var(--color-border);
  background: var(--color-surface-muted);
  padding: 40px 0;
}

.footer__inner {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px 40px;
  flex-wrap: wrap;
}

.footer__brand {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.8rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.footer__text {
  margin: 0;
  max-width: 48ch;
  font-size: 0.9rem;
}
</style>
