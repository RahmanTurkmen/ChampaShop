/**
 * Types des réponses de l'API DummyJSON (https://dummyjson.com/docs).
 * Écrits à partir des réponses réelles de /products, /products/categories et /auth.
 */

export interface Review {
  rating: number
  comment: string
  date: string
  reviewerName: string
  reviewerEmail: string
}

export interface Dimensions {
  width: number
  height: number
  depth: number
}

export interface ProductMeta {
  createdAt: string
  updatedAt: string
  barcode: string
  qrCode: string
}

export interface Product {
  id: number
  title: string
  description: string
  category: string
  price: number
  discountPercentage: number
  rating: number
  stock: number
  tags: string[]
  /** Absent pour certains produits (ex. : épicerie) */
  brand?: string
  sku: string
  weight: number
  dimensions: Dimensions
  warrantyInformation: string
  shippingInformation: string
  availabilityStatus: string
  reviews: Review[]
  returnPolicy: string
  minimumOrderQuantity: number
  meta: ProductMeta
  images: string[]
  thumbnail: string
}

/**
 * Avis sans l'adresse e-mail de son auteur (RGPD). L'e-mail est retiré dès la réception
 * (`toPublicReview` dans `utils/reviews.ts`) : il n'arrive jamais jusqu'au HTML ni au JSON
 * `__NUXT_DATA__` envoyé au navigateur.
 */
export type PublicReview = Omit<Review, 'reviewerEmail'>

/** Produit renvoyé par `useProductsApi().getProduct` : ses avis sont des `PublicReview`. */
export type PublicProduct = Omit<Product, 'reviews'> & { reviews: PublicReview[] }

/** Champs demandés via `select` pour les cartes du catalogue (payload réduit). */
export const PRODUCT_SUMMARY_FIELDS = [
  'title',
  'price',
  'rating',
  'discountPercentage',
  'thumbnail',
  'category',
  'stock',
] as const

export type ProductSummary = Pick<Product, 'id' | (typeof PRODUCT_SUMMARY_FIELDS)[number]>

/** Champs demandés via `select` pour les miniatures de la barre de comparaison. */
export const COMPARE_THUMBNAIL_FIELDS = ['title', 'thumbnail'] as const

export type CompareThumbnail = Pick<Product, 'id' | (typeof COMPARE_THUMBNAIL_FIELDS)[number]>

/** Champs demandés via `select` pour les cartes « vus récemment » (titre, prix, miniature). */
export const RECENTLY_VIEWED_FIELDS = ['title', 'price', 'thumbnail'] as const

export type RecentlyViewedProduct = Pick<Product, 'id' | (typeof RECENTLY_VIEWED_FIELDS)[number]>

/** Réponse paginée de /products, /products/search et /products/category/:slug */
export interface ProductsResponse<T = Product> {
  products: T[]
  total: number
  skip: number
  limit: number
}

/**
 * Produit d'un panier DummyJSON. Ni catégorie ni stock : ils sont rechargés depuis
 * /products/{id} avant la fusion (F9b).
 */
export interface ApiCartProduct {
  id: number
  title: string
  price: number
  quantity: number
  total: number
  discountPercentage: number
  discountedTotal: number
  thumbnail: string
}

/** Panier DummyJSON */
export interface ApiCart {
  id: number
  products: ApiCartProduct[]
  total: number
  discountedTotal: number
  userId: number
  totalProducts: number
  totalQuantity: number
}

/** Réponse de GET /carts/user/{id} : `carts: []` si le compte n'a pas de panier */
export interface UserCartsResponse {
  carts: ApiCart[]
  total: number
  skip: number
  limit: number
}

/** Réponse de POST /carts/add : DummyJSON simule la commande, rien n'est enregistré */
export interface CreatedCart {
  id: number
  userId: number
  totalProducts: number
  totalQuantity: number
}

/** Élément de GET /products/categories */
export interface Category {
  slug: string
  name: string
  url: string
}

/** Adresse d'un utilisateur DummyJSON (champs utilisés pour pré-remplir les coordonnées) */
export interface UserAddress {
  address: string
  city: string
  postalCode: string
}

/** Utilisateur renvoyé par GET /auth/me (champs utilisés par l'application) */
export interface User {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  image: string
  phone?: string
  age?: number
  address?: UserAddress
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

/** Réponse de POST /auth/login */
export type LoginResponse = Omit<User, 'phone' | 'age'> & AuthTokens

export interface LoginPayload {
  username: string
  password: string
  expiresInMins?: number
}
