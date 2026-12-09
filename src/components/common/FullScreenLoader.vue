<template>
  <Transition name="fade-loader">
    <div
      v-if="loadingStore.isLoading"
      class="fullscreen-loader-overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div class="fullscreen-loader-card">
        <!-- Logo / Icono Animado -->
        <div class="loader-icon-wrapper mb-3">
          <img
            src="/controller/images/logos/loader.svg"
            alt="Cargando..."
            width="68"
            height="68"
            class="loader-svg-anim"
          />
        </div>

        <!-- Puntos Pulsantes Estilo Spike -->
        <div class="d-flex align-items-center justify-content-center gap-2 mb-3">
          <span class="spinner-grow spinner-grow-sm text-primary" role="status"></span>
          <span class="spinner-grow spinner-grow-sm text-info" style="animation-delay: 0.15s;" role="status"></span>
          <span class="spinner-grow spinner-grow-sm text-warning" style="animation-delay: 0.3s;" role="status"></span>
        </div>

        <!-- Texto Informativo -->
        <div class="loader-title fw-bold fs-4 text-center">
          {{ loadingStore.message || 'Cargando información...' }}
        </div>
        <div class="loader-subtitle text-muted fs-2 text-center mt-1">
          Por favor espera un momento...
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useLoadingStore } from '@/stores/loading.store'

const loadingStore = useLoadingStore()
</script>

<style scoped>
.fullscreen-loader-overlay {
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-backdrop);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  user-select: none;
  pointer-events: all;
  transition: opacity 0.25s ease;
}

.fullscreen-loader-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2.25rem 2.5rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  max-width: 90vw;
  width: 320px;
}

.loader-icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loader-svg-anim {
  filter: drop-shadow(0 0 10px var(--color-primary-soft));
}

.loader-title {
  color: var(--text-primary);
  letter-spacing: 0.2px;
}

.loader-subtitle {
  color: var(--text-muted);
}

/* Transición suave */
.fade-loader-enter-active,
.fade-loader-leave-active {
  transition: opacity 0.22s ease;
}

.fade-loader-enter-from,
.fade-loader-leave-to {
  opacity: 0;
}
</style>

