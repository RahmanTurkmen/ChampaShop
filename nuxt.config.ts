// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@pinia/nuxt', '@nuxt/eslint', '@nuxt/test-utils/module'],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s · ChampaShop',
      title: 'Boutique en ligne',
      meta: [
        { name: 'description', content: 'ChampaShop : la boutique en ligne rapide et accessible.' },
        { name: 'theme-color', content: '#17493a' },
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
    },
  },

  compatibilityDate: '2025-07-15',

  typescript: {
    strict: true,
    typeCheck: true,
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },
})
