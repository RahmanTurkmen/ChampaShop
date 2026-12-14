/**
 * Validation des coordonnées de livraison (F9d) avec Zod. Fonction pure, sans Vue ni Nuxt :
 * testée avec Vitest et réutilisée par le formulaire de l'étape Coordonnées.
 */
import { z } from 'zod'
import type { User } from '~/types/dummyjson'
import type {
  ShippingErrors,
  ShippingField,
  ShippingInfo,
  ShippingValidation,
} from '~/types/shipping'

/** Ordre des champs dans le formulaire (et dans le récapitulatif des erreurs) */
export const SHIPPING_FIELDS: readonly ShippingField[] = [
  'name',
  'address',
  'postalCode',
  'city',
  'phone',
]

export const EMPTY_SHIPPING: Readonly<ShippingInfo> = {
  name: '',
  address: '',
  postalCode: '',
  city: '',
  phone: '',
}

/** Messages d'erreur en français, un seul par champ (le premier problème rencontré) */
export const SHIPPING_MESSAGES = {
  nameRequired: 'Indiquez votre nom.',
  nameInvalid:
    'Le nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.',
  addressRequired: 'Indiquez votre adresse.',
  addressTooShort: 'L’adresse est trop courte.',
  postalCodeRequired: 'Indiquez votre code postal.',
  postalCodeInvalid: 'Le code postal doit contenir exactement 5 chiffres.',
  cityRequired: 'Indiquez votre ville.',
  cityInvalid:
    'La ville ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.',
  phoneRequired: 'Indiquez votre numéro de téléphone.',
  phoneInvalid:
    'Le numéro de téléphone doit contenir 10 chiffres et commencer par 0 (ex. : 06 12 34 56 78).',
  tooLong: 'Ce champ est trop long (100 caractères au maximum).',
} as const

const MAX_LENGTH = 100

/** Lettres de toutes les langues (accents compris), espaces, tirets et apostrophes (' et ’) */
const PERSON_OR_PLACE = /^\p{L}[\p{L}\p{M} '’-]*$/u

/** Retire les espaces au début et à la fin, et remplace les espaces répétés par un seul */
function collapseSpaces(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

/**
 * Téléphone français : espaces et points tolérés, puis normalisé en 10 chiffres
 * (« 06 12.34 56 78 » → « 0612345678 »). Les indicatifs « +33 » et « 0033 » sont acceptés et remplacés par 0.
 */
export function normalizePhone(value: string): string {
  const compact = value.replace(/[\s.]/g, '')
  return compact.replace(/^(\+|00)33/, '0')
}

/** Chaîne obligatoire : absente, non textuelle ou vide après nettoyage → `required` */
function requiredText(required: string, normalize: (value: string) => string = collapseSpaces) {
  return z
    .string({ error: required })
    .transform(normalize)
    .pipe(z.string().min(1, { error: required }))
}

/** Champ texte libre (nom, adresse, ville) : obligatoire, 100 caractères au maximum */
function boundedText(required: string) {
  return requiredText(required).pipe(
    z.string().max(MAX_LENGTH, { error: SHIPPING_MESSAGES.tooLong }),
  )
}

const shippingSchema = z.object({
  name: boundedText(SHIPPING_MESSAGES.nameRequired).pipe(
    z.string().regex(PERSON_OR_PLACE, { error: SHIPPING_MESSAGES.nameInvalid }),
  ),
  address: boundedText(SHIPPING_MESSAGES.addressRequired).pipe(
    z.string().min(5, { error: SHIPPING_MESSAGES.addressTooShort }),
  ),
  // Espaces tolérés comme pour le téléphone (« 51 100 » → « 51100 »)
  postalCode: requiredText(SHIPPING_MESSAGES.postalCodeRequired, (value) => value.replace(/\s/g, '')).pipe(
    z.string().regex(/^\d{5}$/, { error: SHIPPING_MESSAGES.postalCodeInvalid }),
  ),
  city: boundedText(SHIPPING_MESSAGES.cityRequired).pipe(
    z.string().regex(PERSON_OR_PLACE, { error: SHIPPING_MESSAGES.cityInvalid }),
  ),
  phone: requiredText(SHIPPING_MESSAGES.phoneRequired, normalizePhone).pipe(
    z.string().regex(/^0[1-9]\d{8}$/, { error: SHIPPING_MESSAGES.phoneInvalid }),
  ),
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isShippingField(value: unknown): value is ShippingField {
  return typeof value === 'string' && (SHIPPING_FIELDS as readonly string[]).includes(value)
}

/**
 * Valide des coordonnées venues du formulaire (ou de n'importe où : `unknown`).
 * Succès : données nettoyées (espaces superflus retirés, téléphone normalisé).
 * Échec : un message en français par champ invalide, jamais d'exception.
 */
export function validateShipping(input: unknown): ShippingValidation {
  const result = shippingSchema.safeParse(isRecord(input) ? input : {})
  if (result.success) return { success: true, data: result.data }

  const errors: ShippingErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (isShippingField(field) && errors[field] === undefined) errors[field] = issue.message
  }
  return { success: false, errors }
}

/** Valeurs proposées à partir du profil (`/auth/me`) ; un champ absent du profil reste vide */
export function shippingFromUser(user: User): ShippingInfo {
  return {
    name: collapseSpaces(`${user.firstName} ${user.lastName}`),
    address: user.address?.address.trim() ?? '',
    postalCode: user.address?.postalCode.trim() ?? '',
    city: user.address?.city.trim() ?? '',
    phone: user.phone?.trim() ?? '',
  }
}

/**
 * Pré-remplit les coordonnées depuis le profil SANS écraser la saisie : seuls les champs
 * encore vides (ou ne contenant que des espaces) reçoivent la valeur du profil.
 * Sans utilisateur connecté, renvoie une copie des valeurs actuelles.
 */
export function prefillShipping(current: ShippingInfo, user: User | null): ShippingInfo {
  const next: ShippingInfo = { ...current }
  if (!user) return next
  const fromProfile = shippingFromUser(user)
  for (const field of SHIPPING_FIELDS) {
    if (next[field].trim() === '') next[field] = fromProfile[field]
  }
  return next
}

/** Libellés des champs : formulaire et récapitulatif des erreurs utilisent les mêmes */
export const SHIPPING_LABELS: Readonly<Record<ShippingField, string>> = {
  name: 'Nom complet',
  address: 'Adresse',
  postalCode: 'Code postal',
  city: 'Ville',
  phone: 'Téléphone',
}

export interface ShippingErrorItem {
  field: ShippingField
  label: string
  message: string
}

/**
 * Erreurs dans l'ordre des champs du formulaire, pour le récapitulatif : l'ordre de lecture
 * du lecteur d'écran est alors le même que l'ordre de tabulation.
 */
export function shippingErrorList(errors: ShippingErrors): ShippingErrorItem[] {
  const list: ShippingErrorItem[] = []
  for (const field of SHIPPING_FIELDS) {
    const message = errors[field]
    if (message !== undefined) list.push({ field, label: SHIPPING_LABELS[field], message })
  }
  return list
}
