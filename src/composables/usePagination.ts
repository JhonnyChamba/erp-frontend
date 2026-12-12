import { computed, ref, watch, type Ref } from 'vue'
import { paginateItems } from '@/lib/services/list-filters'

export function usePagination<T>(items: Ref<T[]>, defaultPageSize = 10) {
  const currentPage = ref(1)
  const pageSize = defaultPageSize

  const paginatedItems = computed(() => paginateItems(items.value, currentPage.value, pageSize))

  watch(
    () => items.value.length,
    () => {
      currentPage.value = 1
    },
  )

  return {
    currentPage,
    pageSize,
    paginatedItems,
  }
}
