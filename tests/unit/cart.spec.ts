import { describe, expect, it } from 'vitest'
import type { ApiCart, UserCartsResponse } from '../../app/types/dummyjson'
import {
  MAX_CART_LINES,
  accountCartLines,
  checkQuantity,
  countItems,
  describeMerge,
  focusAfterRemoval,
  mergeCarts,
  parseCartCookie,
  prepareLoginMerge,
  productIdsToLoad,
  toPromotionLines,
  upsertLine,
  type CartProduct,
  type CookieCartLine,
} from '../../app/utils/cart'

describe('parseCartCookie', () => {
  it('rejette tout ce qui n’est pas un tableau', () => {
    expect(parseCartCookie(null)).toEqual([])
    expect(parseCartCookie('abc')).toEqual([])
    expect(parseCartCookie({ id: 1 })).toEqual([])
  })

  it('ne garde que les lignes valides', () => {
    expect(
      parseCartCookie([{ id: 1, qty: 2 }, { id: 'x', qty: 1 }, { id: 2, qty: 0 }, null, { id: 3 }, { id: 4, qty: 1.5 }]),
    ).toEqual([{ id: 1, qty: 2 }])
  })

  it('limite le nombre de lignes (taille du cookie)', () => {
    const many = Array.from({ length: MAX_CART_LINES + 10 }, (_, index) => ({ id: index + 1, qty: 1 }))
    expect(parseCartCookie(many)).toHaveLength(MAX_CART_LINES)
  })
})

describe('checkQuantity', () => {
  it('accepte une quantité dans le stock', () => {
    expect(checkQuantity(2, 5, 'Crème')).toEqual({ ok: true, quantity: 2 })
  })

  it('ramène au stock avec un message', () => {
    const result = checkQuantity(8, 5, 'Crème')
    expect(result.ok).toBe(false)
    expect(result.quantity).toBe(5)
  })

  it('refuse un produit en rupture', () => {
    expect(checkQuantity(1, 0, 'Crème')).toMatchObject({ ok: false, quantity: 0 })
  })
})

describe('upsertLine et countItems', () => {
  it('ajoute, modifie et supprime', () => {
    let lines = upsertLine([], 1, 2)
    lines = upsertLine(lines, 2, 1)
    lines = upsertLine(lines, 1, 3)
    expect(lines).toEqual([{ id: 1, qty: 3 }, { id: 2, qty: 1 }])
    expect(countItems(lines)).toBe(4)
    expect(upsertLine(lines, 1, 0)).toEqual([{ id: 2, qty: 1 }])
  })
})

describe('toPromotionLines', () => {
  it('convertit en centimes et ignore les produits non chargés', () => {
    const products = { 1: { id: 1, title: 'Crème', price: 9.99, category: 'beauty', stock: 3, thumbnail: '' } }
    expect(toPromotionLines([{ id: 1, qty: 2 }, { id: 2, qty: 1 }], products)).toEqual([
      { productId: 1, category: 'beauty', unitPriceCents: 999, quantity: 2 },
    ])
  })
})

// Produits du sujet : A = 1, B = 2, C = 3
const A = 1
const B = 2
const C = 3
const bigStock = { [A]: 10, [B]: 10, [C]: 10 }

