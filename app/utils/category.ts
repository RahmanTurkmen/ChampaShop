/**
 * Libellé lisible d'une catégorie DummyJSON à partir de son slug :
 * « home-decoration » → « Home Decoration » (même rendu que le filtre du catalogue).
 */
export function categoryLabel(slug: string): string {
  return slug
    .split('-')
    .filter((word) => word !== '')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
