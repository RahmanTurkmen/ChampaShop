import { describe, expect, it } from 'vitest'
import type { Review } from '../../app/types/dummyjson'
import { computeRatingDistribution, ratingBars } from '../../app/utils/reviews'
import fixture from '../fixtures/reviews.json'

const reviews: Review[] = fixture
const NBSP = ' '

describe('ratingBars', () => {
  it('donne 5 barres, de 5 étoiles à 1', () => {
    const bars = ratingBars(computeRatingDistribution(reviews), [])
    expect(bars.map((bar) => bar.rating)).toEqual([5, 4, 3, 2, 1])
    expect(bars.map((bar) => bar.label)).toEqual([
      '5 étoiles',
      '4 étoiles',
      '3 étoiles',
      '2 étoiles',
      '1 étoile',
    ])
  })

  it('écrit le nombre et le pourcentage en texte (jeu de 52 avis)', () => {
    const bars = ratingBars(computeRatingDistribution(reviews), [])
    expect(bars.map((bar) => bar.values)).toEqual([
      `19 avis, 37${NBSP}%`,
      `12 avis, 23${NBSP}%`,
      `9 avis, 17${NBSP}%`,
      `7 avis, 13${NBSP}%`,
      `5 avis, 10${NBSP}%`,
    ])
  })

  it('les pourcentages affichés totalisent 100', () => {
    const bars = ratingBars(computeRatingDistribution(reviews), [])
    expect(bars.reduce((sum, bar) => sum + bar.percent, 0)).toBe(100)
  })

  it('garde une barre à 0 avis, avec son texte', () => {
    const bars = ratingBars(computeRatingDistribution(reviews.filter((r) => r.rating !== 3)), [])
    expect(bars.find((bar) => bar.rating === 3)).toMatchObject({
      count: 0,
      percent: 0,
      values: `0 avis, 0${NBSP}%`,
    })
  })

  it('liste vide : 5 barres à 0 avis, sans NaN', () => {
    const bars = ratingBars(computeRatingDistribution([]), [])
    expect(bars).toHaveLength(5)
    expect(bars.every((bar) => bar.count === 0 && bar.percent === 0)).toBe(true)
  })

  it('marque les notes du filtre comme sélectionnées et ignore les notes invalides', () => {
    const bars = ratingBars(computeRatingDistribution(reviews), [4, 1, 9, 2.5, 4])
    expect(bars.filter((bar) => bar.selected).map((bar) => bar.rating)).toEqual([4, 1])
  })
})
