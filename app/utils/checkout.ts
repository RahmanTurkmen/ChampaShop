/**
 * Logique pure du tunnel de commande /commande (F9c).
 * Aucune dépendance à Vue ni à Nuxt : testable avec Vitest seul.
 */

export const CHECKOUT_STEPS = [
  { id: 1, slug: 'panier', label: 'Panier' },
  { id: 2, slug: 'connexion', label: 'Connexion' },
  { id: 3, slug: 'coordonnees', label: 'Coordonnées' },
  { id: 4, slug: 'livraison-paiement', label: 'Livraison et paiement' },
  { id: 5, slug: 'confirmation', label: 'Confirmation' },
] as const

export type CheckoutStepId = (typeof CHECKOUT_STEPS)[number]['id']

export const FIRST_STEP: CheckoutStepId = 1
export const LAST_STEP: CheckoutStepId = 5

/** Ce que l'on sait au moment de décider quelle étape on a le droit d'afficher. */
export interface CheckoutProgress {
  hasItems: boolean
  isLoggedIn: boolean
  hasCustomer: boolean
  hasDelivery: boolean
  /** Commande confirmée : le panier est vide, seule la confirmation reste affichable */
  hasOrder: boolean
}

/** Convertit `?etape=` en numéro d'étape valide ; `null` si la valeur est absente ou invalide. */
export function parseStep(value: unknown): CheckoutStepId | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || !/^\d$/.test(raw.trim())) return null
  const n = Number(raw.trim())
  return n >= FIRST_STEP && n <= LAST_STEP ? (n as CheckoutStepId) : null
}

/** Étape la plus avancée que l'on peut afficher avec les données disponibles. */
export function highestAllowedStep(progress: CheckoutProgress): CheckoutStepId {
  if (progress.hasOrder) return 5
  if (!progress.hasItems) return 1
  if (!progress.isLoggedIn) return 2
  if (!progress.hasCustomer) return 3
  if (!progress.hasDelivery) return 4
  return 5
}

/** Étape à afficher : celle demandée si elle est autorisée, sinon la plus avancée possible. */
export function resolveStep(requested: unknown, progress: CheckoutProgress): CheckoutStepId {
  // Une fois la commande confirmée, le retour navigateur ne mène plus qu'à la confirmation
  if (progress.hasOrder) return LAST_STEP
  const wanted = parseStep(requested) ?? FIRST_STEP
  return Math.min(wanted, highestAllowedStep(progress)) as CheckoutStepId
}

export function nextStep(step: CheckoutStepId): CheckoutStepId {
  return Math.min(step + 1, LAST_STEP) as CheckoutStepId
}

export function previousStep(step: CheckoutStepId): CheckoutStepId {
  return Math.max(step - 1, FIRST_STEP) as CheckoutStepId
}

export function stepLabel(step: CheckoutStepId): string {
  return CHECKOUT_STEPS[step - 1]!.label
}

/** Titre de page annoncé aux lecteurs d'écran à chaque étape. */
export function stepTitle(step: CheckoutStepId, siteName = 'ChampaShop'): string {
  return `Étape ${step} sur ${CHECKOUT_STEPS.length} : ${stepLabel(step)} · ${siteName}`
}

export type StepStatus = 'done' | 'current' | 'upcoming'

export function stepStatus(step: CheckoutStepId, current: CheckoutStepId): StepStatus {
  if (step < current) return 'done'
  return step === current ? 'current' : 'upcoming'
}
