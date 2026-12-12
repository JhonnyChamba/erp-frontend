<template>
  <div
    class="inline-flex items-center gap-1 overflow-x-auto rounded-lg bg-ds-bg p-1 border border-ds-border max-w-full"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.id"
      :class="[
        'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
        modelValue === tab.id
          ? 'bg-ds-primary text-white'
          : 'text-ds-text-secondary hover:text-ds-text hover:bg-ds-surface',
      ]"
      @click="emit('update:modelValue', tab.id)"
    >
      <span>{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        :class="[
          'rounded px-1.5 py-0.5 text-[11px] font-semibold',
          modelValue === tab.id
            ? 'bg-white/20 text-white'
            : 'bg-ds-surface text-ds-text-secondary border border-ds-border',
        ]"
      >
        {{ tab.count }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
export interface TabItem {
  id: string
  label: string
  count?: number
}

interface Props {
  tabs: TabItem[]
  modelValue: string
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>
