<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'

export type BaseModalSize = 'sm' | 'md' | 'lg' | 'xl'

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    show?: boolean
    title?: string
    subtitle?: string
    icon?: string
    size?: BaseModalSize
    closeOnBackdrop?: boolean
    closeOnEsc?: boolean
    hideClose?: boolean
    bodyClass?: string
    footerClass?: string
  }>(),
  {
    modelValue: undefined,
    show: undefined,
    title: '',
    subtitle: '',
    icon: '',
    size: 'md',
    closeOnBackdrop: true,
    closeOnEsc: true,
    hideClose: false,
    bodyClass: '',
    footerClass: '',
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
}>()

const isOpen = computed(() => Boolean(props.modelValue ?? props.show))

const sizeClasses = computed(() => [`modal-${props.size}`, `app-modal-${props.size}`])

function close() {
  emit('update:modelValue', false)
  emit('close')
}

function handleBackdropClick() {
  if (props.closeOnBackdrop) {
    close()
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value && props.closeOnEsc) {
    close()
  }
}

watch(
  isOpen,
  (open) => {
    if (typeof document === 'undefined') return
    if (open) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="app-modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="handleBackdropClick"
    >
      <div class="app-modal" :class="sizeClasses">
        <div class="app-modal-header modal-header">
          <slot name="header">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <iconify-icon
                v-if="icon"
                :icon="icon"
                class="fs-5 text-primary flex-shrink-0"
              ></iconify-icon>
              <div class="min-w-0">
                <h5 v-if="title" class="app-modal-title modal-title mb-0 text-truncate">
                  {{ title }}
                </h5>
                <small v-if="subtitle" class="d-block text-truncate">
                  {{ subtitle }}
                </small>
              </div>
            </div>
          </slot>

          <button
            v-if="!hideClose"
            type="button"
            class="btn-close flex-shrink-0"
            aria-label="Cerrar"
            @click="close"
          ></button>
        </div>

        <div class="app-modal-body modal-body" :class="bodyClass">
          <slot />
        </div>

        <div v-if="$slots.footer" class="app-modal-footer modal-footer" :class="footerClass">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
