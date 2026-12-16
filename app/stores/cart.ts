import type { ComputedRef, Ref } from 'vue'
import {
  accountCartLines,
  checkQuantity,
  countItems,
  parseCartCookie,
  prepareLoginMerge,
  productIdsToLoad,
  toPromotionLines,
  upsertLine,
  type CartProduct,
  type CookieCartLine,
} from '~/utils/cart'
import { getHttpStatus } from '~/utils/http'
import { computeCart, type CartSummary } from '~/utils/promotions'

const CART_COOKIE = 'champashop_cart'
const PROMO_COOKIE = 'champashop_promo'
const THIRTY_DAYS = 60 * 60 * 24 * 30

export interface CartDisplayLine {
  product: CartProduct
  quantity: number
}

/** Résultat de la fusion à la connexion, annoncé par le layout (F9b) */
export interface MergeNotice {
  message: string
  error: boolean
}

const MERGE_FAILED_MESSAGE =
  "Le panier de votre compte n'a pas pu être récupéré : votre panier actuel est conservé."

export interface CartStore {
  lines: ComputedRef<CookieCartLine[]>
  products: Ref<Record<number, CartProduct>>
  promoCode: Ref<string>
  notice: Ref<string | null>
  mergeNotice: Ref<MergeNotice | null>
  itemCount: ComputedRef<number>
  displayLines: ComputedRef<CartDisplayLine[]>
  summary: ComputedRef<CartSummary>
  quantityOf: (productId: number) => number
  add: (product: CartProduct, quantity?: number) => boolean
  setQuantity: (productId: number, quantity: number) => void
  remove: (productId: number) => void
  clear: () => void
  applyPromoCode: (code: string) => void
  loadProducts: () => Promise<void>
  updateProducts: (fresh: CartProduct[]) => void
  mergeAccountCart: (userId: number) => Promise<void>
  dismissMergeNotice: () => void
}

/**
 * Store du panier (F3).
 * - Persistance : cookie (lu dès le rendu serveur, donc pas de panier vide au rechargement).
 * - Le calcul des prix est délégué au moteur de promotions (fonction pure).
 */
