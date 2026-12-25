import { useAuthStore } from '~/stores/auth'

/**
 * Middleware de route « auth » : protège les pages privées (ex. : /compte).
 * Un visiteur non connecté est envoyé vers /connexion?redirect=<page demandée>.
 *
 * Si les jetons sont là mais que le profil n'a pas pu être chargé (échec passager de /auth/me
 * pendant le rendu serveur), on retente une fois avant de renvoyer vers la connexion.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore()
  if (!auth.isLoggedIn && auth.hasTokens) {
    await auth.fetchUser()
  }
  if (!auth.isLoggedIn) {
    return navigateTo({ path: '/connexion', query: { redirect: to.fullPath } })
  }
})
