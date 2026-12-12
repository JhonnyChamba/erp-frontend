<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronDown, Search, X } from 'lucide-vue-next'

export interface SearchableSelectOption {
  value: string | number
  label: string
}

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    options?: SearchableSelectOption[]
    fetchOptions?: (query: string) => Promise<SearchableSelectOption[]>
    placeholder?: string
    searchPlaceholder?: string
    disabled?: boolean
    allowClear?: boolean
    required?: boolean
  }>(),
  {
    modelValue: '',
    options: () => [],
    placeholder: 'Seleccionar...',
    searchPlaceholder: 'Buscar...',
    disabled: false,
    allowClear: false,
    required: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number): void
  (e: 'change', value: string | number): void
}>()

const open = ref(false)
const search = ref('')
const remoteOptions = ref<SearchableSelectOption[]>([])
const loadingRemote = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const allOptions = computed(() =>
  props.fetchOptions && remoteOptions.value.length > 0 ? remoteOptions.value : props.options,
)

const filteredOptions = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return allOptions.value
  return allOptions.value.filter((o) => String(o.label).toLowerCase().includes(q))
})

const selectedLabel = computed(() => {
  if (props.modelValue === '' || props.modelValue === null || props.modelValue === undefined) {
    return ''
  }
  const found = allOptions.value.find((o) => String(o.value) === String(props.modelValue))
  return found ? found.label : String(props.modelValue)
})

let fetchTimer: ReturnType<typeof setTimeout> | null = null
watch(search, (q) => {
  if (!props.fetchOptions || !open.value) return
  if (fetchTimer) clearTimeout(fetchTimer)
  fetchTimer = setTimeout(async () => {
    loadingRemote.value = true
    try {
      remoteOptions.value = await props.fetchOptions!(q)
    } catch {
      remoteOptions.value = []
    } finally {
      loadingRemote.value = false
    }
  }, 250)
})

async function toggleOpen() {
  if (props.disabled) return
  open.value = !open.value
  if (open.value && props.fetchOptions && remoteOptions.value.length === 0) {
    loadingRemote.value = true
    try {
      remoteOptions.value = await props.fetchOptions('')
    } catch {
      remoteOptions.value = []
    } finally {
      loadingRemote.value = false
    }
  }
}

function selectOption(opt: SearchableSelectOption) {
  emit('update:modelValue', opt.value)
  emit('change', opt.value)
  open.value = false
  search.value = ''
}

function clearSelection() {
  emit('update:modelValue', '')
  emit('change', '')
  open.value = false
  search.value = ''
}

function handleClickOutside(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', handleClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', handleClickOutside))
</script>

<template>
  <div ref="rootRef" class="relative w-full">
    <button
      type="button"
      :disabled="disabled"
      class="flex h-9.5 w-full items-center justify-between gap-2 rounded-lg border border-border-subtle bg-input px-3 text-left text-sm transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      @click="toggleOpen"
    >
      <span class="truncate" :class="selectedLabel ? 'text-text-primary' : 'text-text-secondary'">
        {{ selectedLabel || placeholder }}
      </span>
      <span class="flex shrink-0 items-center gap-1">
        <X
          v-if="allowClear && selectedLabel && !disabled"
          class="h-3.5 w-3.5 text-text-secondary hover:text-text-primary"
          @click.stop="clearSelection"
        />
        <ChevronDown class="h-4 w-4 text-text-secondary" />
      </span>
    </button>

    <div
      v-if="open"
      class="absolute left-0 right-0 z-50 mt-1 rounded-lg border border-border-subtle bg-surface p-1.5 shadow-lg"
    >
      <div class="relative mb-1.5">
        <Search class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
        <input
          v-model="search"
          type="text"
          :placeholder="searchPlaceholder"
          class="h-8 w-full rounded-md border border-border-subtle bg-app pl-8 pr-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
        />
      </div>

      <div class="max-h-56 overflow-y-auto">
        <div v-if="loadingRemote" class="px-2.5 py-2 text-xs text-text-secondary">Buscando...</div>
        <button
          v-for="opt in filteredOptions"
          :key="String(opt.value)"
          type="button"
          class="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs transition-colors"
          :class="
            String(opt.value) === String(modelValue)
              ? 'bg-primary/15 font-semibold text-primary'
              : 'text-text-primary hover:bg-app'
          "
          @click="selectOption(opt)"
        >
          <span class="truncate">{{ opt.label }}</span>
        </button>
        <div
          v-if="!loadingRemote && filteredOptions.length === 0"
          class="px-2.5 py-2 text-xs text-text-secondary"
        >
          Sin resultados
        </div>
      </div>
    </div>
  </div>
</template>
