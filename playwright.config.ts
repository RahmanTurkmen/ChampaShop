import { defineConfig, devices } from '@playwright/test'

/**
 * Tests de bout en bout (T2). Ils tournent sur le BUILD DE PRODUCTION (`npm run build`), pas sur
 * `nuxt dev` : c'est ce qui est réellement déployé (rendu serveur, bundles minifiés, cookies).
 * `webServer` démarre ce serveur avant les tests et l'arrête après.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100)
const BASE_URL = `http://localhost:${PORT}`
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    // Traces et captures conservées seulement quand un test échoue
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Un seul navigateur : CI plus rapide
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node .output/server/index.mjs',
    url: BASE_URL,
    env: { PORT: String(PORT), NITRO_PORT: String(PORT) },
    // En local, on réutilise un serveur déjà lancé ; en CI, toujours un serveur neuf
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
})
