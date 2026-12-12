<template>
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
    <div class="min-w-0">
      <div v-if="badge" class="mb-1">
        <span class="inline-flex items-center rounded-md bg-ds-primary-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ds-primary">
          {{ badge }}
        </span>
      </div>
      <h2 class="text-xl font-bold text-ds-text tracking-tight mb-0">
        {{ title }}
      </h2>
      <p v-if="subtitle" class="text-sm text-ds-text-secondary mt-1 mb-0">
        {{ subtitle }}
      </p>
    </div>

    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2 shrink-0">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  title: string
  subtitle?: string
  badge?: string
}

defineProps<Props>()
</script>
