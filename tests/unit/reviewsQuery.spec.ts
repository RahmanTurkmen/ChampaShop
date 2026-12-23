import { describe, expect, it } from 'vitest'
import type { Product, Review } from '../../app/types/dummyjson'
import {
  DEFAULT_REVIEW_QUERY,
  REVIEW_SORTS,
  REVIEW_SORT_LABELS,
  filterReviews,
  mergeReviewQuery,
  normalizeRatings,
  parseReviewQuery,
  sortReviews,
  toPublicProduct,
  toPublicReview,
  toReviewQuery,
  toggleRating,
  type ReviewQuery,
} from '../../app/utils/reviews'
import fixture from '../fixtures/reviews.json'

const reviews: Review[] = fixture

describe('normalizeRatings', () => {
  it('retire les doublons et les notes invalides, puis trie de 1 à 5', () => {
    expect(normalizeRatings([5, 4, 5, 0, 6, 2.5, -1, Number.NaN, 4])).toEqual([4, 5])
  })

  it('renvoie un tableau vide sans note valide', () => {
    expect(normalizeRatings([])).toEqual([])
    expect(normalizeRatings([0, 7])).toEqual([])
  })
})

describe('toggleRating', () => {
  it('ajoute une note absente, à sa place', () => {
    expect(toggleRating([5, 2], 4)).toEqual([2, 4, 5])
  })

  it('retire une note déjà cochée', () => {
    expect(toggleRating([2, 4, 5], 4)).toEqual([2, 5])
    expect(toggleRating([3], 3)).toEqual([])
  })

  it('ne modifie pas le tableau reçu', () => {
    const ratings = Object.freeze([4, 5])
    toggleRating(ratings, 3)
    expect(ratings).toEqual([4, 5])
  })
})

describe('parseReviewQuery', () => {
  it('URL sans paramètre : tri par défaut, aucun filtre', () => {
    expect(parseReviewQuery({})).toEqual(DEFAULT_REVIEW_QUERY)
  })

  it('lit le lien de l’exemple : ?avis_tri=note_desc&avis_notes=4,5', () => {
    expect(parseReviewQuery({ avis_tri: 'note_desc', avis_notes: '4,5' })).toEqual({
      sort: 'note_desc',
      ratings: [4, 5],
    })
  })

  it('accepte chacun des 4 tris', () => {
    for (const sort of REVIEW_SORTS) {
      expect(parseReviewQuery({ avis_tri: sort }).sort).toBe(sort)
    }
  })

  it('remplace un tri inconnu par le tri par défaut, sans erreur', () => {
    expect(parseReviewQuery({ avis_tri: 'prix' }).sort).toBe('date_desc')
    expect(parseReviewQuery({ avis_tri: '' }).sort).toBe('date_desc')
    expect(parseReviewQuery({ avis_tri: 42 }).sort).toBe('date_desc')
    expect(parseReviewQuery({ avis_tri: 'NOTE_DESC' }).sort).toBe('date_desc')
  })

  it('garde le premier tri si le paramètre est répété', () => {
    expect(parseReviewQuery({ avis_tri: ['note_asc', 'date_asc'] }).sort).toBe('note_asc')
  })

  it('ignore les notes invalides et garde les valides', () => {
    expect(parseReviewQuery({ avis_notes: '0,4,6,abc,4.5,,-1,5' }).ratings).toEqual([4, 5])
    expect(parseReviewQuery({ avis_notes: 'abc' }).ratings).toEqual([])
    expect(parseReviewQuery({ avis_notes: '' }).ratings).toEqual([])
    expect(parseReviewQuery({ avis_notes: null }).ratings).toEqual([])
  })

  it('retire les doublons et remet les notes dans l’ordre', () => {
    expect(parseReviewQuery({ avis_notes: '5,1,5, 3 ,1' }).ratings).toEqual([1, 3, 5])
  })

  it('accepte le paramètre répété (envoi de formulaire) et mélangé', () => {
    expect(parseReviewQuery({ avis_notes: ['5', '2,4', null] }).ratings).toEqual([2, 4, 5])
  })
})

