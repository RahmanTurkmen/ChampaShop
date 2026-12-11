<script setup lang="ts">
const props = defineProps<{ rating: number }>()

const rounded = computed<number>(() => Math.round(props.rating * 10) / 10)
const percent = computed<number>(() => Math.min(100, Math.max(0, (props.rating / 5) * 100)))
</script>

<template>
  <span class="rating">
    <span aria-hidden="true" class="rating__stars" :style="{ '--fill': `${percent}%` }">★★★★★</span>
    <span class="rating__value">{{ rounded.toLocaleString('fr-FR') }}/5</span>
    <span class="sr-only">Note : {{ rounded.toLocaleString('fr-FR') }} sur 5</span>
  </span>
</template>

<style scoped>
.rating {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
}

/* Les étoiles sont remplies à hauteur exacte de la note (4,3 → 86 %) */
.rating__stars {
  font-size: 1.05rem;
  letter-spacing: 2px;
  line-height: 1;
  background: linear-gradient(
    90deg,
    var(--color-star) var(--fill),
    var(--color-border) var(--fill)
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}

.rating__value {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
