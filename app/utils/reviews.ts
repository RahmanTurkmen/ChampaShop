/**
 * Logique pure des avis clients (F8) : tri, filtre par note, répartition des notes,
 * moyenne et date en français. Aucun import de Vue ni de Nuxt : tout est testable avec Vitest,
 * et réutilisé par la section des avis (F8b) et l'histogramme (F8c).
 */
import type { Product, PublicProduct, PublicReview, Review } from '~/types/dummyjson'
import { firstString } from './catalog'

export type ReviewSort = 'date_desc' | 'date_asc' | 'note_desc' | 'note_asc'
export type Rating = 1 | 2 | 3 | 4 | 5
export type RatingDistribution = Record<Rating, { count: number; percent: number }>

/** Les 5 notes possibles, de la plus basse à la plus haute */
export const RATINGS: readonly Rating[] = [1, 2, 3, 4, 5]
export const REVIEW_SORTS: readonly ReviewSort[] = [
  'date_desc',
  'date_asc',
  'note_desc',
  'note_asc',
]
export const DEFAULT_REVIEW_SORT: ReviewSort = 'date_desc'

/** Vrai si la valeur est un tri connu (utile pour lire `?avis_tri=` dans l'URL) */
export function isReviewSort(value: unknown): value is ReviewSort {
  return typeof value === 'string' && (REVIEW_SORTS as readonly string[]).includes(value)
}

/** Vrai si la valeur est une note valide : entier de 1 à 5 */
export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5
}

/**
 * Horodatage d'un avis ; une date illisible compte comme la plus ancienne, sans planter.
 * Dates ISO avec fuseau attendues (DummyJSON les termine toutes par `Z`) : sans fuseau,
 * `Date.parse` lirait la date dans le fuseau de la machine.
 */
function timestamp(review: PublicReview): number {
  const time = Date.parse(review.date)
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time
}

/** Plus récent d'abord ; deux dates égales (ou deux dates illisibles) ne sont pas départagées */
function byDateDesc(a: PublicReview, b: PublicReview): number {
  const ta = timestamp(a)
  const tb = timestamp(b)
  if (ta === tb) return 0
  return ta > tb ? -1 : 1
}

const COMPARATORS: Record<ReviewSort, (a: PublicReview, b: PublicReview) => number> = {
  date_desc: byDateDesc,
  date_asc: (a, b) => byDateDesc(b, a),
  // À note égale, le plus récent passe en premier, y compris pour le tri par note croissante
  note_desc: (a, b) => b.rating - a.rating || byDateDesc(a, b),
  note_asc: (a, b) => a.rating - b.rating || byDateDesc(a, b),
}

/**
 * Trie une COPIE des avis : le tableau reçu n'est jamais modifié (`Array.prototype.sort`
 * trie sur place, et ce tableau vient de `useAsyncData`, partagé avec le reste de la page).
 * Le tri est stable : deux avis à égalité gardent leur ordre d'origine.
 * Un tri inconnu (valeur venue de l'URL) retombe sur `date_desc`, le tri par défaut.
 */
export function sortReviews<T extends PublicReview>(
  reviews: readonly T[],
  sort: ReviewSort = DEFAULT_REVIEW_SORT,
): T[] {
  const comparator = COMPARATORS[isReviewSort(sort) ? sort : DEFAULT_REVIEW_SORT]
  return [...reviews].sort(comparator)
}

/**
 * Garde les avis dont la note fait partie de `ratings` (plusieurs notes possibles : [4, 5]).
 * Les notes invalides (hors 1 à 5, non entières) sont ignorées. Sans aucune note valide,
 * il n'y a pas de filtre : tous les avis sont renvoyés. Renvoie toujours un nouveau tableau.
 */
export function filterReviews<T extends PublicReview>(
  reviews: readonly T[],
  ratings: readonly number[],
): T[] {
  const wanted = new Set<number>(ratings.filter(isRating))
  if (wanted.size === 0) return [...reviews]
  return reviews.filter((review) => wanted.has(review.rating))
}

