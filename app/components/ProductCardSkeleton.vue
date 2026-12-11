<template>
  <div class="skeleton card" aria-hidden="true">
    <div class="skeleton__image" />
    <div class="skeleton__line" />
    <div class="skeleton__line skeleton__line--short" />
  </div>
</template>

<style scoped>
.skeleton {
  padding-bottom: 16px;
  overflow: hidden;
}

.skeleton__image,
.skeleton__line {
  background: linear-gradient(
    100deg,
    var(--color-surface-muted) 30%,
    var(--color-accent-soft) 50%,
    var(--color-surface-muted) 70%
  );
  background-size: 250% 100%;
  animation: shimmer 1.6s ease-in-out infinite;
}

.skeleton__image {
  aspect-ratio: 1;
}

.skeleton__line {
  height: 14px;
  margin: 14px 16px 0;
  border-radius: 999px;
}

.skeleton__line--short {
  width: 40%;
}

@keyframes shimmer {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: -100% 0;
  }
}
</style>
