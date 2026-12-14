import { describe, expect, it } from 'vitest'
import type { Review } from '../../app/types/dummyjson'
import {
  DEFAULT_REVIEW_SORT,
  RATINGS,
  averageRating,
  computeRatingDistribution,
  filterReviews,
  formatReviewDate,
  isRating,
  isReviewSort,
  sortReviews,
  type RatingDistribution,
} from '../../app/utils/reviews'
import fixture from '../fixtures/reviews.json'

const reviews: Review[] = fixture

function review(rating: number, date: string, reviewerName = 'Testeur'): Review {
  return {
    rating,
    date,
    reviewerName,
    comment: 'Avis de test',
    reviewerEmail: 'testeur@example.com',
  }
}

/** Avis construits à partir d'effectifs par note : { 5: 2 } = deux avis à 5 étoiles */
function withCounts(counts: Partial<Record<1 | 2 | 3 | 4 | 5, number>>): Review[] {
  return RATINGS.flatMap((rating) =>
    Array.from({ length: counts[rating] ?? 0 }, () => review(rating, '2025-01-01T00:00:00.000Z')),
  )
}

const percents = (distribution: RatingDistribution): number[] =>
  RATINGS.map((rating) => distribution[rating].percent)
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

describe('jeu de données tests/fixtures/reviews.json', () => {
  it('contient au moins 50 avis complets', () => {
    expect(reviews.length).toBeGreaterThanOrEqual(50)
    for (const item of reviews) {
      expect(isRating(item.rating)).toBe(true)
      expect(Number.isNaN(Date.parse(item.date))).toBe(false)
      expect(item.comment.length).toBeGreaterThan(0)
      expect(item.reviewerName.length).toBeGreaterThan(0)
      expect(item.reviewerEmail).toMatch(/@example\.com$/)
    }
  })

  it('couvre les cas utiles : toutes les notes avec des effectifs différents, plusieurs années, dates égales', () => {
    const counts = RATINGS.map((rating) => reviews.filter((item) => item.rating === rating).length)
    expect(counts.every((count) => count > 0)).toBe(true)
    expect(new Set(counts).size).toBe(5)

    const years = new Set(reviews.map((item) => item.date.slice(0, 4)))
    expect(years.size).toBeGreaterThanOrEqual(4)

    const dates = reviews.map((item) => item.date)
    expect(new Set(dates).size).toBeLessThan(dates.length)
  })

  it('contient des commentaires courts et longs, des accents et un auteur à plusieurs avis', () => {
    const lengths = reviews.map((item) => item.comment.length)
    expect(Math.min(...lengths)).toBeLessThan(10)
    expect(Math.max(...lengths)).toBeGreaterThan(100)
    expect(reviews.some((item) => /[éèêàçùûôîïë]/i.test(item.comment))).toBe(true)

    const byAuthor = new Map<string, number>()
    for (const item of reviews)
      byAuthor.set(item.reviewerName, (byAuthor.get(item.reviewerName) ?? 0) + 1)
    expect(Math.max(...byAuthor.values())).toBeGreaterThan(1)
  })
})

describe('isReviewSort et isRating', () => {
  it('reconnaît les 4 tris et refuse le reste', () => {
    for (const sort of ['date_desc', 'date_asc', 'note_desc', 'note_asc']) {
      expect(isReviewSort(sort)).toBe(true)
    }
    for (const value of ['', 'note', 'DATE_DESC', 'abc', 1, null, undefined, ['date_desc']]) {
      expect(isReviewSort(value)).toBe(false)
    }
  })

  it('accepte uniquement les entiers de 1 à 5', () => {
    expect(RATINGS.every(isRating)).toBe(true)
    for (const value of [0, 6, -1, 4.5, Number.NaN, '4', null]) {
      expect(isRating(value)).toBe(false)
    }
  })
})

