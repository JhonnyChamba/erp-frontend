<template>
  <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 mb-5 border-b border-ds-border">
    <div class="flex flex-col items-start min-w-0">
      <div v-if="badge" class="mb-1.5">
        <span class="inline-flex items-center rounded-md bg-ds-primary-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ds-primary">
          {{ badge }}
        </span>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <h2 class="text-xl font-bold text-ds-text tracking-tight mb-0">
          {{ title }}
        </h2>
        <Badge v-if="isReadOnly" variant="warning">
          {{ readOnlyLabel }}
        </Badge>
      </div>

      <p v-if="subtitle" class="text-sm text-ds-text-secondary mt-1 mb-0">
        {{ subtitle }}
      </p>
    </div>

    <div
      v-if="shouldShowBack || $slots.actions"
      class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full md:w-auto"
    >
      <slot name="actions" />
      <Button
        v-if="shouldShowBack"
        variant="outline"
        class="w-full md:w-auto"
        @click="emit('back')"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>{{ backLabel }}</span>
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft } from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'

interface Props {
  title: string
  subtitle?: string
  badge?: string
  isReadOnly?: boolean
  readOnlyLabel?: string
  backLabel?: string
  showBackInReadOnly?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  subtitle: undefined,
  badge: undefined,
  isReadOnly: false,
  readOnlyLabel: 'Solo Lectura',
  backLabel: 'Volver',
  showBackInReadOnly: true,
})

const emit = defineEmits<{
  (e: 'back'): void
}>()

const shouldShowBack = computed(() => !props.isReadOnly || props.showBackInReadOnly)
</script>