/**
 * Nombre d'avis et pourcentage pour chaque note de 1 à 5 (les 5 clés sont toujours présentes).
 * Les avis dont la note est invalide ne sont pas comptés.
 *
 * Arrondi : méthode du plus fort reste, pour que les pourcentages affichés totalisent toujours
 * exactement 100 %. Un arrondi naïf ne le garantit pas : 3 notes à 1 avis donnent
 * 33,3 % chacune, donc 33 + 33 + 33 = 99 % ; et des effectifs 1, 1, 2, 2, 2 sur 8 donnent
 * 12,5 % et 25 %, donc 13 + 13 + 25 + 25 + 25 = 101 %.
 * 1. On arrondit chaque pourcentage à l'entier inférieur.
 * 2. Il manque alors entre 0 et 4 points pour atteindre 100.
 * 3. On les donne, un par note, aux notes qui ont les plus grandes parties décimales.
 *    En cas d'égalité, la note la plus élevée passe d'abord : le résultat est déterministe.
 * Les calculs restent en nombres entiers (reste de `count × 100` divisé par le total), sans
 * erreur d'arrondi des nombres à virgule. Liste vide : tout à 0 %, jamais de `NaN`.
 */
export function computeRatingDistribution(reviews: readonly PublicReview[]): RatingDistribution {
  const counts: Record<Rating, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const review of reviews) {
    if (isRating(review.rating)) counts[review.rating] += 1
  }
  const total = RATINGS.reduce((sum, rating) => sum + counts[rating], 0)

  const entry = (rating: Rating): { count: number; percent: number } => ({
    count: counts[rating],
    percent: total === 0 ? 0 : Math.floor((counts[rating] * 100) / total),
  })
  const distribution: RatingDistribution = {
    1: entry(1),
    2: entry(2),
    3: entry(3),
    4: entry(4),
    5: entry(5),
  }
  if (total === 0) return distribution

  const missing = 100 - RATINGS.reduce((sum, rating) => sum + distribution[rating].percent, 0)
  const remainder = (rating: Rating): number => (counts[rating] * 100) % total
  const byLargestRemainder = [...RATINGS].sort((a, b) => remainder(b) - remainder(a) || b - a)
  for (const rating of byLargestRemainder.slice(0, missing)) {
    distribution[rating].percent += 1
  }
  return distribution
}

/** Moyenne des notes valides, arrondie à 1 décimale ; 0 s'il n'y a aucun avis */
export function averageRating(reviews: readonly PublicReview[]): number {
  const ratings = reviews.map((review) => review.rating).filter(isRating)
  if (ratings.length === 0) return 0
  const sum = ratings.reduce((total, rating) => total + rating, 0)
  return Math.round((sum * 10) / ratings.length) / 10
}

/**
 * Fuseau fixé à UTC : sans lui, un avis daté du 12 mars à 23 h 30 UTC s'afficherait
 * « 12 mars » sur le serveur (Vercel, en UTC) et « 13 mars » dans un navigateur en France,
 * ce qui provoquerait une erreur d'hydratation.
 */
const REVIEW_DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })

/**
 * Date d'un avis en français (« 12 mars 2025 », « 1er mars 2025 »), ou chaîne vide si la date
 * est illisible. `Intl` écrit « 1 mars » : le premier jour du mois prend « er », comme en français.
 */
export function formatReviewDate(iso: string): string {
  const time = Date.parse(iso)
  if (Number.isNaN(time)) return ''
  return REVIEW_DATE_FORMAT.formatToParts(time)
    .map((part) => (part.type === 'day' && part.value === '1' ? '1er' : part.value))
    .join('')
}

/** Libellés des tris, dans l'ordre de la liste déroulante */
export const REVIEW_SORT_LABELS: Record<ReviewSort, string> = {
  date_desc: 'Plus récents',
  date_asc: 'Plus anciens',
  note_desc: 'Meilleure note',
  note_asc: 'Moins bonne note',
}

/** État des avis, toujours dérivé de l'URL : `?avis_tri=note_desc&avis_notes=4,5` */
export interface ReviewQuery {
  sort: ReviewSort
  /** Notes cochées, sans doublon, de la plus basse à la plus haute ; vide = pas de filtre */
  ratings: Rating[]
}

export const DEFAULT_REVIEW_QUERY: ReviewQuery = { sort: DEFAULT_REVIEW_SORT, ratings: [] }

/** Paramètres d'URL, préfixés `avis_` pour ne pas entrer en collision avec un autre filtre */
export const REVIEW_QUERY_KEYS = { sort: 'avis_tri', ratings: 'avis_notes' } as const

/** Notes valides uniquement, sans doublon, triées de 1 à 5 (même filtre = même URL) */
export function normalizeRatings(ratings: readonly number[]): Rating[] {
  return RATINGS.filter((rating) => ratings.includes(rating))
}

/** Coche ou décoche une note dans le filtre (renvoie un nouveau tableau normalisé) */
export function toggleRating(ratings: readonly number[], rating: Rating): Rating[] {
  const selected = normalizeRatings(ratings)
  return selected.includes(rating)
    ? selected.filter((item) => item !== rating)
    : normalizeRatings([...selected, rating])
}