describe('sortReviews', () => {
  const old = review(5, '2021-01-01T00:00:00.000Z', 'Ancien')
  const recent = review(3, '2025-01-01T00:00:00.000Z', 'Récent')
  const middle = review(4, '2023-01-01T00:00:00.000Z', 'Milieu')
  const sample = [middle, old, recent]
  const names = (list: Review[]): string[] => list.map((item) => item.reviewerName)

  it('trie par date décroissante par défaut', () => {
    expect(DEFAULT_REVIEW_SORT).toBe('date_desc')
    expect(names(sortReviews(sample))).toEqual(['Récent', 'Milieu', 'Ancien'])
    expect(sortReviews(sample)).toEqual(sortReviews(sample, 'date_desc'))
  })

  it('trie par date croissante, note décroissante et note croissante', () => {
    expect(names(sortReviews(sample, 'date_asc'))).toEqual(['Ancien', 'Milieu', 'Récent'])
    expect(names(sortReviews(sample, 'note_desc'))).toEqual(['Ancien', 'Milieu', 'Récent'])
    expect(names(sortReviews(sample, 'note_asc'))).toEqual(['Récent', 'Milieu', 'Ancien'])
  })

  it('à note égale, le plus récent passe en premier, y compris pour la note croissante', () => {
    const tied = [
      review(4, '2022-06-01T00:00:00.000Z', '4 ancien'),
      review(4, '2024-06-01T00:00:00.000Z', '4 récent'),
      review(2, '2021-06-01T00:00:00.000Z', '2 ancien'),
      review(2, '2025-06-01T00:00:00.000Z', '2 récent'),
    ]
    expect(names(sortReviews(tied, 'note_desc'))).toEqual([
      '4 récent',
      '4 ancien',
      '2 récent',
      '2 ancien',
    ])
    expect(names(sortReviews(tied, 'note_asc'))).toEqual([
      '2 récent',
      '2 ancien',
      '4 récent',
      '4 ancien',
    ])
  })

  it('garde l’ordre d’origine pour deux avis à la même date (tri stable)', () => {
    const date = '2025-04-30T09:41:02.053Z'
    const same = [review(3, date, 'Premier'), review(5, date, 'Second')]
    expect(names(sortReviews(same, 'date_desc'))).toEqual(['Premier', 'Second'])
    expect(names(sortReviews(same, 'date_asc'))).toEqual(['Premier', 'Second'])
  })

  it('range une date illisible comme la plus ancienne, sans planter', () => {
    const broken = review(5, 'pas une date', 'Illisible')
    expect(names(sortReviews([broken, recent, old], 'date_desc'))).toEqual([
      'Récent',
      'Ancien',
      'Illisible',
    ])
    expect(names(sortReviews([recent, broken], 'date_asc'))).toEqual(['Illisible', 'Récent'])
  })

  it('retombe sur le tri par défaut pour un tri inconnu (valeur venue de l’URL)', () => {
    const unknownSort = 'n_importe_quoi' as unknown as Parameters<typeof sortReviews>[1]
    expect(names(sortReviews(sample, unknownSort))).toEqual(['Récent', 'Milieu', 'Ancien'])
  })

  it('ne modifie jamais le tableau reçu et renvoie une copie', () => {
    const frozen = Object.freeze([...sample])
    const sorted = sortReviews(frozen, 'note_asc')
    expect(frozen).toEqual(sample)
    expect(sorted).not.toBe(frozen)
  })

  it('trie tout le jeu de données dans le bon ordre', () => {
    const times = sortReviews(reviews).map((item) => Date.parse(item.date))
    for (let index = 1; index < times.length; index += 1) {
      expect(times[index - 1]!).toBeGreaterThanOrEqual(times[index]!)
    }
    const ratings = sortReviews(reviews, 'note_desc').map((item) => item.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a))
  })
})

