<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      @click.self="onBackdropClick"
    >
      <div
        :class="[
          'w-full bg-ds-surface border border-ds-border rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]',
          sizeClasses,
        ]"
      >
        <div
          v-if="title || $slots.header"
          class="flex items-center justify-between gap-3 px-5 py-4 border-b border-ds-border shrink-0"
        >
          <slot name="header">
            <h3 class="text-base font-bold text-ds-text mb-0">{{ title }}</h3>
          </slot>
          <button
            type="button"
            class="h-8 w-8 rounded-lg inline-flex items-center justify-center text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text cursor-pointer"
            aria-label="Cerrar"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="p-5 overflow-y-auto flex-1">
          <slot />
        </div>

        <div
          v-if="$slots.footer"
          class="flex items-center justify-end gap-3 px-5 py-4 border-t border-ds-border shrink-0"
        >
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { X } from 'lucide-vue-next'

interface Props {
  open: boolean
  title?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  closeOnBackdrop?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  closeOnBackdrop: true,
})

const emit = defineEmits<{
  (e: 'close'): void
}>()

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'max-w-md'
    case 'lg':
      return 'max-w-2xl'
    case 'xl':
      return 'max-w-4xl'
    default:
      return 'max-w-lg'
  }
})

const onBackdropClick = () => {
  if (props.closeOnBackdrop) emit('close')
}

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) {
    emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>
