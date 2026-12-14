<script setup lang="ts">
import type { PublicReview } from '~/types/dummyjson'
import {
  REVIEW_SORTS,
  REVIEW_SORT_LABELS,
  averageRating,
  computeRatingDistribution,
  filterReviews,
  formatReviewDate,
  isRating,
  isReviewSort,
  sortReviews,
  toggleRating,
  type RatingDistribution,
  type ReviewQuery,
} from '~/utils/reviews'

/**
 * Section « Avis clients » (F8b). Le composant n'a pas d'état propre : le tri et le filtre
 * viennent de l'URL (`query`, lue par la page) et chaque changement est renvoyé à la page
 * (`update`), qui réécrit l'URL. Tri et filtre se font sur les avis déjà chargés : aucun appel réseau.
 */
const props = defineProps<{
  reviews: readonly PublicReview[]
  query: ReviewQuery
}>()

const emit = defineEmits<{
  update: [query: ReviewQuery]
}>()

type KeyedReview = PublicReview & { key: string }

/**
 * Clé de liste sans e-mail (RGPD) : position d'origine + date + nom. La position vient de la
 * liste reçue, avant tri : un avis garde la même clé quel que soit le tri choisi.
 */
const keyedReviews = computed<KeyedReview[]>(() =>
  props.reviews.map((review, index) => ({
    ...review,
    key: `${index}-${review.date}-${review.reviewerName}`,
  })),
)

const visibleReviews = computed<KeyedReview[]>(() =>
  sortReviews(filterReviews(keyedReviews.value, props.query.ratings), props.query.sort),
)

const average = computed<number>(() => averageRating(props.reviews))
const distribution = computed<RatingDistribution>(() => computeRatingDistribution(props.reviews))
const isFiltered = computed<boolean>(() => props.query.ratings.length > 0)

/** Identifiants uniques par instance (`useId()` : même valeur côté serveur et après hydratation) */
const uid = useId()
const titleId = `${uid}-title`
const sortId = `${uid}-sort`

function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? 's' : ''}`
}

/** Annoncé par les lecteurs d'écran (région `aria-live`) quand le filtre change */
const filterStatus = computed<string>(() => {
  if (!isFiltered.value) return ''
  const shown = visibleReviews.value.length
  if (shown === 0) {
    return props.query.ratings.length > 1
      ? 'Aucun avis avec ces notes.'
      : 'Aucun avis avec cette note.'
  }
  return `${plural(shown, 'avis affiché')} sur ${props.reviews.length}.`
})

function onSortChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  if (isReviewSort(value)) emit('update', { ...props.query, sort: value })
}

/** Clic sur une barre de l'histogramme : même état que l'URL (`avis_notes`) */
function onRatingToggle(rating: number): void {
  if (!isRating(rating)) return
  emit('update', { ...props.query, ratings: toggleRating(props.query.ratings, rating) })
}

function resetFilter(): void {
  emit('update', { ...props.query, ratings: [] })
}
</script>

<template>
  <section class="reviews" :aria-labelledby="titleId">
    <h2 :id="titleId">Avis clients</h2>

    <p v-if="reviews.length === 0" class="muted">Aucun avis pour le moment.</p>

    <template v-else>
      <p class="reviews__summary">
        <RatingStars :rating="average" />
        <span class="muted">· {{ reviews.length }} avis</span>
      </p>

      <div class="reviews__controls card">
        <!-- Le filtre par note passe par les barres de l'histogramme (boutons aria-pressed) -->
        <ReviewHistogram
          :distribution="distribution"
          :selected="query.ratings"
          @toggle="onRatingToggle"
        />

        <div class="reviews__actions">
          <div class="field">
            <label :for="sortId">Trier les avis</label>
            <select :id="sortId" class="select" :value="query.sort" @change="onSortChange">
              <!-- `selected` : le tri d'un lien partagé est déjà affiché dans le HTML serveur -->
              <option
                v-for="sort in REVIEW_SORTS"
                :key="sort"
                :value="sort"
                :selected="sort === query.sort"
              >
                {{ REVIEW_SORT_LABELS[sort] }}
              </option>
            </select>
          </div>

          <!-- Jamais désactivé : un bouton qui se désactive sous le focus clavier ferait perdre le focus -->
          <button type="button" class="btn btn--secondary" @click="resetFilter">
            Réinitialiser le filtre
          </button>
        </div>
      </div>

      <p class="reviews__status" role="status" aria-live="polite">{{ filterStatus }}</p>

      <ul v-if="visibleReviews.length > 0" class="reviews__list">
        <li v-for="review in visibleReviews" :key="review.key" class="card review">
          <RatingStars :rating="review.rating" />
          <p class="review__comment">{{ review.comment }}</p>
          <p class="review__meta muted">
            <span>{{ review.reviewerName }}</span>
            <time :datetime="review.date">{{ formatReviewDate(review.date) }}</time>
          </p>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.reviews {
  margin-top: 48px;
}

.reviews__summary {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.1rem;
}

.reviews__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px 32px;
  padding: 16px;
}

.reviews__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

.reviews__status {
  min-height: 1.5em;
  font-weight: 600;
}

.reviews__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  list-style: none;
  padding: 0;
}

.review {
  padding: 16px;
}

.review__comment {
  margin: 8px 0;
}

.review__meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
  margin: 0;
  font-size: 0.9rem;
}
</style>