/**
 * `avis_notes` peut arriver sous la forme `4,5` (lien partagé) ou répété
 * (`avis_notes=4&avis_notes=5`, envoi d'un formulaire). Seuls les chiffres 1 à 5 sont gardés :
 * `0`, `6`, `4.5`, `abc` ou une valeur vide sont ignorés.
 */
function parseRatings(value: unknown): Rating[] {
  const parts = (Array.isArray(value) ? value : [value])
    .filter((part): part is string => typeof part === 'string')
    .flatMap((part) => part.split(','))
    .map((part) => part.trim())
    .filter((part) => /^[1-5]$/.test(part))
  return normalizeRatings(parts.map(Number))
}

/**
 * `route.query` → `ReviewQuery`. Même principe que `parseCatalogQuery` : une valeur invalide
 * (lien modifié à la main) est remplacée par la valeur par défaut, jamais d'erreur.
 */
export function parseReviewQuery(query: Record<string, unknown>): ReviewQuery {
  const sort = firstString(query[REVIEW_QUERY_KEYS.sort])
  return {
    sort: isReviewSort(sort) ? sort : DEFAULT_REVIEW_SORT,
    ratings: parseRatings(query[REVIEW_QUERY_KEYS.ratings]),
  }
}

/** `ReviewQuery` → paramètres d'URL. Les valeurs par défaut sont omises (URL courtes). */
export function toReviewQuery(state: ReviewQuery): Record<string, string> {
  const query: Record<string, string> = {}
  if (isReviewSort(state.sort) && state.sort !== DEFAULT_REVIEW_SORT) {
    query[REVIEW_QUERY_KEYS.sort] = state.sort
  }
  const ratings = normalizeRatings(state.ratings)
  if (ratings.length > 0) query[REVIEW_QUERY_KEYS.ratings] = ratings.join(',')
  return query
}

/**
 * Remplace les paramètres `avis_*` de l'URL courante en gardant tous les autres tels quels.
 * Renvoie un nouvel objet : `route.query` n'est jamais modifié.
 */
export function mergeReviewQuery<T>(
  current: Readonly<Record<string, T>>,
  state: ReviewQuery,
): Record<string, T | string> {
  const next: Record<string, T | string> = {}
  const reviewKeys: readonly string[] = Object.values(REVIEW_QUERY_KEYS)
  for (const [key, value] of Object.entries(current)) {
    if (!reviewKeys.includes(key)) next[key] = value
  }
  return { ...next, ...toReviewQuery(state) }
}

/**
 * Copie d'un avis SANS l'adresse e-mail de son auteur (RGPD). Les champs gardés sont listés
 * un par un plutôt que de retirer `reviewerEmail` : si l'API ajoutait un jour un autre champ
 * personnel (téléphone…), il ne serait pas non plus envoyé au navigateur.
 */
export function toPublicReview(review: Review): PublicReview {
  return {
    rating: review.rating,
    comment: review.comment,
    date: review.date,
    reviewerName: review.reviewerName,
  }
}

/** Produit dont les avis ne contiennent plus d'e-mail ; un champ `reviews` absent devient `[]` */
export function toPublicProduct(product: Product): PublicProduct {
  const reviews: readonly Review[] = Array.isArray(product.reviews) ? product.reviews : []
  return { ...product, reviews: reviews.map(toPublicReview) }
}

/** Une barre de l'histogramme des notes (F8c) : tout ce que le composant affiche, déjà calculé */
export interface RatingBar {
  rating: Rating
  count: number
  /** Pourcentage entier de 0 à 100 (la somme des 5 barres vaut 100, sauf liste vide) */
  percent: number
  /** Vrai si la note fait partie du filtre (`aria-pressed`) */
  selected: boolean
  /** « 5 étoiles », « 1 étoile » */
  label: string
  /** « 19 avis, 37 % » : écrit en texte, pas seulement porté par la longueur de la barre */
  values: string
}

/** Espace insécable avant « % », comme le veut la typographie française */
const PERCENT_SUFFIX = ' %'

/** Barres de 5 étoiles à 1, à partir de la répartition de `computeRatingDistribution` */
export function ratingBars(
  distribution: RatingDistribution,
  selected: readonly number[],
): RatingBar[] {
  const wanted = normalizeRatings(selected)
  return [...RATINGS].reverse().map((rating) => {
    const { count, percent } = distribution[rating]
    return {
      rating,
      count,
      percent,
      selected: wanted.includes(rating),
      label: `${rating} étoile${rating > 1 ? 's' : ''}`,
      values: `${count} avis, ${percent}${PERCENT_SUFFIX}`,
    }
  })
}
