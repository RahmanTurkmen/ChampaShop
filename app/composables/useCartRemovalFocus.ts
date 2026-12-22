import type { Ref } from 'vue'
import { useCartStore } from '~/stores/cart'
import { focusAfterRemoval } from '~/utils/cart'

/**
 * Garde le focus quand une ligne du panier disparaît (« Supprimer », « − » à 1, « Vider le panier ») :
 * le bouton activé disparaît avec la ligne et le focus tomberait sur <body>, ce qui renverrait
 * l'utilisateur du clavier en haut de la page. On le place sur le lien du produit de la ligne qui
 * prend sa place (pas sur son bouton « Supprimer » : un second appui sur Entrée ne doit rien
 * supprimer), sinon sur le titre de la page.
 *
 * Le focus n'est déplacé que s'il a été perdu : une ligne retirée par un autre moyen (fusion à la
 * connexion, autre onglet) ne vole pas le focus de l'utilisateur.
 *
 * @param list liste `<ul>` des lignes (enfants directs `<li>`)
 * @param heading titre de la page, avec `tabindex="-1"`
 */
export function useCartRemovalFocus(
  list: Ref<HTMLElement | null>,
  heading: Ref<HTMLElement | null>,
): void {
  const cart = useCartStore()

  watch(
    // Les <li> sont construits depuis `displayLines` (lignes dont le produit est chargé) et non
    // depuis `lines` : l'index calculé doit correspondre aux <li> affichés.
    () => cart.displayLines.map((line) => line.product.id),
    (after, before) => {
      const target = focusAfterRemoval(before, after)
      if (!target || !focusWasLost()) return
      if (target.kind === 'heading') {
        heading.value?.focus()
        return
      }
      const line = list.value?.querySelectorAll<HTMLElement>(':scope > li')[target.index]
      const link = line?.querySelector<HTMLElement>('a[href]')
      ;(link ?? heading.value)?.focus()
    },
    // Après la mise à jour du DOM : la ligne retirée n'est plus là, la suivante a pris sa place
    { flush: 'post' },
  )
}

function focusWasLost(): boolean {
  const active = document.activeElement
  return active === null || active === document.body
}
