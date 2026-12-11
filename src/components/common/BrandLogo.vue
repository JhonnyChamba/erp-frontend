<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md'
  }>(),
  {
    size: 'md',
  }
)
</script>

<template>
  <div class="deskounta-brand" :class="`is-${size}`">
    <svg
      class="deskounta-brand-mark"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" class="brand-mark-bg" />
      <path
        d="M11 9H21.5C27.299 9 31 12.9 31 20C31 27.1 27.299 31 21.5 31H11V9Z"
        class="brand-mark-main"
      />
      <path
        d="M11 9H20.5C24.5 9 27.5 11.4 28.8 15.5L17.5 22.5L11 19V9Z"
        class="brand-mark-highlight"
      />
      <path
        d="M15.5 14.5H20.8C23.5 14.5 25.3 16.6 25.3 20C25.3 23.4 23.5 25.5 20.8 25.5H15.5V14.5Z"
        class="brand-mark-cutout"
      />
    </svg>

    <div class="deskounta-brand-text">
      <span class="deskounta-brand-wordmark">
        <span class="wordmark-desk">Desk</span><span class="wordmark-ounta">ounta</span>
      </span>
      <span class="deskounta-brand-tagline">ENTERPRISE ERP</span>
    </div>
  </div>
</template>

<style scoped>
.deskounta-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  user-select: none;
}

.deskounta-brand-mark {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
}

.is-sm .deskounta-brand-mark {
  width: 32px;
  height: 32px;
}

.brand-mark-bg {
  fill: var(--color-primary-soft);
}

.brand-mark-main {
  fill: var(--color-primary);
}

.brand-mark-highlight {
  fill: var(--color-primary-hover);
  opacity: 0.88;
}

.brand-mark-cutout {
  fill: var(--bg-surface);
}

.deskounta-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.deskounta-brand-wordmark {
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.is-sm .deskounta-brand-wordmark {
  font-size: 1.125rem;
}

.wordmark-desk {
  color: var(--text-primary);
}

.wordmark-ounta {
  color: var(--color-primary);
}

:global([data-theme="dark"]) .wordmark-desk,
:global([data-bs-theme="dark"]) .wordmark-desk {
  color: #ffffff;
}

:global([data-theme="dark"]) .wordmark-ounta,
:global([data-bs-theme="dark"]) .wordmark-ounta {
  color: #3b82f6;
}

.deskounta-brand-tagline {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--text-secondary);
  margin-top: 2px;
}
</style>
