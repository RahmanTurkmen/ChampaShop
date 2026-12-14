import type { ComputedRef, Ref } from 'vue'
import type { ShippingInfo } from '~/types/shipping'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { highestAllowedStep, type CheckoutStepId } from '~/utils/checkout'

/**
 * Données saisies dans le tunnel. Coordonnées : `ShippingInfo` (F9d), déjà validées par Zod.
 * Livraison et paiement : type précisé par F9e.
 */
export type CheckoutCustomer = ShippingInfo
export type CheckoutDelivery = Record<string, string>

export interface CheckoutStore {
  customer: Ref<CheckoutCustomer | null>
  delivery: Ref<CheckoutDelivery | null>
  /** Étape la plus avancée que l'on peut afficher avec les données actuelles */
  maxStep: ComputedRef<CheckoutStepId>
  setCustomer: (value: CheckoutCustomer) => void
  setDelivery: (value: CheckoutDelivery) => void
  reset: () => void
}

/**
 * Store du tunnel de commande (F9c).
 * Les données personnelles (adresse, téléphone) restent en mémoire : jamais dans un cookie,
 * car un cookie est envoyé au serveur à chaque requête.
 */
export const useCheckoutStore = defineStore('checkout', (): CheckoutStore => {
  const cart = useCartStore()
  const auth = useAuthStore()

  const customer = ref<CheckoutCustomer | null>(null)
  const delivery = ref<CheckoutDelivery | null>(null)

  const maxStep = computed<CheckoutStepId>(() =>
    highestAllowedStep({
      hasItems: cart.lines.length > 0,
      isLoggedIn: auth.isLoggedIn,
      hasCustomer: customer.value !== null,
      hasDelivery: delivery.value !== null,
    }),
  )

  function setCustomer(value: CheckoutCustomer): void {
    customer.value = value
  }

  function setDelivery(value: CheckoutDelivery): void {
    delivery.value = value
  }

  function reset(): void {
    customer.value = null
    delivery.value = null
  }

  return { customer, delivery, maxStep, setCustomer, setDelivery, reset }
})
