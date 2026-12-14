<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
} from 'vue'
import { Check, ChevronDown, ChevronUp, Loader2, Search, User, X } from 'lucide-vue-next'

export interface SearchableSelectOption {
  value: string | number
  label: string
  disabled?: boolean
  subtitle?: string
  meta?: string
  badge?: string
  avatarText?: string
}

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    id?: string
    options?: SearchableSelectOption[]
    fetchOptions?: (query: string) => Promise<SearchableSelectOption[]>
    placeholder?: string
    searchPlaceholder?: string
    disabled?: boolean
    allowClear?: boolean
    required?: boolean
    error?: string
    searchable?: boolean
    loading?: boolean
    emptyText?: string
  }>(),
  {
    modelValue: '',
    options: () => [],
    placeholder: 'Seleccionar...',
    searchPlaceholder: 'Buscar...',
    disabled: false,
    allowClear: false,
    required: false,
    error: '',
    searchable: true,
    loading: false,
    emptyText: 'No se encontraron resultados',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number): void
  (e: 'change', value: string | number): void
}>()

const uid = useId()
const listboxId = `ss-listbox-${uid}`

const open = ref(false)
const search = ref('')
const activeIndex = ref(-1)
const remoteOptions = ref<SearchableSelectOption[]>([])
const loadingRemote = ref(false)
const remoteAttempted = ref(false)

const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)

const panelStyle = ref<{
  top: string
  left: string
  width: string
}>({
  top: '0px',
  left: '0px',
  width: '240px',
})

const hasValue = computed(
  () => props.modelValue !== '' && props.modelValue !== null && props.modelValue !== undefined,
)

const allOptions = computed(() => {
  if (props.fetchOptions && remoteAttempted.value) {
    return remoteOptions.value
  }
  return props.options
})

