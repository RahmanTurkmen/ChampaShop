import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Tests unitaires des fonctions pures (utils/), sans Vue ni Nuxt.
export default defineConfig({
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./app', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.spec.ts'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['app/utils/**/*.ts'],
      // skipFull: false : les fichiers couverts à 100 % restent listés dans le terminal et la CI
      reporter: [['text', { skipFull: false }], 'html'],
      // La CI échoue si la couverture du moteur de promotions passe sous 90 %
      // (lignes, branches et fonctions). Les autres fichiers de utils/ apparaissent dans le
      // rapport (include ci-dessus) mais n'ont pas de seuil bloquant.
      thresholds: {
        'app/utils/promotions.ts': {
          lines: 90,
          branches: 90,
          functions: 90,
        },
      },
    },
  },
})
