/**
 * Libellé lisible d'une catégorie DummyJSON à partir de son slug :
 * « home-decoration » → « Home Decoration » (même rendu que le filtre du catalogue).
 *
 * Choix : on reconstruit le libellé depuis le slug plutôt que de lire le `name` de
 * `/products/categories`, car le panier ne garde que le slug dans le cookie (limite de 4 Ko) et
 * un appel API de plus par ligne serait disproportionné. Limite connue : pour les 24 catégories
 * actuelles de DummyJSON le résultat est identique, mais une future catégorie dont le nom n'est
 * pas « le slug en Title Case » s'afficherait différemment du filtre.
 */
export function categoryLabel(slug: string): string {
  return slug
    .split('-')
    .filter((word) => word !== '')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