const filteredOptions = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q || !props.searchable) return allOptions.value
  return allOptions.value.filter((o) => {
    const haystack = [o.label, o.subtitle, o.meta, o.badge]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const selectedOption = computed(() => {
  if (!hasValue.value) return null
  return allOptions.value.find((o) => String(o.value) === String(props.modelValue)) || null
})

const selectedLabel = computed(() => {
  if (!hasValue.value) return ''
  return selectedOption.value ? selectedOption.value.label : String(props.modelValue)
})

const isLoading = computed(() => props.loading || loadingRemote.value)

const activeOptionId = computed(() => {
  if (!open.value || activeIndex.value < 0) return undefined
  const opt = filteredOptions.value[activeIndex.value]
  return opt ? `ss-opt-${uid}-${activeIndex.value}` : undefined
})

function updatePanelPosition() {
  const el = rootRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const estimatedHeight = 300
  const spaceBelow = window.innerHeight - rect.bottom
  const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow
  const panelHeight = panelRef.value?.offsetHeight || estimatedHeight
  const top = openUpward
    ? Math.max(8, rect.top - panelHeight - 6)
    : Math.min(window.innerHeight - 60, rect.bottom + 6)

  panelStyle.value = {
    top: `${Math.round(top)}px`,
    left: `${Math.round(rect.left)}px`,
    width: `${Math.round(rect.width)}px`,
  }
}

let fetchTimer: ReturnType<typeof setTimeout> | null = null
watch(search, (q) => {
  activeIndex.value = filteredOptions.value.findIndex((o) => !o.disabled)
  if (!props.fetchOptions || !open.value) return
  if (fetchTimer) clearTimeout(fetchTimer)
  fetchTimer = setTimeout(async () => {
    loadingRemote.value = true
    try {
      remoteOptions.value = await props.fetchOptions!(q)
      remoteAttempted.value = true
    } catch {
      remoteOptions.value = []
      remoteAttempted.value = true
    } finally {
      loadingRemote.value = false
      await nextTick()
      updatePanelPosition()
      activeIndex.value = filteredOptions.value.findIndex((o) => !o.disabled)
    }
  }, 250)
})

watch(filteredOptions, () => {
  if (!open.value) return
  if (activeIndex.value >= filteredOptions.value.length) {
    activeIndex.value = filteredOptions.value.findIndex((o) => !o.disabled)
  }
})

async function openDropdown() {
  if (props.disabled || open.value) return
  open.value = true
  search.value = ''

  const selectedIdx = filteredOptions.value.findIndex(
    (o) => !o.disabled && String(o.value) === String(props.modelValue),
  )
  activeIndex.value =
    selectedIdx >= 0 ? selectedIdx : filteredOptions.value.findIndex((o) => !o.disabled)

  await nextTick()
  updatePanelPosition()
  if (props.searchable) {
    searchInputRef.value?.focus()
  }

  if (props.fetchOptions && !remoteAttempted.value) {
    loadingRemote.value = true
    try {
      remoteOptions.value = await props.fetchOptions('')
      remoteAttempted.value = true
    } catch {
      remoteOptions.value = []
      remoteAttempted.value = true
    } finally {
      loadingRemote.value = false
      await nextTick()
      updatePanelPosition()
      activeIndex.value = filteredOptions.value.findIndex((o) => !o.disabled)
    }
  }
}

function closeDropdown() {
  if (!open.value) return
  open.value = false
  search.value = ''
  activeIndex.value = -1
}

function toggleOpen() {
  if (props.disabled) return
  if (open.value) closeDropdown()
  else void openDropdown()
}

function selectOption(opt: SearchableSelectOption) {
  if (opt.disabled) return
  emit('update:modelValue', opt.value)
  emit('change', opt.value)
  closeDropdown()
  void nextTick(() => triggerRef.value?.focus())
}

function clearSelection() {
  if (props.disabled) return
  emit('update:modelValue', '')
  emit('change', '')
  search.value = ''
  closeDropdown()
}

function moveActive(step: 1 | -1) {
  const list = filteredOptions.value
  if (list.length === 0) return
  let idx = activeIndex.value
  for (let i = 0; i < list.length; i++) {
    idx = (idx + step + list.length) % list.length
    if (!list[idx]?.disabled) {
      activeIndex.value = idx
      const optEl = document.getElementById(`ss-opt-${uid}-${idx}`)
      optEl?.scrollIntoView({ block: 'nearest' })
      return
    }
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (props.disabled) return
  if (!open.value) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      void openDropdown()
    }
    return
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    moveActive(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    moveActive(-1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const opt = filteredOptions.value[activeIndex.value]
    if (opt && !opt.disabled) selectOption(opt)
  } else if (e.key === 'Escape') {
    e.preventDefault()
    closeDropdown()
    void nextTick(() => triggerRef.value?.focus())
  } else if (e.key === 'Tab') {
    closeDropdown()
  }
}

function handleClickOutside(e: MouseEvent) {
  if (!open.value) return
  const target = e.target as Node
  if (rootRef.value?.contains(target) || panelRef.value?.contains(target)) return
  closeDropdown()
}

function handleViewportChange() {
  if (open.value) updatePanelPosition()
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
  window.addEventListener('scroll', handleViewportChange, true)
  window.addEventListener('resize', handleViewportChange)
})

onBeforeUnmount(() => {
  if (fetchTimer) clearTimeout(fetchTimer)
  document.removeEventListener('mousedown', handleClickOutside)
  window.removeEventListener('scroll', handleViewportChange, true)
  window.removeEventListener('resize', handleViewportChange)
})

function buildSecondaryLine(opt: SearchableSelectOption): string {
  return [opt.subtitle, opt.meta].filter(Boolean).join(' • ')
}
</script>

<template>
  <div ref="rootRef" class="relative w-full" @keydown="handleKeydown">
    <!-- Input oculto para mantener validación nativa HTML5 `required` -->
    <input
      v-if="required"
      tabindex="-1"
      aria-hidden="true"
      required
      :disabled="disabled"
      :value="hasValue ? String(modelValue) : ''"
      class="sr-only pointer-events-none"
      @invalid.prevent="void openDropdown()"
    />

    <!-- Modo abierto con búsqueda: trigger convertido en campo de escritura -->
    <div
      v-if="open && searchable"
      class="flex h-10 w-full items-center gap-2 rounded-lg border border-ds-primary bg-ds-input px-3 text-sm text-ds-text ring-2 ring-ds-primary/25 transition-colors"
    >
      <Search class="h-4 w-4 shrink-0 text-ds-text-muted" />
      <input
        :id="id"
        ref="searchInputRef"
        v-model="search"
        type="text"
        role="combobox"
        :aria-expanded="open"
        :aria-controls="listboxId"
        :aria-activedescendant="activeOptionId"
        aria-autocomplete="list"
        :placeholder="searchPlaceholder"
        class="min-w-0 flex-1 bg-transparent text-sm text-ds-text placeholder:text-ds-text-muted focus:outline-none"
      />
      <button
        v-if="search || (allowClear && hasValue)"
        type="button"
        aria-label="Limpiar búsqueda"
        class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-ds-text-muted hover:text-ds-text cursor-pointer"
        @mousedown.prevent
        @click="search ? (search = '') : clearSelection()"
      >
        <X class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-label="Cerrar opciones"
        class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-ds-text-muted hover:text-ds-text cursor-pointer"
        @mousedown.prevent
        @click="closeDropdown"
      >
        <ChevronUp class="h-4 w-4" />
      </button>
    </div>

    <!-- Trigger estándar (cerrado o no searchable) -->
    <button
      v-else
      :id="id"
      ref="triggerRef"
      type="button"
      role="combobox"
      :aria-expanded="open"
      :aria-controls="listboxId"
      :aria-activedescendant="activeOptionId"
      aria-haspopup="listbox"
      :disabled="disabled"
      :class="[
        'flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-ds-input px-3 text-left text-sm transition-colors',
        'focus:outline-none focus:ring-2 focus:ring-ds-primary/25 focus:border-ds-primary',
        'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-ds-surface-hover',
        open
          ? 'border-ds-primary ring-2 ring-ds-primary/25'
          : error
            ? 'border-ds-danger'
            : 'border-ds-border hover:border-ds-border-strong',
      ]"
      @click="toggleOpen"
    >
      <span class="truncate" :class="hasValue ? 'text-ds-text' : 'text-ds-text-muted'">
        {{ hasValue ? selectedLabel : placeholder }}
      </span>
      <span class="flex shrink-0 items-center gap-1">
        <span
          v-if="allowClear && hasValue && !disabled"
          role="button"
          tabindex="-1"
          aria-label="Limpiar selección"
          class="inline-flex h-5 w-5 items-center justify-center rounded text-ds-text-muted hover:bg-ds-surface-hover hover:text-ds-text"
          @click.stop="clearSelection"
        >
          <X class="h-3.5 w-3.5" />
        </span>
        <ChevronUp v-if="open" class="h-4 w-4 text-ds-text-muted" />
        <ChevronDown v-else class="h-4 w-4 text-ds-text-muted" />
      </span>
    </button>

    <p v-if="error" class="mt-1 text-xs text-ds-danger">{{ error }}</p>

    <!-- Panel flotante en body para no recortarse en modales/overflow -->
    <Teleport to="body">
      <div
        v-if="open"
        ref="panelRef"
        data-searchable-select-panel
        :style="panelStyle"
        class="fixed z-[60] overflow-hidden rounded-xl border border-ds-border bg-ds-surface shadow-xl"
      >
        <!-- Franja superior cuando hay texto escrito -->
        <div
          v-if="searchable && search.trim()"
          class="flex items-center justify-between gap-2 border-b border-ds-border bg-ds-surface-alt/60 px-3 py-2 text-xs"
        >
          <span class="truncate text-ds-text-secondary">
            Resultados para "<span class="font-semibold text-ds-text">{{ search.trim() }}</span>"
          </span>
          <slot name="header-action" :query="search.trim()" :close="closeDropdown" />
        </div>

        <!-- Lista de opciones -->
        <div
          :id="listboxId"
          role="listbox"
          class="max-h-64 overflow-y-auto p-1.5"
        >
          <div
            v-if="isLoading"
            class="flex items-center justify-center gap-2 px-3 py-6 text-xs text-ds-text-secondary"
          >
            <Loader2 class="h-4 w-4 animate-spin text-ds-primary" />
            <span>Buscando opciones...</span>
          </div>

          <div
            v-else-if="filteredOptions.length === 0"
            class="px-3 py-5 text-center text-xs text-ds-text-secondary"
          >
            {{ emptyText }}
          </div>

          <button
            v-for="(opt, idx) in filteredOptions"
            v-else
            :id="`ss-opt-${uid}-${idx}`"
            :key="String(opt.value)"
            type="button"
            role="option"
            :aria-selected="String(opt.value) === String(modelValue)"
            :aria-disabled="opt.disabled ? 'true' : undefined"
            :disabled="opt.disabled"
            class="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors"
            :class="[
              opt.disabled
                ? 'cursor-not-allowed opacity-50'
                : String(opt.value) === String(modelValue)
                  ? 'bg-ds-primary-soft text-ds-primary cursor-pointer'
                  : idx === activeIndex
                    ? 'bg-ds-surface-hover text-ds-text cursor-pointer'
                    : 'text-ds-text hover:bg-ds-surface-hover cursor-pointer',
            ]"
            @mouseenter="!opt.disabled && (activeIndex = idx)"
            @mousedown.prevent
            @click="selectOption(opt)"
          >
            <slot
              name="option"
              :option="opt"
              :selected="String(opt.value) === String(modelValue)"
              :active="idx === activeIndex"
            >
              <div class="flex min-w-0 flex-1 items-center gap-2.5">
                <div
                  v-if="opt.avatarText || opt.subtitle || opt.meta"
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ds-border bg-ds-surface-alt text-xs font-bold text-ds-text-secondary"
                >
                  <span v-if="opt.avatarText">{{ opt.avatarText }}</span>
                  <User v-else class="h-4 w-4" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="truncate font-semibold">{{ opt.label }}</span>
                    <span
                      v-if="opt.badge"
                      class="shrink-0 rounded-md bg-ds-surface-alt px-1.5 py-0.5 text-[10px] font-medium text-ds-text-secondary"
                    >
                      {{ opt.badge }}
                    </span>
                  </div>
                  <p
                    v-if="buildSecondaryLine(opt)"
                    class="truncate text-xs text-ds-text-secondary"
                  >
                    {{ buildSecondaryLine(opt) }}
                  </p>
                </div>
              </div>
              <Check
                v-if="String(opt.value) === String(modelValue)"
                class="h-4 w-4 shrink-0 text-ds-primary"
              />
            </slot>
          </button>
        </div>

        <!-- Pie de teclado y acción rápida -->
        <div
          v-if="searchable || $slots.footer"
          class="flex flex-wrap items-center justify-between gap-2 border-t border-ds-border bg-ds-surface-alt/50 px-3 py-2 text-[11px] text-ds-text-secondary"
        >
          <span>↑↓ para navegar • Enter para seleccionar</span>
          <slot name="footer" :query="search.trim()" :close="closeDropdown" />
        </div>
      </div>
    </Teleport>
  </div>
</template>
