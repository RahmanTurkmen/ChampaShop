/**
 * Logique pure du panier (F3) : format du cookie et règles de quantité.
 * Fusion du panier visiteur avec celui du compte à la connexion (F9a), et sa préparation à
 * partir de la réponse de l'API (F9b).
 *
 * Le cookie est limité à ~4 Ko : on n'y stocke que { id, qty } par ligne
 * (≈ 20 octets par produit). Titre, prix, catégorie et stock sont rechargés depuis l'API.
 */
import type { Product, UserCartsResponse } from '~/types/dummyjson'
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
 *   laisser passer un panier qu'on ne peut pas vérifier. Cela vaut aussi pour les lignes du
 *   visiteur : si le stock de certains produits n'a pas pu être récupéré, l'appelant ne doit
 *   pas fusionner et garde le panier du visiteur tel quel (F9b), sinon le visiteur perdrait
 *   ces articles en se connectant.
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
  /** Nombre d'articles (unités) venus du compte : quantité finale moins celle du visiteur */
  added: number
  /**
   * Nombre de produits dont la quantité finale est inférieure à celle demandée (plus grande des
   * deux) : réduits au stock, retirés (rupture, stock inconnu) ou coupés par `MAX_CART_LINES`
   */
  adjusted: number
  /** Message à annoncer (région aria-live), ou null s'il n'y a rien à dire */
  message: string | null
}

/**
 * Résume une fusion pour le message annoncé (F9a).
 *
 * - `added` compte les articles, pas les produits : visiteur A×1 et compte A×5 donnent A×5,
 *   soit 4 articles ajoutés. Un article du compte écarté ou ramené par le stock à la quantité
 *   du visiteur n'est pas compté.
 * - `adjusted` signale aussi les baisses (y compris sur les lignes du visiteur) : sans lui, un
 *   utilisateur de lecteur d'écran ne saurait pas que son panier a été réduit.
 */
export function describeMerge(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  merged: CookieCartLine[],
): MergeSummary {
  const guestQuantities = maxQuantityById(guest)
  const accountQuantities = maxQuantityById(account)
  const mergedQuantities = new Map(merged.map((line) => [line.id, line.qty]))

  let added = 0
  for (const [id, qty] of mergedQuantities) {
    if (accountQuantities.has(id)) added += Math.max(0, qty - (guestQuantities.get(id) ?? 0))
  }

  let adjusted = 0
  for (const id of new Set([...guestQuantities.keys(), ...accountQuantities.keys()])) {
    const wanted = Math.max(guestQuantities.get(id) ?? 0, accountQuantities.get(id) ?? 0)
    if ((mergedQuantities.get(id) ?? 0) < wanted) adjusted += 1
  }

  const parts: string[] = []
  if (added === 1) parts.push('1 article de votre compte a été ajouté à votre panier.')
  if (added > 1) parts.push(`${added} articles de votre compte ont été ajoutés à votre panier.`)
  if (adjusted === 1) {
    parts.push('1 produit a été réduit ou retiré pour respecter le stock ou la limite du panier.')
  }
  if (adjusted > 1) {
    parts.push(
      `${adjusted} produits ont été réduits ou retirés pour respecter le stock ou la limite du panier.`,
    )
  }
  return { added, adjusted, message: parts.length > 0 ? parts.join(' ') : null }
}

/**
 * Lignes du panier du compte à partir de GET /carts/user/{id} (F9b).
 * Un compte peut avoir plusieurs paniers : tous sont lus, et un produit présent plusieurs fois
 * garde sa plus grande quantité (même règle que `mergeCarts`). La réponse vient d'une API
 * externe : les lignes sans identifiant ou sans quantité entière > 0 sont ignorées.
 */
export function accountCartLines(response: UserCartsResponse): CookieCartLine[] {
  const carts = Array.isArray(response.carts) ? response.carts : []
  const lines = carts.flatMap((cart) =>
    (Array.isArray(cart.products) ? cart.products : []).map((product) => ({
      id: product.id,
      qty: product.quantity,
    })),
  )
  return [...maxQuantityById(lines)].map(([id, qty]) => ({ id, qty }))
}

/**
 * Identifiants dont il faut charger la catégorie et le stock avant la fusion (F9b) : tous les
 * produits des deux paniers, sauf ceux déjà connus. Sans doublon, produits du visiteur d'abord.
 */
export function productIdsToLoad(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  known: Record<number, CartProduct>,
): number[] {
  const ids = new Set([...maxQuantityById(guest).keys(), ...maxQuantityById(account).keys()])
  return [...ids].filter((id) => !known[id])
}

export interface LoginMerge {
  lines: CookieCartLine[]
  summary: MergeSummary
}

/**
 * Prépare la fusion faite à la connexion (F9b), ou renvoie `null` s'il ne faut pas fusionner.
 *
 * - `missingIds` : produits disparus de l'API (404). Ils sont retirés des deux paniers avant
 *   la fusion : ignorés sans casser les autres, et sans fausse annonce de « produit retiré ».
 * - Tout autre produit sans détails (échec réseau) : stock inconnu, donc `null`. L'appelant garde
 *   alors le panier du visiteur tel quel, sinon `mergeCarts` écarterait ces articles.
 */
export function prepareLoginMerge(
  guest: CookieCartLine[],
  account: CookieCartLine[],
  products: Record<number, CartProduct>,
  missingIds: ReadonlySet<number>,
): LoginMerge | null {
  const guestLines = guest.filter((line) => !missingIds.has(line.id))
  const accountLines = account.filter((line) => !missingIds.has(line.id))

  const stockById: Record<number, number> = {}
  for (const id of productIdsToLoad(guestLines, accountLines, {})) {
    const product = products[id]
    if (!product) return null
    stockById[id] = product.stock
  }

  const lines = mergeCarts(guestLines, accountLines, stockById)
  return { lines, summary: describeMerge(guestLines, accountLines, lines) }
}

/** Où placer le focus quand une ligne du panier disparaît (son bouton disparaît avec elle). */
export type FocusAfterRemoval = { kind: 'line'; index: number } | { kind: 'heading' }

/**
 * Compare les identifiants des lignes avant et après un changement.
 * - Aucune ligne retirée : `null` (rien à faire).
 * - Sinon : la ligne qui prend la place de la première ligne retirée, ou la dernière s'il n'y en a
 *   plus après ; s'il ne reste aucune ligne, le titre de la page.
 */
export function focusAfterRemoval(before: number[], after: number[]): FocusAfterRemoval | null {
  const remaining = new Set(after)
  const removedIndex = before.findIndex((id) => !remaining.has(id))
  if (removedIndex === -1) return null
  if (after.length === 0) return { kind: 'heading' }
  return { kind: 'line', index: Math.min(removedIndex, after.length - 1) }
}