describe('filterReviews', () => {
  it('renvoie tous les avis sans filtre', () => {
    expect(filterReviews(reviews, [])).toEqual(reviews)
  })

  it('accepte plusieurs notes', () => {
    const filtered = filterReviews(reviews, [4, 5])
    expect(filtered.length).toBe(
      reviews.filter((item) => item.rating === 4 || item.rating === 5).length,
    )
    expect(filtered.every((item) => item.rating === 4 || item.rating === 5)).toBe(true)
  })

  it('ignore les notes invalides (hors 1 à 5, non entières)', () => {
    expect(filterReviews(reviews, [1, 9, 0, 2.5, Number.NaN])).toEqual(
      reviews.filter((item) => item.rating === 1),
    )
    // Aucune note valide : pas de filtre, tous les avis
    expect(filterReviews(reviews, [9, -1, 3.5])).toEqual(reviews)
  })

  it('renvoie une liste vide si aucun avis n’a la note demandée', () => {
    expect(filterReviews(withCounts({ 5: 3 }), [1])).toEqual([])
  })

  it('ne modifie jamais les tableaux reçus et renvoie un nouveau tableau', () => {
    const frozen = Object.freeze([...reviews])
    const ratings = Object.freeze([4, 5])
    expect(filterReviews(frozen, ratings)).not.toBe(frozen)
    expect(filterReviews(frozen, [])).not.toBe(frozen)
    expect(frozen).toEqual(reviews)
  })
})

describe('computeRatingDistribution', () => {
  it('liste vide : les 5 notes à 0, jamais de NaN', () => {
    const distribution = computeRatingDistribution([])
    for (const rating of RATINGS) {
      expect(distribution[rating]).toEqual({ count: 0, percent: 0 })
    }
  })

  it('un seul avis : 100 % pour sa note, 0 % pour les autres', () => {
    const distribution = computeRatingDistribution(withCounts({ 4: 1 }))
    expect(distribution[4]).toEqual({ count: 1, percent: 100 })
    expect(percents(distribution)).toEqual([0, 0, 0, 100, 0])
  })

  it('tous les avis à la même note', () => {
    expect(percents(computeRatingDistribution(withCounts({ 2: 7 })))).toEqual([0, 100, 0, 0, 0])
  })

  it('33,3 % × 3 : le point manquant va à la note la plus élevée (34 + 33 + 33)', () => {
    const distribution = computeRatingDistribution(withCounts({ 3: 1, 4: 1, 5: 1 }))
    expect(percents(distribution)).toEqual([0, 0, 33, 33, 34])
  })

  it('effectifs qui donnent 101 % avec Math.round (1, 1, 2, 2, 2 sur 8) : total ramené à 100', () => {
    const counts = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2 }
    const naive = RATINGS.map((rating) => Math.round((counts[rating] * 100) / 8))
    expect(sum(naive)).toBe(101)
    // 12,5 % pour les notes 1 et 2 : à égalité de reste, la note 2 reçoit le point
    expect(percents(computeRatingDistribution(withCounts(counts)))).toEqual([12, 13, 25, 25, 25])
  })

  it('effectifs qui donnent 99 % avec Math.round (4, 2, 1, 1, 1 sur 9) : le point va au plus grand reste', () => {
    const counts = { 1: 4, 2: 2, 3: 1, 4: 1, 5: 1 }
    const naive = RATINGS.map((rating) => Math.round((counts[rating] * 100) / 9))
    expect(sum(naive)).toBe(99)
    // 44,4 % / 22,2 % / 11,1 % : la note 1 a le plus grand reste (0,44), elle reçoit le point
    expect(percents(computeRatingDistribution(withCounts(counts)))).toEqual([45, 22, 11, 11, 11])
  })

  it('totalise toujours 100 % pour toutes les répartitions de 1 à 12 avis', () => {
    // Tous les effectifs possibles de 0 à 3 avis par note (4^5 = 1024 cas, sauf la liste vide)
    for (let code = 1; code < 4 ** 5; code += 1) {
      const counts = {
        1: code % 4,
        2: (code >> 2) % 4,
        3: (code >> 4) % 4,
        4: (code >> 6) % 4,
        5: (code >> 8) % 4,
      }
      const distribution = computeRatingDistribution(withCounts(counts))
      expect(sum(percents(distribution))).toBe(100)
      for (const rating of RATINGS) {
        const exact = (counts[rating] * 100) / sum(Object.values(counts))
        expect(Math.abs(distribution[rating].percent - exact)).toBeLessThan(1)
      }
    }
  })

  it('compte le jeu de données et totalise 100 %', () => {
    const distribution = computeRatingDistribution(reviews)
    expect(RATINGS.map((rating) => distribution[rating].count)).toEqual([5, 7, 9, 12, 19])
    expect(percents(distribution)).toEqual([10, 13, 17, 23, 37])
  })

  it('ignore les avis dont la note est invalide', () => {
    const list = [
      ...withCounts({ 5: 1 }),
      review(0, '2025-01-01T00:00:00.000Z'),
      review(4.5, '2025-01-01T00:00:00.000Z'),
    ]
    const distribution = computeRatingDistribution(list)
    expect(distribution[5]).toEqual({ count: 1, percent: 100 })
    expect(sum(RATINGS.map((rating) => distribution[rating].count))).toBe(1)
  })

  it('ne modifie pas le tableau reçu', () => {
    const frozen = Object.freeze(withCounts({ 1: 1, 5: 2 }))
    expect(() => computeRatingDistribution(frozen)).not.toThrow()
  })
})

