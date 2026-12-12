<template>
  <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-ds-border text-xs text-ds-text-secondary">
    <div>
      Mostrando
      <span class="font-semibold text-ds-text">{{ startItem }}</span>
      –
      <span class="font-semibold text-ds-text">{{ endItem }}</span>
      de
      <span class="font-semibold text-ds-text">{{ totalItems }}</span>
    </div>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        class="h-8 px-2.5 rounded-lg border border-ds-border bg-ds-surface text-ds-text hover:bg-ds-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
        :disabled="page <= 1"
        @click="emit('update:page', page - 1)"
      >
        <ChevronLeft class="h-3.5 w-3.5" />
        <span>Anterior</span>
      </button>
      <span class="px-2 font-medium text-ds-text">
        {{ page }} / {{ Math.max(1, totalPages) }}
      </span>
      <button
        type="button"
        class="h-8 px-2.5 rounded-lg border border-ds-border bg-ds-surface text-ds-text hover:bg-ds-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
        :disabled="page >= totalPages"
        @click="emit('update:page', page + 1)"
      >
        <span>Siguiente</span>
        <ChevronRight class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

interface Props {
  page: number
  pageSize: number
  totalItems: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:page', value: number): void
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.totalItems / props.pageSize)))
const startItem = computed(() => (props.totalItems === 0 ? 0 : (props.page - 1) * props.pageSize + 1))
const endItem = computed(() => Math.min(props.totalItems, props.page * props.pageSize))
</script>
