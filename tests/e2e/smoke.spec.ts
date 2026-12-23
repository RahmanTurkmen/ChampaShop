import { expect, test } from '@playwright/test'

test.describe('smoke : les pages principales s’affichent', () => {
  test('l’accueil affiche son titre et le lien vers le catalogue', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Accueil · ChampaShop/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Bienvenue chez ChampaShop' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voir le catalogue' })).toBeVisible()
  })

  test('le catalogue affiche des produits', async ({ page }) => {
    await page.goto('/produits')
    await expect(page.getByRole('heading', { level: 1, name: 'Catalogue' })).toBeVisible()
    // Les produits viennent de DummyJSON : chaque carte est un <article> avec un titre et un lien
    const cards = page.getByRole('article')
    await expect(cards.first()).toBeVisible()
    expect(await cards.count()).toBeGreaterThan(0)
    await expect(cards.first().getByRole('link').first()).toHaveAttribute(
      'href',
      /^\/produits\/\d+$/,
    )
  })

  test('le panier vide propose de découvrir le catalogue', async ({ page }) => {
    await page.goto('/panier')
    await expect(page.getByRole('heading', { level: 1, name: 'Panier' })).toBeVisible()
    await expect(page.getByText('Votre panier est vide.')).toBeVisible()
  })
})
