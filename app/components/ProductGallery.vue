<script setup lang="ts">
const props = defineProps<{
  images: string[]
  title: string
}>()

const selectedIndex = ref<number>(0)
const selectedImage = computed<string>(() => props.images[selectedIndex.value] ?? props.images[0] ?? '')

/** Zoom : un clic (ou Entrée) agrandit l'image, le pointeur déplace le point de vue. */
const zoomed = ref<boolean>(false)
const origin = ref<string>('50% 50%')

function onMove(event: PointerEvent): void {
  if (!zoomed.value) return
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = ((event.clientX - box.left) / box.width) * 100
  const y = ((event.clientY - box.top) / box.height) * 100
  origin.value = `${x.toFixed(1)}% ${y.toFixed(1)}%`
}

function select(index: number): void {
  selectedIndex.value = index
  zoomed.value = false
  origin.value = '50% 50%'
}
</script>

<template>
  <div class="gallery">
    <button
      type="button"
      :class="['gallery__main', { 'gallery__main--zoomed': zoomed }]"
      :aria-pressed="zoomed"
      aria-label="Agrandir l'image"
      @click="zoomed = !zoomed"
      @pointermove="onMove"
      @pointerleave="origin = '50% 50%'"
    >
      <img
        :key="selectedImage"
        :src="selectedImage"
        :alt="`${title}, image ${selectedIndex + 1} sur ${images.length}`"
        width="600"
        height="600"
        :style="{ transformOrigin: origin }"
      >
      <span class="gallery__hint" aria-hidden="true">{{ zoomed ? 'Réduire' : 'Agrandir' }}</span>
    </button>

    <ul v-if="images.length > 1" class="gallery__thumbs" aria-label="Choisir une image">
      <li v-for="(image, index) in images" :key="image">
        <button
          type="button"
          class="gallery__thumb"
          :aria-pressed="index === selectedIndex"
          :aria-label="`Afficher l'image ${index + 1}`"
          @click="select(index)"
        >
          <img :src="image" alt="" width="80" height="80" loading="lazy" >
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.gallery {
  display: grid;
  gap: 12px;
}

.gallery__main {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
  cursor: zoom-in;
}

.gallery__main--zoomed {
  cursor: zoom-out;
}

.gallery__main img {
  width: 100%;
  height: 100%;
  padding: 6%;
  object-fit: contain;
  transition: transform 0.35s var(--ease-out);
  animation: gallery-in 0.45s var(--ease-out);
}

.gallery__main--zoomed img {
  transform: scale(2.2);
  transition-duration: 0.12s;
}

@keyframes gallery-in {
  from {
    opacity: 0;
  }
}

.gallery__hint {
  position: absolute;
  right: 0;
  bottom: 0;
  padding: 6px 12px;
  background: var(--color-text);
  color: var(--color-bg);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.gallery__thumbs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(64px, 72px));
  gap: 8px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.gallery__thumb {
  width: 100%;
  aspect-ratio: 1;
  padding: 4px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface-muted);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-out);
}

.gallery__thumb:hover {
  transform: translateY(-2px);
  border-color: var(--color-text);
}

.gallery__thumb[aria-pressed='true'] {
  border-color: var(--color-text);
  box-shadow: 0 2px 0 var(--color-accent);
}

.gallery__thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
