import { describe, expect, it } from 'vitest'
import type { CartProduct, CookieCartLine } from '../../app/utils/cart'
import { computeCart } from '../../app/utils/promotions'
import { toPromotionLines } from '../../app/utils/cart'
import {
  PAYMENT_METHODS,
  buildOrderPayload,
  describeStockProblem,
  findStockProblems,
  isPaymentMethod,
  orderErrorMessage,
  paymentLabel,
} from '../../app/utils/order'

function product(id: number, stock: number, category = 'beauty', price = 10): CartProduct {
  return { id, title: `Produit ${id}`, price, category, stock, thumbnail: '' }
}

describe('buildOrderPayload', () => {
  it('construit le corps de POST /carts/add : userId et { id, quantity }', () => {
    const lines: CookieCartLine[] = [
      { id: 1, qty: 2 },
      { id: 7, qty: 1 },
    ]
    expect(buildOrderPayload(42, lines)).toEqual({
      userId: 42,
      products: [
        { id: 1, quantity: 2 },
        { id: 7, quantity: 1 },
      ],
    })
  })

  it('écarte les lignes invalides (identifiant, quantité nulle, négative ou décimale)', () => {
    const lines: CookieCartLine[] = [
      { id: 0, qty: 1 },
      { id: 2, qty: 0 },
      { id: 3, qty: -1 },
      { id: 4, qty: 1.5 },
      { id: 5, qty: 3 },
    ]
    expect(buildOrderPayload(1, lines).products).toEqual([{ id: 5, quantity: 3 }])
  })

  it('une même ligne n’apparaît qu’une fois (plus grande quantité)', () => {
    const lines: CookieCartLine[] = [
      { id: 1, qty: 2 },
      { id: 1, qty: 4 },
    ]
    expect(buildOrderPayload(1, lines).products).toEqual([{ id: 1, quantity: 4 }])
  })

  it('un panier vide donne une liste de produits vide', () => {
    expect(buildOrderPayload(1, [])).toEqual({ userId: 1, products: [] })
  })

  it('ne contient aucune donnée de paiement ni de coordonnées', () => {
    const payload = buildOrderPayload(1, [{ id: 1, qty: 1 }])
    expect(Object.keys(payload).sort()).toEqual(['products', 'userId'])
    expect(Object.keys(payload.products[0]!).sort()).toEqual(['id', 'quantity'])
  })

  it('le total confirmé est celui du moteur de promotions (livraison comprise)', () => {
    // 3 × beauty à 9,99 €, comme le scénario 1 : 2 997 − 300 + 490 de livraison = 3 187
    const lines: CookieCartLine[] = [{ id: 1, qty: 3 }]
    const summary = computeCart(toPromotionLines(lines, { 1: product(1, 10, 'beauty', 9.99) }))
    expect(summary.totalCents).toBe(3187)
    expect(buildOrderPayload(1, lines).products).toEqual([{ id: 1, quantity: 3 }])
  })
})

describe('findStockProblems', () => {
  const products = { 1: product(1, 5), 2: product(2, 1), 3: product(3, 0) }

  it('ne signale rien quand le stock couvre les quantités', () => {
    expect(
      findStockProblems(
        [
          { id: 1, qty: 5 },
          { id: 2, qty: 1 },
        ],
        products,
      ),
    ).toEqual([])
  })

  it('signale une quantité supérieure au stock restant', () => {
    expect(findStockProblems([{ id: 1, qty: 6 }], products)).toEqual([
      { id: 1, title: 'Produit 1', requested: 6, stock: 5 },
    ])
  })

  it('signale un produit épuisé entre-temps (stock à 0)', () => {
    expect(findStockProblems([{ id: 3, qty: 1 }], products)).toEqual([
      { id: 3, title: 'Produit 3', requested: 1, stock: 0 },
    ])
  })

  it('signale un produit disparu de l’API', () => {
    expect(findStockProblems([{ id: 99, qty: 2 }], products)).toEqual([
      { id: 99, title: 'Produit n°99', requested: 2, stock: 0 },
    ])
  })

  it('traite un stock négatif comme 0', () => {
    const [problem] = findStockProblems([{ id: 4, qty: 1 }], { 4: product(4, -3) })
    expect(problem?.stock).toBe(0)
  })
})

describe('describeStockProblem', () => {
  it('produit épuisé', () => {
    expect(describeStockProblem({ id: 3, title: 'Gel', requested: 1, stock: 0 })).toBe(
      "« Gel » n'est plus disponible.",
    )
  })

  it('accorde « exemplaire » au singulier et au pluriel', () => {
    expect(describeStockProblem({ id: 1, title: 'Gel', requested: 3, stock: 1 })).toContain(
      'il ne reste que 1 exemplaire (vous en avez demandé 3)',
    )
    expect(describeStockProblem({ id: 1, title: 'Gel', requested: 6, stock: 5 })).toContain(
      'il ne reste que 5 exemplaires',
    )
  })
})

describe('orderErrorMessage', () => {
  it('précise toujours que le panier n’a pas été vidé et qu’aucune commande n’a été passée', () => {
    for (const status of [undefined, null, 0, 400, 404, 500, 503]) {
      const message = orderErrorMessage(status)
      expect(message).toContain('pas été vidé')
      expect(message).toContain('aucune commande')
    }
  })

  it('distingue réseau, serveur et session expirée', () => {
    expect(orderErrorMessage(null)).toContain('joindre le serveur')
    expect(orderErrorMessage(500)).toContain('problème')
    expect(orderErrorMessage(401)).toContain('session a expiré')
    expect(orderErrorMessage(403)).toContain('Reconnectez-vous')
    expect(orderErrorMessage(422)).toContain('refusée')
  })
})

describe('moyens de paiement', () => {
  it('propose carte et virement, sans saisie de numéro', () => {
    expect(PAYMENT_METHODS.map((method) => method.id)).toEqual(['card', 'transfer'])
    expect(paymentLabel('card')).toBe('Carte bancaire')
    expect(paymentLabel('transfer')).toBe('Virement')
  })

  it('isPaymentMethod refuse tout le reste', () => {
    expect(isPaymentMethod('card')).toBe(true)
    for (const value of ['paypal', '', null, undefined, 1])
      expect(isPaymentMethod(value)).toBe(false)
  })
})
