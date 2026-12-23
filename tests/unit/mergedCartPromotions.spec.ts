import { describe, expect, it } from 'vitest'
import {
  prepareLoginMerge,
  toPromotionLines,
  type CartProduct,
  type CookieCartLine,
} from '../../app/utils/cart'
import { computeCart } from '../../app/utils/promotions'

/**
 * Non-régression du moteur de promotions sur un panier issu d'une fusion (T1) : la chaîne complète
 * de la connexion (fusion → lignes du moteur → calcul), avec les catégories et le stock chargés
 * depuis l'API comme le fait le store du panier (F9b).
 */

const A = 1 // beauty, 9,99 €
const B = 2 // groceries, 50,00 €
const C = 3 // furniture, 45,00 €

function product(id: number, category: string, price: number, stock = 10): CartProduct {
  return { id, title: `Produit ${id}`, price, category, stock, thumbnail: '' }
}

const products: Record<number, CartProduct> = {
  [A]: product(A, 'beauty', 9.99),
  [B]: product(B, 'groceries', 50),
  [C]: product(C, 'furniture', 45),
}

/** Fusionne puis calcule le panier, comme après une connexion */
function mergeAndCompute(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  known: Record<number, CartProduct> = products,
  missingIds: ReadonlySet<number> = new Set(),
) {
  const merge = prepareLoginMerge(guest, account, known, missingIds)
  if (!merge) throw new Error('fusion impossible : stock inconnu')
  return { merge, summary: computeCart(toPromotionLines(merge.lines, known)) }
}

describe('promotions sur un panier fusionné', () => {
  it('les articles beauté venus du compte comptent pour la remise beauté (catégorie présente)', () => {
    const { merge, summary } = mergeAndCompute([{ id: A, qty: 1 }], [{ id: A, qty: 3 }])
    expect(merge.lines).toEqual([{ id: A, qty: 3 }])
    // Même résultat que le scénario 1 : 3 × beauty à 9,99
    expect(summary.grossCents).toBe(2997)
    expect(summary.discounts.map((discount) => discount.id)).toEqual(['BEAUTY_3'])
    expect(summary.totalCents).toBe(3187)
  })

  it('un meuble venu du compte supprime la livraison offerte (catégorie présente)', () => {
    const { summary } = mergeAndCompute([{ id: B, qty: 1 }], [{ id: C, qty: 1 }])
    expect(summary.grossCents).toBe(9500)
    expect(summary.shippingCents).toBe(490)
    expect(summary.totalCents).toBe(9990)
  })

  it('sans le meuble, le même montant a la livraison offerte', () => {
    const { summary } = mergeAndCompute([{ id: B, qty: 1 }], [{ id: B, qty: 2 }])
    expect(summary.grossCents).toBe(10000)
    expect(summary.shippingCents).toBe(0)
  })

  it('la quantité est plafonnée au stock avant le calcul (plus de remise beauté)', () => {
    const lowStock = { ...products, [A]: product(A, 'beauty', 9.99, 2) }
    const { merge, summary } = mergeAndCompute([{ id: A, qty: 1 }], [{ id: A, qty: 5 }], lowStock)
    expect(merge.lines).toEqual([{ id: A, qty: 2 }])
    expect(merge.summary.adjusted).toBe(1)
    expect(summary.grossCents).toBe(1998)
    expect(summary.discounts).toEqual([])
    expect(summary.totalCents).toBe(2488)
  })

  it('un produit du compte disparu de l’API (404) ne compte pas dans le total', () => {
    const withoutC = { [A]: product(A, 'beauty', 9.99), [B]: product(B, 'groceries', 50) }
    const { merge, summary } = mergeAndCompute(
      [{ id: B, qty: 1 }],
      [{ id: C, qty: 1 }],
      withoutC,
      new Set([C]),
    )
    expect(merge.lines).toEqual([{ id: B, qty: 1 }])
    expect(summary.grossCents).toBe(5000)
    expect(summary.totalCents).toBe(5490)
  })
})
