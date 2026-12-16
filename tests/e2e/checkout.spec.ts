import { expect, test, type Page } from '@playwright/test'
import { gotoHydrated } from './helpers'

/**
 * Parcours complet « invité → connexion → fusion du panier → commande » (T3), sur le build de
 * production. Les produits sont choisis par identifiant ; le panier du compte, la création de la
 * commande et l'échec de connexion sont simulés avec `page.route()` : le test ne dépend pas de
 * l'état réel des paniers de DummyJSON. Tous les `page.route()` interceptent des requêtes faites
 * par le NAVIGATEUR (la fusion du panier part de la page de connexion, voir F9b) : un appel fait
 * par le serveur Nuxt ne passerait pas par là.
 */

// Produits réels de DummyJSON, choisis par identifiant (stocks élevés, prix stables)
const A = { id: 1, title: 'Essence Mascara Lash Princess', price: 9.99 } // beauté
const B = { id: 6, title: 'Calvin Klein CK One', price: 49.99 }
const C = { id: 7, title: 'Chanel Coco Noir Eau De', price: 129.99 }

const ORDER_ID = 4242

/** Panier du compte (GET /carts/user/1) : A×3 et C×1, sans catégorie ni stock comme chez DummyJSON */
const ACCOUNT_CARTS = {
  carts: [
    {
      id: 1,
      userId: 1,
      total: 0,
      discountedTotal: 0,
      totalProducts: 2,
      totalQuantity: 4,
      products: [
        { ...A, quantity: 3, total: 0, discountPercentage: 0, discountedTotal: 0, thumbnail: '' },
        { ...C, quantity: 1, total: 0, discountPercentage: 0, discountedTotal: 0, thumbnail: '' },
      ],
    },
  ],
  total: 1,
  skip: 0,
  limit: 30,
}

async function addToCart(page: Page, product: { id: number }, times: number): Promise<void> {
  await gotoHydrated(page, `/produits/${product.id}`)
  const button = page.getByRole('button', { name: 'Ajouter au panier' })
  await expect(button).toBeEnabled()
  for (let i = 0; i < times; i++) await button.click()
  await expect(page.getByRole('link', { name: `Voir le panier (${times})` })).toBeVisible()
}

async function logIn(page: Page, password = 'emilyspass'): Promise<void> {
  await page.getByLabel("Nom d'utilisateur").fill('emilys')
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}

/** Quantité affichée pour un produit dans une liste de panier */
function quantityOf(page: Page, title: string) {
  return page.getByRole('spinbutton', { name: `Quantité de ${title}` })
}

/** Vérifie que le focus est sur le titre `<h1>` de l'étape et que le `<title>` est à jour */
async function expectStep(page: Page, step: number, label: string): Promise<void> {
  const heading = page.getByRole('heading', { level: 1, name: label })
  await expect(heading).toBeFocused()
  await expect(page).toHaveTitle(`Étape ${step} sur 5 : ${label} · ChampaShop`)
}