describe('mergeCarts', () => {
  it('cas du sujet : visiteur A×2, B×1 ; compte A×3, C×1 → A×3, B×1, C×1', () => {
    const guest = [
      { id: A, qty: 2 },
      { id: B, qty: 1 },
    ]
    const account = [
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ]
    expect(mergeCarts(guest, account, bigStock)).toEqual([
      { id: A, qty: 3 },
      { id: B, qty: 1 },
      { id: C, qty: 1 },
    ])
  })

  it('garde la plus grande quantité, pas la somme, quel que soit le côté', () => {
    expect(mergeCarts([{ id: A, qty: 4 }], [{ id: A, qty: 1 }], bigStock)).toEqual([
      { id: A, qty: 4 },
    ])
    expect(mergeCarts([{ id: A, qty: 1 }], [{ id: A, qty: 4 }], bigStock)).toEqual([
      { id: A, qty: 4 },
    ])
  })

  it('plafonne au stock (visiteur A×5, compte A×2, stock 4 → A×4)', () => {
    expect(mergeCarts([{ id: A, qty: 5 }], [{ id: A, qty: 2 }], { [A]: 4 })).toEqual([
      { id: A, qty: 4 },
    ])
  })

  it('plafonne aussi un produit présent d’un seul côté', () => {
    expect(mergeCarts([{ id: A, qty: 7 }], [{ id: C, qty: 9 }], { [A]: 3, [C]: 2 })).toEqual([
      { id: A, qty: 3 },
      { id: C, qty: 2 },
    ])
  })

  it('panier vide d’un côté ou des deux', () => {
    const lines = [
      { id: A, qty: 2 },
      { id: B, qty: 1 },
    ]
    expect(mergeCarts(lines, [], bigStock)).toEqual(lines)
    expect(mergeCarts([], lines, bigStock)).toEqual(lines)
    expect(mergeCarts([], [], bigStock)).toEqual([])
  })

  it('ordre stable : produits du visiteur dans leur ordre, puis ceux du compte', () => {
    const guest = [
      { id: C, qty: 1 },
      { id: A, qty: 1 },
    ]
    const account = [
      { id: B, qty: 1 },
      { id: A, qty: 2 },
      { id: 4, qty: 1 },
    ]
    expect(mergeCarts(guest, account, { ...bigStock, 4: 10 }).map((line) => line.id)).toEqual([
      C,
      A,
      B,
      4,
    ])
  })

  it('doublons dans une même liste : une seule ligne, avec la plus grande quantité', () => {
    const guest = [
      { id: A, qty: 1 },
      { id: B, qty: 1 },
      { id: A, qty: 3 },
    ]
    const account = [
      { id: C, qty: 2 },
      { id: C, qty: 1 },
    ]
    expect(mergeCarts(guest, account, bigStock)).toEqual([
      { id: A, qty: 3 },
      { id: B, qty: 1 },
      { id: C, qty: 2 },
    ])
  })

  it('ignore les quantités nulles, négatives ou non entières, et les identifiants invalides', () => {
    const guest = [
      { id: A, qty: 0 },
      { id: B, qty: -2 },
      { id: C, qty: 1.5 },
      { id: 0, qty: 1 },
      { id: 2.5, qty: 1 },
    ]
    expect(mergeCarts(guest, [], { ...bigStock, 0: 10, 2.5: 10 })).toEqual([])
  })

  it('une ligne invalide d’un côté ne masque pas la ligne valide de l’autre', () => {
    expect(mergeCarts([{ id: A, qty: 0 }], [{ id: A, qty: 2 }], bigStock)).toEqual([
      { id: A, qty: 2 },
    ])
  })

  it('ignore un produit en rupture ou dont le stock est inconnu', () => {
    const guest = [
      { id: A, qty: 1 },
      { id: B, qty: 1 },
    ]
    const account = [
      { id: C, qty: 1 },
      { id: 4, qty: 1 },
    ]
    // A : stock 0 ; B : stock négatif ; C : absent de stockById ; 4 : stock non numérique
    expect(mergeCarts(guest, account, { [A]: 0, [B]: -1, 4: Number.NaN })).toEqual([])
  })

  it('arrondit un stock non entier à l’entier inférieur', () => {
    expect(mergeCarts([{ id: A, qty: 5 }], [], { [A]: 3.7 })).toEqual([{ id: A, qty: 3 }])
  })

  it(`ne dépasse pas ${MAX_CART_LINES} lignes (cookie), en gardant d’abord celles du visiteur`, () => {
    const guest = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, qty: 1 }))
    const account = Array.from({ length: 30 }, (_, index) => ({ id: index + 101, qty: 1 }))
    const stock = Object.fromEntries([...guest, ...account].map((line) => [line.id, 5]))
    const merged = mergeCarts(guest, account, stock)
    expect(merged).toHaveLength(MAX_CART_LINES)
    expect(merged.slice(0, 30)).toEqual(guest)
    expect(merged.at(-1)).toEqual({ id: 120, qty: 1 })
  })

  it('ne modifie jamais les tableaux ni les lignes reçus', () => {
    const guest = [
      { id: A, qty: 2 },
      { id: B, qty: 1 },
    ]
    const account = [
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ]
    const stock = { [A]: 2, [B]: 10, [C]: 10 }
    const snapshot = structuredClone({ guest, account, stock })
    const merged = mergeCarts(guest, account, stock)
    expect({ guest, account, stock }).toEqual(snapshot)
    // Le résultat est un nouveau tableau dont les lignes ne sont pas partagées avec l’entrée
    merged[0]!.qty = 99
    expect(guest[0]!.qty).toBe(2)
    expect(account[0]!.qty).toBe(3)
  })
})

