import { computed, ref, type Ref } from 'vue'

export interface UseCrudListOptions<T> {
  pageSize?: number
  searchPredicate?: (item: T, query: string) => boolean
}

export function useCrudList<T>(
  sourceItems: Ref<T[]>,
  options: UseCrudListOptions<T> = {},
) {
  const search = ref('')
  const page = ref(1)
  const pageSize = ref(options.pageSize ?? 15)
  const loading = ref(false)

  const filteredItems = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q || !options.searchPredicate) return sourceItems.value
    return sourceItems.value.filter((item) => options.searchPredicate!(item, q))
  })

  const totalItems = computed(() => filteredItems.value.length)
  const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value)))

  const paginatedItems = computed(() => {
    const safePage = Math.min(page.value, totalPages.value)
    const start = (safePage - 1) * pageSize.value
    return filteredItems.value.slice(start, start + pageSize.value)
  })

  const resetPage = () => {
    page.value = 1
  }

  return {
    search,
    page,
    pageSize,
    loading,
    filteredItems,
    paginatedItems,
    totalItems,
    totalPages,
    resetPage,
  }
}
