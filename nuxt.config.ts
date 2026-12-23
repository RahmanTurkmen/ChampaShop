// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@pinia/nuxt', '@nuxt/eslint', '@nuxt/test-utils/module'],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s · ChampaShop',
      title: 'Boutique en ligne',
      meta: [
        { name: 'description', content: 'ChampaShop : la boutique en ligne rapide et accessible.' },
        { name: 'theme-color', content: '#0f766e' },
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    },
  },

  runtimeConfig: {
    public: {
      // URL de l'API DummyJSON (surchargée par NUXT_PUBLIC_API_BASE)
      apiBase: 'https://dummyjson.com',
      // URL publique du site, utilisée pour le sitemap et les balises Open Graph
      siteUrl: 'http://localhost:3000',
      // Durée de vie du token d'accès. Mettre 1 (NUXT_PUBLIC_AUTH_EXPIRES_IN_MINS=1) pour tester le refresh.
      authExpiresInMins: 30,
      // Démo des avis, avec `npm run dev` uniquement (ignorée par le build de production) :
      // NUXT_PUBLIC_REVIEWS_FIXTURES=true remplace les avis de chaque fiche par les 52 avis de
      // tests/fixtures/reviews.json (tri, filtre, dates).
      reviewsFixtures: false,
    },
  },

  compatibilityDate: '2025-07-15',

  typescript: {
    strict: true,
    typeCheck: true,
    // `nuxt typecheck` vérifie aussi la config Playwright et les tests e2e (T2)
    nodeTsConfig: {
      include: ['../playwright.config.ts', '../tests/e2e/**/*'],
    },
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },
})