describe('averageRating', () => {
  it('vaut 0 sans avis', () => {
    expect(averageRating([])).toBe(0)
  })

  it('arrondit à une décimale', () => {
    expect(averageRating(withCounts({ 4: 2, 5: 1 }))).toBe(4.3) // 13 / 3 = 4,333…
    expect(averageRating(withCounts({ 4: 1, 5: 1 }))).toBe(4.5)
    expect(averageRating(withCounts({ 3: 1 }))).toBe(3)
    expect(averageRating(withCounts({ 1: 1, 2: 2 }))).toBe(1.7) // 5 / 3 = 1,666…
  })

  it('ignore les notes invalides', () => {
    expect(averageRating([...withCounts({ 4: 1 }), review(0, '2025-01-01T00:00:00.000Z')])).toBe(4)
    expect(averageRating([review(9, '2025-01-01T00:00:00.000Z')])).toBe(0)
  })

  it('calcule la moyenne du jeu de données', () => {
    // (5×1 + 7×2 + 9×3 + 12×4 + 19×5) / 52 = 189 / 52 = 3,63…
    expect(averageRating(reviews)).toBe(3.6)
  })
})

describe('formatReviewDate', () => {
  it('écrit la date en français', () => {
    expect(formatReviewDate('2025-03-12T09:41:02.053Z')).toBe('12 mars 2025')
  })

  it('écrit « 1er » pour le premier jour du mois, et seulement pour lui', () => {
    expect(formatReviewDate('2024-08-01T12:00:00.000Z')).toBe('1er août 2024')
    expect(formatReviewDate('2025-01-01T00:00:00.000Z')).toBe('1er janvier 2025')
    expect(formatReviewDate('2025-03-11T10:00:00.000Z')).toBe('11 mars 2025')
    expect(formatReviewDate('2025-03-21T10:00:00.000Z')).toBe('21 mars 2025')
    expect(formatReviewDate('2025-03-31T10:00:00.000Z')).toBe('31 mars 2025')
  })

  it('reste en UTC : 23 h 30 UTC le 12 mars donne bien le 12 mars, quel que soit le fuseau', () => {
    expect(formatReviewDate('2025-03-12T23:30:00.000Z')).toBe('12 mars 2025')
    expect(formatReviewDate('2025-03-01T00:00:00.000Z')).toBe('1er mars 2025')
    expect(formatReviewDate('2025-02-28T23:30:00.000Z')).toBe('28 février 2025')
  })

  it('renvoie une chaîne vide pour une date illisible', () => {
    expect(formatReviewDate('')).toBe('')
    expect(formatReviewDate('pas une date')).toBe('')
  })
})