describe('describeMerge', () => {
  const summaryOf = (
    guest: CookieCartLine[],
    account: CookieCartLine[],
    stock: Record<number, number> = bigStock,
  ) => describeMerge(guest, account, mergeCarts(guest, account, stock))

  it('cas du sujet : A passe de 2 à 3 et C est ajouté → 2 articles', () => {
    const guest = [
      { id: A, qty: 2 },
      { id: B, qty: 1 },
    ]
    const account = [
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ]
    expect(summaryOf(guest, account)).toEqual({
      added: 2,
      adjusted: 0,
      message: '2 articles de votre compte ont été ajoutés à votre panier.',
    })
  })

  it('compte les articles et non les produits (visiteur A×1, compte A×5 → 4 articles)', () => {
    expect(summaryOf([{ id: A, qty: 1 }], [{ id: A, qty: 5 }])).toEqual({
      added: 4,
      adjusted: 0,
      message: '4 articles de votre compte ont été ajoutés à votre panier.',
    })
  })

  it('singulier', () => {
    expect(summaryOf([{ id: A, qty: 1 }], [{ id: C, qty: 1 }])).toEqual({
      added: 1,
      adjusted: 0,
      message: '1 article de votre compte a été ajouté à votre panier.',
    })
  })

  it('rien à annoncer : compte vide, ou quantités du compte déjà couvertes', () => {
    const none = { added: 0, adjusted: 0, message: null }
    expect(summaryOf([{ id: A, qty: 3 }], [])).toEqual(none)
    expect(summaryOf([{ id: A, qty: 3 }], [{ id: A, qty: 2 }])).toEqual(none)
  })

  it('annonce une baisse sur une ligne du visiteur (visiteur A×5, stock 4)', () => {
    expect(summaryOf([{ id: A, qty: 5 }], [], { [A]: 4 })).toEqual({
      added: 0,
      adjusted: 1,
      message: '1 produit a été réduit ou retiré pour respecter le stock ou la limite du panier.',
    })
  })

  it('n’ajoute rien pour un article du compte écarté ou ramené à la quantité du visiteur', () => {
    const guest = [{ id: A, qty: 3 }]
    const account = [
      { id: A, qty: 5 },
      { id: C, qty: 1 },
    ]
    // A plafonné à 3 (= quantité du visiteur), C en rupture : rien d’ajouté, deux produits ajustés
    expect(summaryOf(guest, account, { [A]: 3, [C]: 0 })).toEqual({
      added: 0,
      adjusted: 2,
      message:
        '2 produits ont été réduits ou retirés pour respecter le stock ou la limite du panier.',
    })
  })

  it('combine ajout et baisse dans un seul message', () => {
    const account = [
      { id: A, qty: 2 },
      { id: C, qty: 1 },
    ]
    expect(summaryOf([{ id: A, qty: 1 }], account, { [A]: 10, [C]: 0 })).toEqual({
      added: 1,
      adjusted: 1,
      message:
        '1 article de votre compte a été ajouté à votre panier. ' +
        '1 produit a été réduit ou retiré pour respecter le stock ou la limite du panier.',
    })
  })

  it(`annonce les lignes coupées au-delà de ${MAX_CART_LINES} produits`, () => {
    const guest = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, qty: 1 }))
    const account = Array.from({ length: 30 }, (_, index) => ({ id: index + 101, qty: 1 }))
    const stock = Object.fromEntries([...guest, ...account].map((line) => [line.id, 5]))
    expect(summaryOf(guest, account, stock)).toMatchObject({ added: 20, adjusted: 10 })
  })
})

