<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useCompareStore } from '~/stores/compare'
import type { User } from '~/types/dummyjson'

definePageMeta({
  middleware: 'auth',
})

useSeoMeta({
  title: 'Mon compte',
  robots: 'noindex',
})

const auth = useAuthStore()
const cart = useCartStore()
const compare = useCompareStore()

/** Outil de démo réservé au développement (retiré du build de production). */
const isDev = import.meta.dev

const testing = ref<boolean>(false)
const testResult = ref<string | null>(null)

/**
 * Démonstration du rafraîchissement « single-flight » :
 * 3 requêtes authentifiées partent en même temps. Si le token a expiré
 * (se connecter avec NUXT_PUBLIC_AUTH_EXPIRES_IN_MINS=1 et attendre 1 minute),
 * les 3 reçoivent une 401 mais un seul POST /auth/refresh est envoyé.
 */
async function testParallelRequests(): Promise<void> {
  testing.value = true
  testResult.value = null
  const before = auth.refreshCount
  try {
    await Promise.all([
      auth.authFetch<User>('/auth/me'),
      auth.authFetch<User>('/auth/me'),
      auth.authFetch<User>('/auth/me'),
    ])
    const refreshes = auth.refreshCount - before
    testResult.value = `3 requêtes réussies, ${refreshes} appel${refreshes > 1 ? 's' : ''} à /auth/refresh.`
  } catch {
    testResult.value = 'Session expirée : veuillez vous reconnecter.'
  } finally {
    testing.value = false
  }
}
</script>

<template>
  <div v-if="auth.user" class="account">
    <nav class="breadcrumb-nav" aria-label="Fil d'Ariane">
      <ol>
        <li><NuxtLink to="/">Accueil</NuxtLink></li>
        <li><span aria-current="page">Mon compte</span></li>
      </ol>
    </nav>

    <header class="account__head">
      <div>
        <p class="eyebrow">Mon compte</p>
        <h1 class="display account__title">
          Bonjour,<br><em>{{ auth.user.firstName }}</em>.
        </h1>
      </div>
      <img :src="auth.user.image" alt="" width="120" height="120" class="account__avatar" >
    </header>

    <div class="account__grid">
      <section class="account__block" aria-labelledby="profile-title">
        <h2 id="profile-title" class="account__block-title">Profil</h2>
        <dl class="account__list">
          <div>
            <dt>Nom</dt>
            <dd>{{ auth.user.firstName }} {{ auth.user.lastName }}</dd>
          </div>
          <div>
            <dt>Identifiant</dt>
            <dd>@{{ auth.user.username }}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>{{ auth.user.email }}</dd>
          </div>
          <div v-if="auth.user.phone">
            <dt>Téléphone</dt>
            <dd>{{ auth.user.phone }}</dd>
          </div>
          <div v-if="auth.user.age">
            <dt>Âge</dt>
            <dd>{{ auth.user.age }} ans</dd>
          </div>
        </dl>
      </section>

      <section class="account__block" aria-labelledby="activity-title">
        <h2 id="activity-title" class="account__block-title">Votre boutique</h2>
        <ul class="account__shortcuts">
          <li>
            <NuxtLink to="/panier" class="account__shortcut">
              Panier <span>{{ cart.itemCount }} article{{ cart.itemCount > 1 ? 's' : '' }}</span>
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/comparer" class="account__shortcut">
              Comparateur <span>{{ compare.count }} produit{{ compare.count > 1 ? 's' : '' }}</span>
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/produits" class="account__shortcut">Catalogue <span>→</span></NuxtLink>
          </li>
        </ul>
      </section>

      <section class="account__block" aria-labelledby="session-title">
        <h2 id="session-title" class="account__block-title">Session</h2>
        <div class="account__actions">
          <button
            v-if="isDev"
            type="button"
            class="btn btn--secondary"
            :disabled="testing"
            @click="testParallelRequests"
          >
            Tester 3 requêtes simultanées
          </button>
          <button type="button" class="btn btn--danger" @click="auth.logout()">Se déconnecter</button>
        </div>
        <p
          :class="['account__result', { 'account__result--error': testResult?.startsWith('Session expirée') }]"
          role="status"
          aria-live="polite"
        >
          {{ testResult }}
        </p>
      </section>
    </div>
  </div>

  <div v-else class="alert alert--info account__loading" role="status">
    <p>Chargement de votre compte…</p>
    <NuxtLink to="/connexion" class="btn">Se connecter</NuxtLink>
  </div>
</template>

<style scoped>
.account__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin: 24px 0 40px;
  padding-bottom: 28px;
  border-bottom: 1px solid var(--color-text);
}

.account__title em {
  color: var(--color-primary);
}

.account__avatar {
  width: 120px;
  height: 120px;
  border: 1px solid var(--color-text);
  border-radius: 50%;
  background: var(--color-accent-soft);
}

.account__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 40px;
}

.account__block-title {
  margin: 0 0 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--color-border);
  font-size: 1.5rem;
}

.account__list {
  display: grid;
  margin: 0;
}

.account__list div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--color-border);
}

.account__list dt {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.account__list dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.account__shortcuts {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.account__shortcut {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1.4rem;
  text-decoration: none;
  transition: padding var(--duration) var(--ease-out);
}

.account__shortcut span {
  font-family: var(--font-body);
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.account__shortcut:hover {
  padding-left: 12px;
  color: var(--color-primary);
}

.account__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.account__result {
  min-height: 1.5em;
  margin: 12px 0 0;
}

.account__result--error {
  color: var(--color-danger);
  font-weight: 600;
}

.account__loading {
  margin-top: 40px;
}

@media (max-width: 640px) {
  .account__avatar {
    width: 72px;
    height: 72px;
  }
}
</style>
