import { describe, expect, it } from 'vitest'
import { formatRating, roundRating } from '../../app/utils/rating'

describe('formatRating', () => {
  it('utilise la virgule française et une décimale', () => {
    expect(formatRating(2.6)).toBe('2,6')
    expect(formatRating(2.64)).toBe('2,6')
    expect(formatRating(4.55)).toBe('4,6')
  })

  it('n\'ajoute pas de décimale à une note entière (comme RatingStars)', () => {
    expect(formatRating(4)).toBe('4')
    expect(formatRating(3.96)).toBe('4')
  })
})

describe('roundRating', () => {
  it('arrondit à une décimale', () => {
    expect(roundRating(2.64)).toBe(2.6)
  })
})
