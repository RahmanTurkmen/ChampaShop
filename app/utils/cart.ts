/**
 * Logique pure du panier (F3) : format du cookie et règles de quantité.
 * Fusion du panier visiteur avec celui du compte à la connexion (F9a).
 *
 * Le cookie est limité à ~4 Ko : on n'y stocke que { id, qty } par ligne
 * (≈ 20 octets par produit). Titre, prix, catégorie et stock sont rechargés depuis l'API.
 */
import type { Product } from '~/types/dummyjson'
import type { CartLine } from './promotions'
import { isValidId } from './ids'
import { toCents } from './money'

/** Ce qui est réellement stocké dans le cookie */
export interface CookieCartLine {
  id: number
  qty: number
}

/** Informations produit nécessaires à l'affichage et au calcul du panier */
export type CartProduct = Pick<Product, 'id' | 'title' | 'price' | 'category' | 'stock' | 'thumbnail'>

export const CART_PRODUCT_FIELDS = ['title', 'price', 'category', 'stock', 'thumbnail'] as const

/** Limite de lignes pour rester très en dessous des 4 Ko du cookie */
export const MAX_CART_LINES = 50

function isCookieCartLine(value: unknown): value is CookieCartLine {
  if (typeof value !== 'object' || value === null) return false
  if (!('id' in value) || !('qty' in value)) return false
  return (
    Number.isInteger(value.id) &&
    Number.isInteger(value.qty) &&
    Number(value.id) > 0 &&
    Number(value.qty) > 0
  )
}

/**
 * Le cookie vient du navigateur : son contenu est `unknown` et peut avoir été modifié.
 * On ne garde que les lignes valides.
 */
export function parseCartCookie(value: unknown): CookieCartLine[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(isCookieCartLine)
    .map((line) => ({ id: line.id, qty: line.qty }))
    .slice(0, MAX_CART_LINES)
}

export type QuantityCheck = { ok: true; quantity: number } | { ok: false; quantity: number; message: string }

/** Vérifie qu'une quantité demandée respecte le stock. Renvoie la quantité autorisée. */
export function checkQuantity(requested: number, stock: number, title: string): QuantityCheck {
  if (stock <= 0) {
    return { ok: false, quantity: 0, message: `« ${title} » est en rupture de stock.` }
  }
  if (requested > stock) {
    return {
      ok: false,
      quantity: stock,
      message: `Seulement ${stock} « ${title} » en stock : quantité ramenée à ${stock}.`,
    }
  }
  return { ok: true, quantity: Math.max(1, Math.floor(requested)) }
}

/** Ajoute ou remplace la quantité d'un produit (lignes immuables) */
export function upsertLine(lines: CookieCartLine[], id: number, qty: number): CookieCartLine[] {
  if (qty <= 0) {
    return lines.filter((line) => line.id !== id)
  }
  const exists = lines.some((line) => line.id === id)
  if (!exists) {
    return [...lines, { id, qty }]
  }
  return lines.map((line) => (line.id === id ? { id, qty } : line))
}

export function countItems(lines: CookieCartLine[]): number {
  return lines.reduce((total, line) => total + line.qty, 0)
}

/** Convertit les lignes du cookie en entrée du moteur de promotions */
export function toPromotionLines(
  lines: CookieCartLine[],
  products: Record<number, CartProduct>,
): CartLine[] {
  return lines.flatMap((line) => {
    const product = products[line.id]
    if (!product) return []
    return [
      {
        productId: line.id,
        category: product.category,
        unitPriceCents: toCents(product.price),
        quantity: line.qty,
      },
    ]
  })
}

/** Ligne exploitable pour une fusion : identifiant valide et quantité entière strictement positive */
function isMergeableLine(line: CookieCartLine): boolean {
  return isValidId(line.id) && Number.isInteger(line.qty) && line.qty > 0
}

/**
 * Regroupe les lignes valides par produit, dans l'ordre de première apparition.
 * Un produit en double dans la même liste garde sa plus grande quantité.
 */
function maxQuantityById(lines: CookieCartLine[]): Map<number, number> {
  const quantities = new Map<number, number>()
  for (const line of lines) {
    if (!isMergeableLine(line)) continue
    quantities.set(line.id, Math.max(quantities.get(line.id) ?? 0, line.qty))
  }
  return quantities
}

/** Stock utilisable d'un produit, ou 0 s'il est inconnu, invalide ou épuisé */
function usableStock(stockById: Record<number, number>, id: number): number {
  const stock = stockById[id]
  if (stock === undefined || !Number.isFinite(stock)) return 0
  return Math.max(0, Math.floor(stock))
}

/**
 * Fusionne le panier du visiteur (cookie) et celui de son compte (F9a).
 *
 * - Produit présent des deux côtés : on garde la plus grande des deux quantités, pas la somme.
 *   Les deux paniers expriment la même intention d'achat (souvent le même panier, commencé
 *   connecté puis repris en invité) : additionner doublerait les articles à chaque connexion.
 * - Produit présent d'un seul côté : conservé.
 * - Toute quantité est plafonnée au stock. Le plafond est appliqué ici, dans la fonction pure,
 *   pour que le panier fusionné soit toujours valide, quel que soit l'appelant, et testable.
 * - Ligne ignorée si l'identifiant est invalide, si la quantité n'est pas un entier > 0, ou si
 *   le stock est inconnu (absent de `stockById`) ou nul : mieux vaut écarter une ligne que
 *   laisser passer un panier qu'on ne peut pas vérifier.
 * - Ordre stable : produits du visiteur dans leur ordre, puis ceux du compte. Au plus
 *   `MAX_CART_LINES` lignes (taille du cookie), celles du visiteur passant en premier.
 * - Fonction pure : les tableaux et lignes reçus ne sont jamais modifiés.
 */
export function mergeCarts(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  stockById: Record<number, number>,
): CookieCartLine[] {
  const guestQuantities = maxQuantityById(guest)
  const accountQuantities = maxQuantityById(account)
  // Un Set garde l'ordre d'insertion : d'abord les produits du visiteur, puis les nouveaux du compte
  const ids = new Set([...guestQuantities.keys(), ...accountQuantities.keys()])

  const merged: CookieCartLine[] = []
  for (const id of ids) {
    const wanted = Math.max(guestQuantities.get(id) ?? 0, accountQuantities.get(id) ?? 0)
    const qty = Math.min(wanted, usableStock(stockById, id))
    if (qty > 0) merged.push({ id, qty })
  }
  return merged.slice(0, MAX_CART_LINES)
}

export interface MergeSummary {
  /** Nombre de produits du compte ajoutés au panier du visiteur, ou dont la quantité a augmenté */
  count: number
  /** Message à annoncer (région aria-live), ou null s'il n'y a rien à dire */
  message: string | null
}

/**
 * Résume une fusion pour le message annoncé (F9a) : on compte les produits venant du compte
 * dont la quantité finale dépasse celle que le visiteur avait déjà. Un produit du compte écarté
 * (rupture) ou ramené par le stock à la quantité du visiteur n'est pas compté.
 */
export function describeMerge(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  merged: CookieCartLine[],
): MergeSummary {
  const guestQuantities = maxQuantityById(guest)
  const accountIds = new Set(maxQuantityById(account).keys())
  const count = merged.filter(
    (line) => accountIds.has(line.id) && line.qty > (guestQuantities.get(line.id) ?? 0),
  ).length

  if (count === 0) return { count, message: null }
  const message =
    count === 1
      ? '1 article de votre compte a été ajouté à votre panier.'
      : `${count} articles de votre compte ont été ajoutés à votre panier.`
  return { count, message }
}