export const useCartStore = defineStore('cart', (): CartStore => {
  const api = useProductsApi()
  const cookie = useCookie<unknown>(CART_COOKIE, {
    default: () => [],
    maxAge: THIRTY_DAYS,
    sameSite: 'lax',
  })
  const promoCode = useCookie<string>(PROMO_COOKIE, {
    default: () => '',
    maxAge: THIRTY_DAYS,
    sameSite: 'lax',
  })

  /** Détails produits (non persistés : rechargés depuis l'API) */
  const products = ref<Record<number, CartProduct>>({})
  /** Dernier message à afficher à l'utilisateur (ex. : stock insuffisant) */
  const notice = ref<string | null>(null)
  /** Message de la fusion à la connexion (F9b) */
  const mergeNotice = ref<MergeNotice | null>(null)

  const lines = computed<CookieCartLine[]>(() => parseCartCookie(cookie.value))
  const itemCount = computed<number>(() => countItems(lines.value))

  const displayLines = computed<CartDisplayLine[]>(() =>
    lines.value.flatMap((line) => {
      const product = products.value[line.id]
      return product ? [{ product, quantity: line.qty }] : []
    }),
  )

  const summary = computed<CartSummary>(() =>
    computeCart(toPromotionLines(lines.value, products.value), promoCode.value),
  )

  function saveLines(next: CookieCartLine[]): void {
    cookie.value = next
    // Panier devenu vide (article par article ou via « Vider ») : on oublie aussi le code promo,
    // sinon il se réappliquerait en silence au prochain ajout.
    if (next.length === 0) {
      promoCode.value = ''
    }
  }

  function quantityOf(productId: number): number {
    return lines.value.find((line) => line.id === productId)?.qty ?? 0
  }

  /** Ajoute `quantity` exemplaires. Renvoie false si le stock empêche l'ajout complet. */
  function add(product: CartProduct, quantity = 1): boolean {
    // On ne garde que les champs utiles (le produit complet alourdirait l'état envoyé au navigateur)
    const { id, title, price, category, stock, thumbnail } = product
    products.value = { ...products.value, [id]: { id, title, price, category, stock, thumbnail } }
    const check = checkQuantity(quantityOf(product.id) + quantity, product.stock, product.title)
    saveLines(upsertLine(lines.value, product.id, check.quantity))
    notice.value = check.ok ? `« ${product.title} » a été ajouté au panier.` : check.message
    return check.ok
  }

  function setQuantity(productId: number, quantity: number): void {
    const product = products.value[productId]
    if (!product) return
    if (quantity <= 0) {
      remove(productId)
      return
    }
    const check = checkQuantity(quantity, product.stock, product.title)
    saveLines(upsertLine(lines.value, productId, check.quantity))
    notice.value = check.ok ? null : check.message
  }

  function remove(productId: number): void {
    const title = products.value[productId]?.title
    saveLines(upsertLine(lines.value, productId, 0))
    notice.value = title ? `« ${title} » a été retiré du panier.` : null
  }

  function clear(): void {
    saveLines([])
    promoCode.value = ''
    notice.value = null
  }

  function applyPromoCode(code: string): void {
    promoCode.value = code.trim()
  }

  /** Charge les détails des produits du cookie qui ne sont pas encore connus */
  async function loadProducts(): Promise<void> {
    const missing = lines.value.filter((line) => !products.value[line.id])
    const loaded = await Promise.allSettled(missing.map((line) => api.getCartProduct(line.id)))

    const next = { ...products.value }
    loaded.forEach((result, index) => {
      const line = missing[index]
      if (result.status === 'fulfilled') {
        next[result.value.id] = result.value
      } else if (line && getHttpStatus(result.reason) === 404) {
        // Produit supprimé de l'API : on le retire du panier
        saveLines(upsertLine(lines.value, line.id, 0))
      }
    })
    products.value = next
  }

  /** Remplace les données connues (stock compris) par des produits fraîchement rechargés */
  function updateProducts(fresh: CartProduct[]): void {
    const next = { ...products.value }
    for (const product of fresh) next[product.id] = product
    products.value = next
  }

  /**
   * Fusionne le panier du compte dans celui du visiteur (F9b). Appelée par la page de connexion,
   * dans le navigateur, juste après une connexion réussie : un rechargement de page ne refusionne
   * donc pas, et Playwright peut simuler le panier du compte avec `page.route()`.
   * Ne lève jamais d'erreur : en cas d'échec, le panier du visiteur reste tel quel, un message
   * d'erreur est annoncé et la connexion reste réussie.
   */
  async function mergeAccountCart(userId: number): Promise<void> {
    mergeNotice.value = null
    const guest = lines.value
    try {
      const account = accountCartLines(await api.getUserCart(userId))
      // Compte sans panier : rien ne change, aucun message
      if (account.length === 0) return

      // Les paniers DummyJSON n'ont ni catégorie ni stock : on les charge (en parallèle)
      const ids = productIdsToLoad(guest, account, products.value)
      const results = await Promise.allSettled(ids.map((id) => api.getCartProduct(id)))
      const next = { ...products.value }
      const missingIds = new Set<number>()
      results.forEach((result, index) => {
        const id = ids[index]
        if (id === undefined) return
        if (result.status === 'fulfilled') next[id] = result.value
        else if (getHttpStatus(result.reason) === 404) missingIds.add(id)
      })
      products.value = next

      const merge = prepareLoginMerge(guest, account, next, missingIds)
      if (!merge) {
        mergeNotice.value = { message: MERGE_FAILED_MESSAGE, error: true }
        return
      }
      saveLines(merge.lines)
      mergeNotice.value = merge.summary.message
        ? { message: merge.summary.message, error: false }
        : null
    } catch (error) {
      // Utilisateur inconnu de /carts/user (404) : comme un compte sans panier
      if (getHttpStatus(error) === 404) return
      mergeNotice.value = { message: MERGE_FAILED_MESSAGE, error: true }
    }
  }

  function dismissMergeNotice(): void {
    mergeNotice.value = null
  }

  return {
    lines,
    products,
    promoCode,
    notice,
    mergeNotice,
    itemCount,
    displayLines,
    summary,
    quantityOf,
    add,
    setQuantity,
    remove,
    clear,
    applyPromoCode,
    loadProducts,
    updateProducts,
    mergeAccountCart,
    dismissMergeNotice,
  }
})
