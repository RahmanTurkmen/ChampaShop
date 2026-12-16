/**
 * Logique pure de la commande (F9e) : construction du corps de `POST /carts/add`, contrôle du
 * stock avant l'envoi, moyens de paiement et messages d'erreur. Sans Vue ni Nuxt : testée seule.
 */
import type { ShippingInfo } from '~/types/shipping'
import type { CartProduct, CookieCartLine } from './cart'
import { isValidId } from './ids'
import type { AppliedDiscount } from './promotions'

/** Moyens de paiement fictifs : aucun numéro de carte n'est jamais demandé ni envoyé. */
export const PAYMENT_METHODS = [
  { id: 'card', label: 'Carte bancaire' },
  { id: 'transfer', label: 'Virement' },
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]['id']

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return PAYMENT_METHODS.some((method) => method.id === value)
}

export function paymentLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((item) => item.id === method)!.label
}

/** Choix faits à l'étape 4 (livraison standard seulement, son tarif vient du moteur de promotions) */
export interface CheckoutDelivery {
  method: 'standard'
  payment: PaymentMethod
}

/** Corps de `POST /carts/add` de DummyJSON */
export interface OrderPayload {
  userId: number
  products: { id: number; quantity: number }[]
}

/**
 * Construit le corps de la requête à partir des lignes du panier. Les lignes invalides
 * (identifiant ou quantité qui ne sont pas des entiers > 0) sont écartées, une même ligne ne
 * peut pas apparaître deux fois.
 */
export function buildOrderPayload(userId: number, lines: readonly CookieCartLine[]): OrderPayload {
  const quantities = new Map<number, number>()
  for (const line of lines) {
    if (!isValidId(line.id) || !Number.isInteger(line.qty) || line.qty <= 0) continue
    quantities.set(line.id, Math.max(quantities.get(line.id) ?? 0, line.qty))
  }
  return {
    userId,
    products: [...quantities].map(([id, quantity]) => ({ id, quantity })),
  }
}

export interface StockProblem {
  id: number
  title: string
  requested: number
  /** Stock restant ; 0 si le produit est épuisé ou n'existe plus */
  stock: number
}

/** Produits dont la quantité demandée dépasse le stock actuel (ou qui ont disparu de l'API). */
export function findStockProblems(
  lines: readonly CookieCartLine[],
  products: Readonly<Record<number, CartProduct | undefined>>,
): StockProblem[] {
  return lines.flatMap((line) => {
    const product = products[line.id]
    if (!product)
      return [{ id: line.id, title: `Produit n°${line.id}`, requested: line.qty, stock: 0 }]
    return line.qty > product.stock
      ? [
          {
            id: line.id,
            title: product.title,
            requested: line.qty,
            stock: Math.max(product.stock, 0),
          },
        ]
      : []
  })
}

export function describeStockProblem(problem: StockProblem): string {
  if (problem.stock === 0) return `« ${problem.title} » n'est plus disponible.`
  const unit = problem.stock > 1 ? 'exemplaires' : 'exemplaire'
  return `« ${problem.title} » : il ne reste que ${problem.stock} ${unit} (vous en avez demandé ${problem.requested}).`
}

/** Message affiché quand l'envoi échoue : `status` est le code HTTP, absent si le réseau a échoué. */
export function orderErrorMessage(status: number | null | undefined): string {
  if (status === undefined || status === null || status === 0) {
    return "Impossible de joindre le serveur. Vérifiez votre connexion : votre panier n'a pas été vidé et aucune commande n'a été passée."
  }
  if (status >= 500) {
    return "Le serveur a rencontré un problème. Votre panier n'a pas été vidé et aucune commande n'a été passée : réessayez dans un instant."
  }
  if (status === 401 || status === 403) {
    return 'Votre session a expiré. Reconnectez-vous pour passer commande : votre panier est conservé.'
  }
  return "La commande a été refusée. Votre panier n'a pas été vidé et aucune commande n'a été passée."
}

/** Commande confirmée, gardée en mémoire pour l'écran de confirmation (jamais dans un cookie). */
export interface ConfirmedOrder {
  id: number
  itemCount: number
  grossCents: number
  discounts: AppliedDiscount[]
  shippingCents: number
  totalCents: number
  payment: PaymentMethod
  customer: ShippingInfo
}
