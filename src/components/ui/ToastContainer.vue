<template>
  <Teleport to="body">
    <div
      class="fixed top-4 right-4 z-[10000] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      <div
        v-for="item in toastService.toasts.value"
        :key="item.id"
        :class="[
          'pointer-events-auto flex items-start gap-3 rounded-xl border border-ds-border bg-ds-surface p-3.5 shadow-lg border-l-4',
          borderClass(item.type),
        ]"
      >
        <component
          :is="iconComponent(item.type)"
          :class="['h-5 w-5 shrink-0 mt-0.5', iconColorClass(item.type)]"
        />
        <div class="flex-1 min-w-0">
          <p v-if="item.title" class="text-xs font-semibold text-ds-text mb-0.5">
            {{ item.title }}
          </p>
          <p class="text-xs text-ds-text-secondary mb-0 break-words">
            {{ item.message }}
          </p>
        </div>
        <button
          type="button"
          class="text-ds-text-muted hover:text-ds-text cursor-pointer p-0.5 rounded"
          aria-label="Cerrar notificación"
          @click="toastService.remove(item.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-vue-next'
import { toastService, type ToastType } from '@/lib/services/toast'

const borderClass = (type: ToastType) => {
  switch (type) {
    case 'success':
      return 'border-l-ds-success'
    case 'error':
      return 'border-l-ds-danger'
    case 'warning':
      return 'border-l-ds-warning'
    default:
      return 'border-l-ds-info'
  }
}

const iconColorClass = (type: ToastType) => {
  switch (type) {
    case 'success':
      return 'text-ds-success'
    case 'error':
      return 'text-ds-danger'
    case 'warning':
      return 'text-ds-warning'
    default:
      return 'text-ds-info'
  }
}

const iconComponent = (type: ToastType) => {
  switch (type) {
    case 'success':
      return CheckCircle2
    case 'error':
      return AlertCircle
    case 'warning':
      return AlertTriangle
    default:
      return Info
  }
}
</script>
