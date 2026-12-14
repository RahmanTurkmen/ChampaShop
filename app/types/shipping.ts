/**
 * Coordonnées de livraison (F9d, étape 3 du tunnel de commande).
 * Les valeurs sont toujours des chaînes : ce sont celles des champs du formulaire.
 */
export interface ShippingInfo {
  name: string
  address: string
  postalCode: string
  city: string
  phone: string
}

export type ShippingField = keyof ShippingInfo

/** Un message d'erreur en français par champ invalide (les champs valides sont absents) */
export type ShippingErrors = Partial<Record<ShippingField, string>>

/** Résultat de `validateShipping` : soit les données nettoyées et typées, soit les erreurs */
export type ShippingValidation =
  { success: true; data: ShippingInfo } | { success: false; errors: ShippingErrors }
