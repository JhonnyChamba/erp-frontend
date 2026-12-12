<template>
  <Transition
    enter-active-class="transition-opacity duration-200"
    enter-from-class="opacity-0"
    leave-active-class="transition-opacity duration-200"
    leave-to-class="opacity-0"
  >
    <div
      v-if="loadingStore.isLoading"
      class="fixed inset-0 z-[9999] flex select-none items-center justify-center bg-[var(--bg-backdrop)] backdrop-blur-md"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        class="flex w-[320px] max-w-[90vw] flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-8 py-9 shadow-[var(--shadow-md)]"
      >
        <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
          <Loader2 class="h-7 w-7 animate-spin" />
        </div>

        <div class="text-center text-base font-bold tracking-tight text-[var(--text-primary)]">
          {{ loadingStore.message || 'Cargando información...' }}
        </div>
        <div class="mt-1 text-center text-xs text-[var(--text-secondary)]">
          Por favor espera un momento...
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { useLoadingStore } from '@/stores/loading.store'

const loadingStore = useLoadingStore()
</script>
