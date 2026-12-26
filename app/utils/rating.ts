/**
 * Formate une note sur 5 comme partout sur le site : arrondie à une décimale, virgule française
 * (2,6/5). Une note entière n'a pas de décimale (4/5), comme dans `RatingStars.vue`.
 */
export function roundRating(rating: number): number {
  return Math.round(rating * 10) / 10
}

/** 2.64 → « 2,6 » ; 4 → « 4 » */
export function formatRating(rating: number): string {
  return roundRating(rating).toLocaleString('fr-FR')
}
