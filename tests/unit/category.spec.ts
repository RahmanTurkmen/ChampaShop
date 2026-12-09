import { describe, expect, it } from 'vitest'
import { categoryLabel } from '../../app/utils/category'

describe('categoryLabel', () => {
  it('transforme le slug technique en libellé lisible, comme dans le filtre du catalogue', () => {
    expect(categoryLabel('beauty')).toBe('Beauty')
    expect(categoryLabel('home-decoration')).toBe('Home Decoration')
    expect(categoryLabel('kitchen-accessories')).toBe('Kitchen Accessories')
  })

  it('gère les cas limites sans planter', () => {
    expect(categoryLabel('')).toBe('')
    expect(categoryLabel('--')).toBe('')
    expect(categoryLabel('mens--shirts')).toBe('Mens Shirts')
  })
})
