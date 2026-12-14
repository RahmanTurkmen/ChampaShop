<script setup lang="ts">
import { ratingBars, type RatingBar } from '~/utils/reviews'

/**
 * Histogramme de répartition des notes (F8c), en SVG écrit à la main. Aucune logique métier :
 * la répartition vient de `computeRatingDistribution` et le filtre de l'URL (`selected`).
 * Chaque barre est un vrai `<button>` (focus clavier, Entrée et Espace) qui émet `toggle`.
 */
const props = defineProps<{
  distribution: Record<1 | 2 | 3 | 4 | 5, { count: number; percent: number }>
  selected: number[]
}>()

const emit = defineEmits<{
  toggle: [rating: number]
}>()

const bars = computed<RatingBar[]>(() => ratingBars(props.distribution, props.selected))

/**
 * Identifiants uniques par instance : deux histogrammes sur la même page n'auront jamais le même
 * `id`. `useId()` donne la même valeur au rendu serveur et à l'hydratation (pas d'avertissement).
 */
const uid = useId()
const titleId = `${uid}-title`
const helpId = `${uid}-help`
</script>

<template>
  <div class="histogram">
    <p :id="titleId" class="histogram__title">Répartition des notes</p>
    <p :id="helpId" class="histogram__help muted">Cliquez sur une note pour filtrer les avis.</p>
    <ul class="histogram__list" :aria-labelledby="titleId" :aria-describedby="helpId">
      <li v-for="bar in bars" :key="bar.rating">
        <!-- Nom accessible lu par NVDA : « 5 étoiles : 19 avis, 37 %, bouton bascule, enfoncé » -->
        <button
          type="button"
          class="histogram__button"
          :aria-pressed="bar.selected"
          @click="emit('toggle', bar.rating)"
        >
          <span class="histogram__check" aria-hidden="true">{{ bar.selected ? '✓' : '' }}</span>
          <span class="histogram__label">{{ bar.label }}</span>
          <span class="sr-only"> : </span>
          <!--
            viewBox de 100 unités de large : la largeur de la barre est directement le pourcentage.
            preserveAspectRatio="none" étire le dessin sur toute la largeur disponible (responsive)
            sans changer sa hauteur ; le texte reste en HTML, donc lisible à toutes les tailles.
          -->
          <svg
            class="histogram__bar"
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <rect class="histogram__track" x="0" y="0" width="100" height="10" />
            <rect class="histogram__fill" x="0" y="0" :width="bar.percent" height="10" />
          </svg>
          <span class="histogram__values">{{ bar.values }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.histogram {
  flex: 1 1 320px;
  min-width: 0;
}

.histogram__title {
  margin: 0;
  font-weight: 600;
  font-size: 0.9rem;
}

.histogram__help {
  margin: 0 0 8px;
  font-size: 0.85rem;
}

.histogram__list {
  display: grid;
  gap: 4px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.histogram__button {
  display: grid;
  grid-template-columns: 1.2em 5.5em minmax(60px, 1fr) 7.5em;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 4px 8px;
  border: 2px solid transparent;
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.histogram__button:hover {
  background: var(--color-surface-muted);
}

/* Sélection visible sans la couleur : bordure, coche et libellé en gras */
.histogram__button[aria-pressed='true'] {
  border-color: var(--color-primary);
}

.histogram__button[aria-pressed='true'] .histogram__label {
  font-weight: 700;
}

.histogram__check {
  color: var(--color-primary);
  font-weight: 700;
  text-align: center;
}

.histogram__bar {
  display: block;
  width: 100%;
  height: 12px;
}

.histogram__track {
  fill: var(--color-surface-muted);
  stroke: var(--color-border);
  stroke-width: 1px;
  vector-effect: non-scaling-stroke;
}

.histogram__fill {
  fill: var(--color-primary);
}

.histogram__values {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

@media (max-width: 480px) {
  .histogram__button {
    grid-template-columns: 1.2em 5em minmax(40px, 1fr) 6.5em;
    gap: 6px;
    padding: 4px;
  }

  .histogram__values {
    font-size: 0.85rem;
  }
}
</style>
