<template>
  <span
    :class="[
      'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border',
      variantClasses,
    ]"
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

interface Props {
  variant?: BadgeVariant
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'neutral',
})

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-ds-primary-soft text-ds-primary border-ds-primary/20'
    case 'success':
      return 'bg-ds-success-soft text-ds-success border-ds-success/25'
    case 'warning':
      return 'bg-ds-warning-soft text-ds-warning border-ds-warning/25'
    case 'danger':
      return 'bg-ds-danger-soft text-ds-danger border-ds-danger/25'
    case 'info':
      return 'bg-ds-info-soft text-ds-info border-ds-info/25'
    default:
      return 'bg-ds-bg text-ds-text-secondary border-ds-border'
  }
})
</script>
