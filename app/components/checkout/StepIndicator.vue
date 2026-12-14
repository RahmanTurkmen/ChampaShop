<script setup lang="ts">
import { CHECKOUT_STEPS, stepStatus, type CheckoutStepId } from '~/utils/checkout'

defineProps<{ current: CheckoutStepId }>()

// Pas de texte pour l'étape en cours : `aria-current="step"` la fait déjà annoncer (« étape actuelle »)
const STATUS_TEXT = { done: 'terminée', upcoming: 'à venir' } as const
</script>

<template>
  <nav aria-label="Étapes de la commande">
    <ol class="steps">
      <li
        v-for="step in CHECKOUT_STEPS"
        :key="step.id"
        class="steps__item"
        :class="`steps__item--${stepStatus(step.id, current)}`"
        :aria-current="step.id === current ? 'step' : undefined"
      >
        <span class="steps__num" aria-hidden="true">{{
          stepStatus(step.id, current) === 'done' ? '✓' : step.id
        }}</span>
        <span class="steps__label">{{ step.label }}</span>
        <span v-if="step.id !== current" class="sr-only">
          ({{ STATUS_TEXT[stepStatus(step.id, current) as 'done' | 'upcoming'] }})
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  list-style: none;
  padding: 0;
  margin: 0 0 24px;
}

.steps__item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.steps__num {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid currentColor;
  font-weight: 700;
  font-size: 0.85rem;
}

/* Trois états distingués par la forme et le trait, pas seulement par la couleur */
.steps__item--done .steps__num {
  color: var(--color-surface);
  background: var(--color-text);
  border-color: var(--color-text);
}
.steps__item--current .steps__label {
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.steps__item--upcoming {
  opacity: 0.75;
}
.steps__item--upcoming .steps__num {
  border-style: dashed;
}
</style>
