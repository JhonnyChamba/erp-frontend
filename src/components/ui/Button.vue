<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer select-none',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-primary/40',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      sizeClasses,
      variantClasses,
      block ? 'w-full' : '',
    ]"
  >
    <Loader2 v-if="loading" class="h-4 w-4 animate-spin shrink-0" />
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Loader2 } from 'lucide-vue-next'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface Props {
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  block?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  type: 'button',
  variant: 'primary',
  size: 'md',
  loading: false,
  disabled: false,
  block: false,
})

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'h-8 px-3 text-xs'
    case 'lg':
      return 'h-11 px-5 text-sm'
    default:
      return 'h-[38px] px-4 text-sm'
  }
})

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-ds-primary text-white hover:bg-ds-primary-hover border border-transparent'
    case 'secondary':
      return 'bg-ds-surface-hover text-ds-text hover:bg-ds-border border border-ds-border'
    case 'outline':
      return 'bg-ds-surface text-ds-text border border-ds-border hover:bg-ds-bg'
    case 'ghost':
      return 'bg-transparent text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text border border-transparent'
    case 'danger':
      return 'bg-ds-danger text-white hover:opacity-90 border border-transparent'
    default:
      return ''
  }
})
</script>