test('invité → connexion → fusion du panier → commande confirmée, au clavier', async ({ page }) => {
  await page.route('**/carts/user/*', (route) => route.fulfill({ json: ACCOUNT_CARTS }))
  const orderRequest = page.waitForRequest((request) => request.url().endsWith('/carts/add'))
  await page.route('**/carts/add', (route) =>
    route.fulfill({ json: { id: ORDER_ID, userId: 1, totalProducts: 3, totalQuantity: 5 } }),
  )

  // 1. En invité : A × 2 et B × 1
  await addToCart(page, A, 2)
  await addToCart(page, B, 1)

  // 2. /commande renvoie vers la connexion, avec le retour prévu
  await gotoHydrated(page, '/commande')
  await expect(page).toHaveURL(/\/connexion\?redirect=\/commande$/)

  // 3. Connexion : on revient dans le tunnel
  await logIn(page)
  await expect(page).toHaveURL(/\/commande\?etape=1$/)

  // 4. Panier fusionné : A × 3, B × 1, C × 1, et le message annoncé
  await expect(
    page.getByText('2 articles de votre compte ont été ajoutés à votre panier.'),
  ).toBeVisible()
  await expect(quantityOf(page, A.title)).toHaveValue('3')
  await expect(quantityOf(page, B.title)).toHaveValue('1')
  await expect(quantityOf(page, C.title)).toHaveValue('1')
  // Remise beauté (3 articles beauté) et livraison offerte : le total vient du moteur de promotions
  await expect(page.getByText('Remise beauté', { exact: false })).toBeVisible()

  // Étapes 1 → 2 → 3 : « Continuer » activé au clavier, focus sur le titre de chaque étape
  const next = page.getByRole('button', { name: 'Continuer' })
  await next.focus()
  await page.keyboard.press('Enter')
  await expectStep(page, 2, 'Connexion')
  await next.focus()
  await page.keyboard.press('Enter')
  await expectStep(page, 3, 'Coordonnées')

  // 5. Coordonnées remplies au clavier uniquement (Tab, saisie, Entrée)
  const fields: [RegExp, string][] = [
    [/^Nom/, 'Léa Dubois'],
    [/^Adresse/, '12 rue de la Paix'],
    [/^Code postal/, '75002'],
    [/^Ville/, 'Paris'],
    [/^Téléphone/, '06 12 34 56 78'],
  ]
  for (const [label, value] of fields) {
    await page.keyboard.press('Tab')
    await expect(page.getByLabel(label)).toBeFocused()
    await page.keyboard.press('Control+A')
    await page.keyboard.type(value)
  }
  await page.keyboard.press('Enter')
  await expectStep(page, 4, 'Livraison et paiement')

  // Étape 4 : paiement « Virement » choisi avec les flèches, puis Continuer
  await page.keyboard.press('Tab')
  await expect(page.getByRole('radio', { name: 'Carte bancaire' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Virement' })).toBeChecked()
  await next.focus()
  await page.keyboard.press('Enter')
  await expectStep(page, 5, 'Confirmation')

  // 6. Confirmation : numéro de commande, corps de la requête, panier vide
  await page.getByRole('button', { name: 'Confirmer la commande' }).focus()
  await page.keyboard.press('Enter')
  const confirmed = page.getByRole('heading', { name: `Commande n° ${ORDER_ID} confirmée` })
  await expect(confirmed).toBeVisible()
  await expect(confirmed).toBeFocused()
  expect((await orderRequest).postDataJSON()).toEqual({
    userId: 1,
    products: [
      { id: A.id, quantity: 3 },
      { id: B.id, quantity: 1 },
      { id: C.id, quantity: 1 },
    ],
  })
  await expect(page.getByRole('link', { name: 'Panier vide' })).toBeVisible()
  await expect(page.getByText('DummyJSON simule la commande').first()).toBeVisible()
})

test('identifiants invalides : le message d’erreur est annoncé', async ({ page }) => {
  await page.route('**/auth/login', (route) =>
    route.fulfill({ status: 400, json: { message: 'Invalid credentials' } }),
  )
  await gotoHydrated(page, '/connexion')
  await logIn(page, 'mauvais-mot-de-passe')
  const alert = page.getByRole('alert')
  await expect(alert).toBeVisible()
  await expect(alert).not.toBeEmpty()
  await expect(page).toHaveURL(/\/connexion/)
})

test("échec de l'envoi : le focus reste sur « Réessayer », au clavier", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    {
      name: 'champashop_cart',
      value: encodeURIComponent(JSON.stringify([{ id: A.id, qty: 1 }])),
      url: baseURL!,
    },
  ])
  await page.route('**/carts/user/*', (route) =>
    route.fulfill({ json: { ...ACCOUNT_CARTS, carts: [] } }),
  )
  let attempts = 0
  await page.route('**/carts/add', (route) => {
    attempts++
    // Les deux premiers envois échouent (réseau coupé), le troisième aboutit
    return attempts < 3
      ? route.abort()
      : route.fulfill({ json: { id: ORDER_ID, userId: 1, totalProducts: 1, totalQuantity: 1 } })
  })
  await gotoHydrated(page, '/connexion?redirect=/commande')
  await logIn(page)
  // Les coordonnées ne sont qu'en mémoire : l'étape 5 s'atteint en passant par les précédentes
  const next = page.getByRole('button', { name: 'Continuer' })
  await next.click()
  await next.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Coordonnées' })).toBeFocused()
  await page.getByLabel(/^Nom/).fill('Léa Dubois')
  await page.getByLabel(/^Adresse/).fill('12 rue de la Paix')
  await page.getByLabel(/^Code postal/).fill('75002')
  await page.getByLabel(/^Ville/).fill('Paris')
  await page.getByLabel(/^Téléphone/).fill('06 12 34 56 78')
  await next.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Livraison et paiement' })).toBeFocused()
  await next.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Confirmation' })).toBeFocused()

  // Premier envoi, au clavier : il échoue, le bouton (devenu « Réessayer ») garde le focus
  await page.getByRole('button', { name: 'Confirmer la commande' }).focus()
  await page.keyboard.press('Enter')
  const retry = page.getByRole('button', { name: 'Réessayer' })
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(retry).toBeFocused()

  // Deuxième envoi : échec aussi, le focus est toujours sur le bouton
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect.poll(() => attempts).toBe(2)
  await expect(retry).toBeFocused()

  // Troisième envoi : la commande est confirmée et le focus passe au titre
  await page.keyboard.press('Enter')
  const confirmed = page.getByRole('heading', { name: `Commande n° ${ORDER_ID} confirmée` })
  await expect(confirmed).toBeFocused()
})

test('coordonnées vides : récapitulatif des erreurs avec le focus', async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    {
      name: 'champashop_cart',
      value: encodeURIComponent(JSON.stringify([{ id: A.id, qty: 1 }])),
      url: baseURL!,
    },
  ])
  await page.route('**/carts/user/*', (route) =>
    route.fulfill({ json: { ...ACCOUNT_CARTS, carts: [] } }),
  )
  await gotoHydrated(page, '/connexion?redirect=/commande?etape=3')
  await logIn(page)
  await expect(page).toHaveURL(/\/commande\?etape=3$/)
  // L'URL change avant que la page du tunnel soit affichée : on attend son titre avant de remplir
  await expect(page.getByRole('heading', { level: 1, name: 'Coordonnées' })).toBeVisible()

  for (const label of [/^Nom/, /^Adresse/, /^Code postal/, /^Ville/, /^Téléphone/]) {
    await page.getByLabel(label).fill('')
  }
  await page.getByRole('button', { name: 'Continuer' }).click()
  const summary = page.getByRole('group', { name: '5 champs sont à corriger' })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveCount(5)
})
