import type { ComputedRef, Ref } from 'vue'
import type { ShippingInfo } from '~/types/shipping'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { highestAllowedStep, type CheckoutStepId } from '~/utils/checkout'
import { getHttpStatus } from '~/utils/http'
import {
  buildOrderPayload,
  describeStockProblem,
  findStockProblems,
  orderErrorMessage,
  type CheckoutDelivery,
  type ConfirmedOrder,
} from '~/utils/order'
import type { CartProduct } from '~/utils/cart'

/** Coordonnées saisies à l'étape 3 (F9d), déjà validées par Zod. */
export type CheckoutCustomer = ShippingInfo

export interface CheckoutStore {
  customer: Ref<CheckoutCustomer | null>
  delivery: Ref<CheckoutDelivery | null>
  /** Commande confirmée (numéro renvoyé par l'API) ; `null` tant qu'elle n'est pas passée */
  order: Ref<ConfirmedOrder | null>
  /** Envoi en cours : le bouton de validation est désactivé (pas de double commande) */
  submitting: Ref<boolean>
  /** Messages de la dernière tentative échouée (vide si tout va bien) */
  errors: Ref<string[]>
  /** Étape la plus avancée que l'on peut afficher avec les données actuelles */
  maxStep: ComputedRef<CheckoutStepId>
  setCustomer: (value: CheckoutCustomer) => void
  setDelivery: (value: CheckoutDelivery) => void
  submitOrder: () => Promise<boolean>
  reset: () => void
}

/**
 * Store du tunnel de commande (F9c, F9d, F9e).
 * Les données personnelles (adresse, téléphone) restent en mémoire : jamais dans un cookie,
 * car un cookie est envoyé au serveur à chaque requête.
 */
export const useCheckoutStore = defineStore('checkout', (): CheckoutStore => {
  const cart = useCartStore()
  const auth = useAuthStore()
  const api = useProductsApi()

  const customer = ref<CheckoutCustomer | null>(null)
  const delivery = ref<CheckoutDelivery | null>(null)
  const order = ref<ConfirmedOrder | null>(null)
  const submitting = ref<boolean>(false)
  const errors = ref<string[]>([])

  const maxStep = computed<CheckoutStepId>(() =>
    highestAllowedStep({
      hasItems: cart.lines.length > 0,
      isLoggedIn: auth.isLoggedIn,
      hasCustomer: customer.value !== null,
      hasDelivery: delivery.value !== null,
      hasOrder: order.value !== null,
    }),
  )

  function setCustomer(value: CheckoutCustomer): void {
    customer.value = value
  }

  function setDelivery(value: CheckoutDelivery): void {
    delivery.value = value
  }

  /** Stock actuel de chaque produit du panier : on ne se fie pas aux données chargées plus tôt. */
  async function freshProducts(): Promise<Record<number, CartProduct | undefined>> {
    const lines = cart.lines
    const results = await Promise.allSettled(lines.map((line) => api.getCartProduct(line.id)))
    const fresh: Record<number, CartProduct | undefined> = {}
    for (const [index, result] of results.entries()) {
      const line = lines[index]
      if (!line) continue
      // Un produit supprimé de l'API (404) est traité comme épuisé ; tout autre échec interrompt
      if (result.status === 'fulfilled') fresh[line.id] = result.value
      else if (getHttpStatus(result.reason) === 404) {
        const known = cart.products[line.id]
        if (known) fresh[line.id] = { ...known, stock: 0 }
      } else throw result.reason
    }
    return fresh
  }

  /**
   * Envoie la commande. Renvoie `true` si elle est confirmée. Le panier n'est vidé qu'après la
   * réponse de l'API : en cas d'échec il reste intact et on peut réessayer.
   */
  async function submitOrder(): Promise<boolean> {
    if (submitting.value || order.value) return false
    const buyer = auth.user
    const info = customer.value
    const choice = delivery.value
    if (!buyer || !info || !choice || cart.lines.length === 0) {
      errors.value = [
        'Les informations de la commande sont incomplètes : reprenez les étapes précédentes.',
      ]
      return false
    }

    submitting.value = true
    errors.value = []
    try {
      const fresh = await freshProducts()
      const problems = findStockProblems(cart.lines, fresh)
      if (problems.length > 0) {
        // La page panier doit afficher le stock à jour, sinon elle autoriserait encore la quantité refusée
        cart.updateProducts(Object.values(fresh).filter((p): p is CartProduct => p !== undefined))
        errors.value = [
          ...problems.map(describeStockProblem),
          "Aucune commande n'a été passée : modifiez les quantités dans votre panier.",
        ]
        return false
      }

      // Total calculé avant l'envoi, avec le moteur de promotions (jamais recopié en dur)
      const summary = cart.summary
      const itemCount = cart.itemCount
      const created = await api.createOrder(buildOrderPayload(buyer.id, cart.lines))

      order.value = {
        id: created.id,
        itemCount,
        grossCents: summary.grossCents,
        discounts: summary.discounts,
        shippingCents: summary.shippingCents,
        totalCents: summary.totalCents,
        payment: choice.payment,
        customer: info,
      }
      cart.clear()
      return true
    } catch (error) {
      errors.value = [orderErrorMessage(getHttpStatus(error))]
      return false
    } finally {
      submitting.value = false
    }
  }

  function reset(): void {
    customer.value = null
    delivery.value = null
    order.value = null
    errors.value = []
  }

  return {
    customer,
    delivery,
    order,
    submitting,
    errors,
    maxStep,
    setCustomer,
    setDelivery,
    submitOrder,
    reset,
  }
})
