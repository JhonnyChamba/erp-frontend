<template>
  <div class="w-full">
    <div v-if="loading" class="space-y-2 py-4">
      <Skeleton v-for="n in 4" :key="n" height-class="h-10" />
    </div>

    <div v-else-if="items.length === 0">
      <slot name="empty">
        <EmptyState :title="emptyTitle" :description="emptyDescription" />
      </slot>
    </div>

    <div v-else>
      <div class="space-y-3 p-3 md:hidden">
        <div
          v-for="(item, rowIndex) in items"
          :key="`mobile-${getRowKey(item, rowIndex)}`"
          class="rounded-xl border border-ds-border bg-ds-surface p-4"
        >
          <slot name="mobile-card" :item="item" :index="rowIndex">
            <div class="flex items-start justify-between gap-3 border-b border-ds-border pb-3">
              <div v-if="primaryColumn" class="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-ds-text">
                <span
                  v-if="showRowNumber"
                  class="shrink-0 rounded bg-ds-surface-alt px-1.5 py-0.5 font-mono text-[11px] font-medium text-ds-text-muted"
                >
                  #{{ startIndex + rowIndex + 1 }}
                </span>
                <div class="min-w-0 flex-1">
                  <slot
                    :name="`cell-${primaryColumn.key}`"
                    :item="item"
                    :index="rowIndex"
                    :value="item[primaryColumn.key]"
                  >
                    {{ item[primaryColumn.key] ?? '-' }}
                  </slot>
                </div>
              </div>
              <div v-if="actionColumn" class="shrink-0">
                <slot
                  :name="`cell-${actionColumn.key}`"
                  :item="item"
                  :index="rowIndex"
                  :value="item[actionColumn.key]"
                >
                  {{ item[actionColumn.key] ?? '' }}
                </slot>
              </div>
            </div>

            <div v-if="secondaryColumns.length > 0" class="mt-2.5 space-y-2">
              <div
                v-for="col in secondaryColumns"
                :key="col.key"
                class="flex items-center justify-between gap-3 text-xs"
              >
                <span class="shrink-0 font-medium text-ds-text-secondary">{{ col.label }}</span>
                <div class="min-w-0 text-right text-ds-text">
                  <slot
                    :name="`cell-${col.key}`"
                    :item="item"
                    :index="rowIndex"
                    :value="item[col.key]"
                  >
                    {{ item[col.key] ?? '-' }}
                  </slot>
                </div>
              </div>
            </div>
          </slot>
        </div>
      </div>

      <div class="hidden overflow-x-auto md:block">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-ds-border bg-ds-surface-alt text-xs font-semibold uppercase tracking-wider text-ds-text-secondary">
              <th
                v-if="showRowNumber"
                class="w-14 px-3.5 py-2.5 text-center whitespace-nowrap"
              >
                Nº
              </th>
              <th
                v-for="col in columns"
                :key="col.key"
                :style="col.width ? { width: col.width } : undefined"
                :class="[
                  'px-3.5 py-2.5 whitespace-nowrap',
                  col.align === 'center' ? 'text-center' : '',
                  col.align === 'right' ? 'text-right' : '',
                ]"
              >
                {{ col.label }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ds-border">
            <tr
              v-for="(item, rowIndex) in items"
              :key="getRowKey(item, rowIndex)"
              class="transition-colors hover:bg-ds-surface-hover/60"
            >
              <td
                v-if="showRowNumber"
                class="px-3.5 py-3 text-center align-middle font-mono text-xs text-ds-text-muted"
              >
                {{ startIndex + rowIndex + 1 }}
              </td>
              <td
                v-for="col in columns"
                :key="col.key"
                :class="[
                  'px-3.5 py-3 align-middle text-ds-text',
                  col.align === 'center' ? 'text-center' : '',
                  col.align === 'right' ? 'text-right' : '',
                ]"
              >
                <slot
                  :name="`cell-${col.key}`"
                  :item="item"
                  :index="rowIndex"
                  :value="item[col.key]"
                >
                  {{ item[col.key] ?? '-' }}
                </slot>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, any>">
import { computed } from 'vue'
import EmptyState from './EmptyState.vue'
import Skeleton from './Skeleton.vue'

export interface DataTableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  width?: string
}

interface Props {
  columns: DataTableColumn[]
  items: T[]
  rowKey?: string
  loading?: boolean
  showRowNumber?: boolean
  startIndex?: number
  emptyTitle?: string
  emptyDescription?: string
}

const props = withDefaults(defineProps<Props>(), {
  rowKey: 'id',
  loading: false,
  showRowNumber: true,
  startIndex: 0,
  emptyTitle: 'No hay registros',
  emptyDescription: 'No se encontraron datos para mostrar.',
})

const actionColumn = computed(() =>
  props.columns.find((col) => col.key === 'actions' || col.key === 'acciones'),
)

const dataColumns = computed(() =>
  props.columns.filter((col) => col.key !== 'actions' && col.key !== 'acciones'),
)

const primaryColumn = computed(() => dataColumns.value[0])
const secondaryColumns = computed(() => dataColumns.value.slice(1))

const getRowKey = (item: T, index: number): string | number => {
  const keyVal = item[props.rowKey]
  return typeof keyVal === 'string' || typeof keyVal === 'number' ? keyVal : index
}
</script>
