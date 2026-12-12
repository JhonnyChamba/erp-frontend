<template>
  <div class="flex flex-col items-center justify-center py-10 px-4 text-center">
    <div class="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-ds-bg border border-ds-border text-ds-text-secondary">
      <slot name="icon">
        <Inbox class="h-5 w-5" />
      </slot>
    </div>
    <p class="text-sm font-semibold text-ds-text mb-1">{{ title }}</p>
    <p v-if="description" class="text-xs text-ds-text-secondary max-w-sm mb-0">
      {{ description }}
    </p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'

interface Props {
  title?: string
  description?: string
}

withDefaults(defineProps<Props>(), {
  title: 'Sin registros',
  description: '',
})
</script>