/** Panier DummyJSON minimal : seuls `id` et `quantity` comptent pour la fusion */
function apiCart(id: number, ...lines: [productId: number, quantity: number][]): ApiCart {
  return {
    id,
    userId: 1,
    total: 0,
    discountedTotal: 0,
    totalProducts: lines.length,
    totalQuantity: lines.reduce((total, [, quantity]) => total + quantity, 0),
    products: lines.map(([productId, quantity]) => ({
      id: productId,
      title: `Produit ${productId}`,
      price: 10,
      quantity,
      total: 10 * quantity,
      discountPercentage: 0,
      discountedTotal: 10 * quantity,
      thumbnail: '',
    })),
  }
}

function userCarts(...carts: ApiCart[]): UserCartsResponse {
  return { carts, total: carts.length, skip: 0, limit: carts.length }
}

function cartProduct(id: number, category: string, stock: number, price = 10): CartProduct {
  return { id, title: `Produit ${id}`, price, category, stock, thumbnail: '' }
}

describe('accountCartLines', () => {
  it('convertit le panier du compte en lignes du cookie (id, qty)', () => {
    expect(accountCartLines(userCarts(apiCart(1, [A, 3], [C, 1])))).toEqual([
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ])
  })

  it('compte sans panier (carts: []) : aucune ligne', () => {
    expect(accountCartLines(userCarts())).toEqual([])
  })

  it('lit tous les paniers du compte ; un produit en double garde sa plus grande quantité', () => {
    const response = userCarts(apiCart(1, [A, 2], [B, 1]), apiCart(2, [A, 5], [C, 1]))
    expect(accountCartLines(response)).toEqual([
      { id: A, qty: 5 },
      { id: B, qty: 1 },
      { id: C, qty: 1 },
    ])
  })

  it('ignore les lignes invalides et une réponse mal formée, sans planter', () => {
    const response = userCarts(apiCart(1, [A, 0], [B, -2], [C, 1.5], [0, 1], [4, 2]))
    expect(accountCartLines(response)).toEqual([{ id: 4, qty: 2 }])
    expect(accountCartLines({} as UserCartsResponse)).toEqual([])
    const withoutProducts = { carts: [{ id: 1 }] } as unknown as UserCartsResponse
    expect(accountCartLines(withoutProducts)).toEqual([])
  })
})

describe('productIdsToLoad', () => {
  it('renvoie les produits des deux paniers, sans doublon, visiteur d’abord', () => {
    const guest = [
      { id: B, qty: 1 },
      { id: A, qty: 2 },
    ]
    const account = [
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ]
    expect(productIdsToLoad(guest, account, {})).toEqual([B, A, C])
  })

  it('ne recharge pas les produits déjà connus', () => {
    const guest = [{ id: A, qty: 2 }]
    const account = [
      { id: A, qty: 3 },
      { id: C, qty: 1 },
    ]
    expect(productIdsToLoad(guest, account, { [A]: cartProduct(A, 'beauty', 10) })).toEqual([C])
  })

  it('ignore les lignes invalides et renvoie [] si tout est connu', () => {
    expect(productIdsToLoad([{ id: 0, qty: 1 }], [{ id: A, qty: 0 }], {})).toEqual([])
    const known = { [A]: cartProduct(A, 'beauty', 1) }
    expect(productIdsToLoad([{ id: A, qty: 1 }], [], known)).toEqual([])
  })
})

