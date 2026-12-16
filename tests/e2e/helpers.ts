import type { Page } from '@playwright/test'

/** Ce que Nuxt expose sur `window` côté navigateur (inutile de typer le reste) */
interface NuxtWindow {
  useNuxtApp?: () => { isHydrating: boolean }
}

/**
 * Ouvre une page et attend que Vue l'ait hydratée. Le HTML rendu par le serveur est visible
 * avant que le JavaScript soit prêt : remplir et envoyer un formulaire à ce moment-là déclenche
 * un envoi natif du navigateur (la page se recharge) au lieu du gestionnaire Vue. Sans cette
 * attente, un test réussit ou échoue selon la vitesse de la machine.
 */
export async function gotoHydrated(page: Page, url: string): Promise<void> {
  await page.goto(url)
  await page.waitForFunction(() => {
    const app = (window as unknown as NuxtWindow).useNuxtApp?.()
    return app !== undefined && !app.isHydrating
  })
}