describe('toReviewQuery', () => {
  it('omet les valeurs par défaut', () => {
    expect(toReviewQuery(DEFAULT_REVIEW_QUERY)).toEqual({})
  })

  it('écrit le tri et les notes, notes triées et sans doublon', () => {
    expect(toReviewQuery({ sort: 'note_asc', ratings: [2, 1, 2] })).toEqual({
      avis_tri: 'note_asc',
      avis_notes: '1,2',
    })
  })

  it('n’écrit pas un tri inconnu', () => {
    const state = { sort: 'prix', ratings: [] } as unknown as ReviewQuery
    expect(toReviewQuery(state)).toEqual({})
  })

  it('aller-retour : un lien partagé redonne exactement la même vue', () => {
    const state: ReviewQuery = { sort: 'note_asc', ratings: [1, 2] }
    expect(parseReviewQuery(toReviewQuery(state))).toEqual(state)
    expect(toReviewQuery(parseReviewQuery({ avis_tri: 'note_asc', avis_notes: '2,1,2' }))).toEqual({
      avis_tri: 'note_asc',
      avis_notes: '1,2',
    })
  })
})

describe('mergeReviewQuery', () => {
  it('remplace les paramètres avis_* et garde tous les autres', () => {
    const current = { avis_tri: 'note_desc', avis_notes: '1', utm: 'mail', tags: ['a', 'b'] }
    expect(mergeReviewQuery(current, { sort: 'date_desc', ratings: [4, 5] })).toEqual({
      utm: 'mail',
      tags: ['a', 'b'],
      avis_notes: '4,5',
    })
  })

  it('retire les paramètres avis_* quand on revient à la vue par défaut', () => {
    expect(
      mergeReviewQuery({ avis_tri: 'note_asc', avis_notes: '3' }, DEFAULT_REVIEW_QUERY),
    ).toEqual({})
  })

  it('ne modifie pas la query reçue', () => {
    const current = Object.freeze({ avis_notes: '1', page: '2' })
    mergeReviewQuery(current, { sort: 'note_desc', ratings: [] })
    expect(current).toEqual({ avis_notes: '1', page: '2' })
  })
})

describe('REVIEW_SORT_LABELS', () => {
  it('a un libellé en français pour chaque tri', () => {
    expect(REVIEW_SORTS.map((sort) => REVIEW_SORT_LABELS[sort])).toEqual([
      'Plus récents',
      'Plus anciens',
      'Meilleure note',
      'Moins bonne note',
    ])
  })
})

describe('RGPD : toPublicReview et toPublicProduct', () => {
  const review: Review = {
    rating: 4,
    comment: 'Très bien',
    date: '2025-03-12T10:00:00.000Z',
    reviewerName: 'Léa Dubois',
    reviewerEmail: 'lea.dubois@example.com',
  }

  it('retire l’adresse e-mail et garde le reste', () => {
    const result = toPublicReview(review)
    expect(result).toEqual({
      rating: 4,
      comment: 'Très bien',
      date: '2025-03-12T10:00:00.000Z',
      reviewerName: 'Léa Dubois',
    })
    expect('reviewerEmail' in result).toBe(false)
  })

  it('ne garde aucun champ inconnu ajouté par l’API', () => {
    const withPhone = { ...review, reviewerPhone: '06 00 00 00 00' }
    expect(Object.keys(toPublicReview(withPhone)).sort()).toEqual([
      'comment',
      'date',
      'rating',
      'reviewerName',
    ])
  })

  it('ne modifie pas l’avis reçu', () => {
    toPublicReview(review)
    expect(review.reviewerEmail).toBe('lea.dubois@example.com')
  })

  it('aucun « @ » ne reste dans le JSON du produit (52 avis du jeu de test)', () => {
    const product = { id: 1, title: 'Produit', reviews } as unknown as Product
    const result = toPublicProduct(product)
    expect(result.reviews).toHaveLength(52)
    expect(JSON.stringify(result)).not.toContain('@')
    expect(JSON.stringify(product)).toContain('@')
  })

  it('garde les autres champs du produit', () => {
    const product = { id: 7, title: 'Parfum', price: 12.5, reviews: [review] } as unknown as Product
    expect(toPublicProduct(product)).toEqual({
      id: 7,
      title: 'Parfum',
      price: 12.5,
      reviews: [toPublicReview(review)],
    })
  })

  it('remplace un champ reviews absent par une liste vide', () => {
    const product = { id: 1, title: 'Sans avis' } as unknown as Product
    expect(toPublicProduct(product).reviews).toEqual([])
  })
})

describe('tri et filtre sur des avis enrichis (clé de liste)', () => {
  it('gardent le type et les champs ajoutés par le composant', () => {
    const keyed = reviews.map(toPublicReview).map((item, index) => ({ ...item, key: `k${index}` }))
    const result = sortReviews(filterReviews(keyed, [5]), 'note_asc')
    expect(result.length).toBe(19)
    expect(result.every((item) => item.rating === 5 && item.key.startsWith('k'))).toBe(true)
  })
})