describe('prepareLoginMerge', () => {
  const guest = [
    { id: A, qty: 2 },
    { id: B, qty: 1 },
  ]
  const account = [
    { id: A, qty: 3 },
    { id: C, qty: 1 },
  ]
  const products = {
    [A]: cartProduct(A, 'beauty', 10, 20),
    [B]: cartProduct(B, 'groceries', 10, 5),
    [C]: cartProduct(C, 'furniture', 10, 100),
  }

  /** Produits connus, sauf `id` (non chargé : 404 ou échec réseau) */
  function productsWithout(id: number): Record<number, CartProduct> {
    return Object.fromEntries(Object.entries(products).filter(([key]) => Number(key) !== id))
  }

  it('scénario du sujet : A×3, B×1, C×1, et C a sa catégorie pour les promotions', () => {
    const merge = prepareLoginMerge(guest, account, products, new Set())
    expect(merge?.lines).toEqual([
      { id: A, qty: 3 },
      { id: B, qty: 1 },
      { id: C, qty: 1 },
    ])
    expect(merge?.summary.message).toBe(
      '2 articles de votre compte ont été ajoutés à votre panier.',
    )
    expect(toPromotionLines(merge?.lines ?? [], products)).toEqual([
      { productId: A, category: 'beauty', unitPriceCents: 2000, quantity: 3 },
      { productId: B, category: 'groceries', unitPriceCents: 500, quantity: 1 },
      { productId: C, category: 'furniture', unitPriceCents: 10000, quantity: 1 },
    ])
  })

  it('plafonne au stock chargé', () => {
    const lowStock = { ...products, [A]: cartProduct(A, 'beauty', 2, 20) }
    const merge = prepareLoginMerge(guest, account, lowStock, new Set())
    expect(merge?.lines).toContainEqual({ id: A, qty: 2 })
    expect(merge?.summary.adjusted).toBe(1)
  })

  it('produit du compte disparu de l’API (404) : ignoré sans casser les autres ni annoncer de retrait', () => {
    const merge = prepareLoginMerge(guest, account, productsWithout(C), new Set([C]))
    expect(merge?.lines).toEqual([
      { id: A, qty: 3 },
      { id: B, qty: 1 },
    ])
    expect(merge?.summary).toEqual({
      added: 1,
      adjusted: 0,
      message: '1 article de votre compte a été ajouté à votre panier.',
    })
  })

  it('stock inconnu après un échec réseau : null, le panier du visiteur est gardé', () => {
    expect(prepareLoginMerge(guest, account, productsWithout(B), new Set())).toBeNull()
    expect(prepareLoginMerge(guest, account, productsWithout(C), new Set())).toBeNull()
  })

  it('compte qui n’apporte rien de nouveau : panier inchangé et aucun message', () => {
    const merge = prepareLoginMerge(guest, [{ id: A, qty: 1 }], products, new Set())
    expect(merge?.lines).toEqual(guest)
    expect(merge?.summary.message).toBeNull()
  })

  it('ne modifie pas les paniers reçus', () => {
    const guestCopy = guest.map((line) => Object.freeze({ ...line }))
    const accountCopy = account.map((line) => Object.freeze({ ...line }))
    prepareLoginMerge(Object.freeze(guestCopy), Object.freeze(accountCopy), products, new Set([C]))
    expect(guestCopy).toEqual(guest)
    expect(accountCopy).toEqual(account)
  })
})

describe('focusAfterRemoval', () => {
  it('ne fait rien si aucune ligne n\'a disparu (ajout, changement de quantité)', () => {
    expect(focusAfterRemoval([1, 2], [1, 2])).toBeNull()
    expect(focusAfterRemoval([1], [1, 2])).toBeNull()
  })

  it('vise la ligne qui prend la place de la ligne retirée', () => {
    expect(focusAfterRemoval([1, 2, 3], [1, 3])).toEqual({ kind: 'line', index: 1 })
    expect(focusAfterRemoval([1, 2, 3], [2, 3])).toEqual({ kind: 'line', index: 0 })
  })

  it('vise la nouvelle dernière ligne quand la dernière est retirée', () => {
    expect(focusAfterRemoval([1, 2, 3], [1, 2])).toEqual({ kind: 'line', index: 1 })
  })

  it('vise le titre quand le panier devient vide (dernière ligne ou « Vider le panier »)', () => {
    expect(focusAfterRemoval([1], [])).toEqual({ kind: 'heading' })
    expect(focusAfterRemoval([1, 2, 3], [])).toEqual({ kind: 'heading' })
  })

  it('se règle sur la première ligne retirée si plusieurs disparaissent', () => {
    expect(focusAfterRemoval([1, 2, 3, 4], [1, 4])).toEqual({ kind: 'line', index: 1 })
  })
})
