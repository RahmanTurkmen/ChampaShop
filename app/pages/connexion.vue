<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { getHttpStatus } from '~/utils/http'
import { safeRedirectPath } from '~/utils/redirect'

const auth = useAuthStore()
const route = useRoute()

const username = ref<string>('')
const password = ref<string>('')
const errorMessage = ref<string | null>(null)
const submitting = ref<boolean>(false)
const showPassword = ref<boolean>(false)

const redirectTo = computed<string>(() => safeRedirectPath(route.query.redirect))

// Déjà connecté : inutile d'afficher le formulaire
if (auth.isLoggedIn) {
  await navigateTo(redirectTo.value, { replace: true })
}

async function onSubmit(): Promise<void> {
  errorMessage.value = null
  submitting.value = true
  try {
    await auth.login(username.value.trim(), password.value)
    await navigateTo(redirectTo.value, { replace: true })
  } catch (error) {
    errorMessage.value =
      getHttpStatus(error) === 400
        ? 'Identifiant ou mot de passe incorrect.'
        : 'Connexion impossible pour le moment. Réessayez plus tard.'
  } finally {
    submitting.value = false
  }
}

useSeoMeta({
  title: 'Connexion',
  description: 'Connectez-vous à votre compte ChampaShop.',
  robots: 'noindex',
})
</script>

<template>
  <div class="login">
    <section class="login__brand" aria-hidden="true">
      <p class="login__logo">Champa<em>Shop</em></p>
      <p class="login__quote">Retrouvez votre panier, votre sélection et vos produits comparés.</p>
      <span class="login__bubble login__bubble--1" />
      <span class="login__bubble login__bubble--2" />
      <span class="login__bubble login__bubble--3" />
    </section>

    <section class="login__panel" aria-labelledby="login-title">
      <p class="eyebrow">Espace client</p>
      <h1 id="login-title" class="login__title">Bon retour.</h1>

      <form class="login__form" novalidate @submit.prevent="onSubmit">
        <div v-if="errorMessage" class="alert alert--error" role="alert">{{ errorMessage }}</div>

        <div class="field">
          <label for="login-username">Nom d'utilisateur</label>
          <input
            id="login-username"
            v-model="username"
            class="input"
            type="text"
            name="username"
            autocomplete="username"
            required
          >
        </div>

        <div class="field">
          <label for="login-password">Mot de passe</label>
          <div class="login__password">
            <input
              id="login-password"
              v-model="password"
              class="input"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              required
            >
            <button
              type="button"
              class="login__reveal"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? 'Masquer' : 'Afficher' }}<span class="sr-only"> le mot de passe</span>
            </button>
          </div>
        </div>

        <button type="submit" class="btn login__submit" :disabled="submitting || !username || !password">
          {{ submitting ? 'Connexion…' : 'Se connecter' }}
        </button>
      </form>

      <details class="login__demo">
        <summary>Compte de démonstration</summary>
        <p class="muted">
          Pour tester la boutique : <code>emilys</code> / <code>emilyspass</code>
        </p>
      </details>
    </section>
  </div>
</template>

<style scoped>
.login {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  margin-top: 32px;
  border: 1px solid var(--color-text);
  border-radius: var(--radius-lg);
  overflow: hidden;
  animation: rise 0.6s var(--ease-out) both;
}

.login__brand {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 48px;
  min-height: 520px;
  padding: clamp(28px, 4vw, 56px);
  overflow: hidden;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.login__logo {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 4rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1;
}

.login__logo em {
  display: block;
  font-weight: 400;
}

.login__quote {
  max-width: 24ch;
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-style: italic;
  opacity: 0.9;
}

.login__bubble {
  position: absolute;
  z-index: -1;
  bottom: -40px;
  border: 2px solid currentcolor;
  border-radius: 50%;
  opacity: 0;
  animation: login-float 10s linear infinite;
}

.login__bubble--1 { right: 14%; width: 26px; height: 26px; }
.login__bubble--2 { right: 36%; width: 14px; height: 14px; animation-delay: 3s; }
.login__bubble--3 { right: 60%; width: 38px; height: 38px; animation-delay: 6s; animation-duration: 13s; }

@keyframes login-float {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 0.5; }
  100% { transform: translateY(-560px); opacity: 0; }
}

.login__panel {
  align-self: center;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  padding: clamp(28px, 4vw, 56px);
}

.login__title {
  margin: 0 0 28px;
  font-size: clamp(2.4rem, 5vw, 3.6rem);
  letter-spacing: -0.035em;
}

.login__form {
  display: grid;
  gap: 20px;
}

.login__password {
  position: relative;
  display: flex;
}

.login__password .input {
  flex: 1;
  padding-right: 96px;
}

.login__reveal {
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
  padding: 0 14px;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.login__submit {
  min-height: 52px;
}

.login__demo {
  margin-top: 32px;
  padding-top: 18px;
  border-top: 1px solid var(--color-border);
  font-size: 0.9rem;
}

.login__demo summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--color-text-muted);
}

.login__demo p {
  margin: 10px 0 0;
}

@media (max-width: 800px) {
  .login {
    grid-template-columns: 1fr;
  }

  .login__brand {
    min-height: 0;
    gap: 16px;
  }
}
</style>
