<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="branch-select-modal-title"
        @click.self="emit('close')"
      >
        <div
          class="w-full max-w-2xl bg-surface rounded-2xl border border-border-subtle shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-[modalIn_180ms_ease-out]"
        >
          <!-- Header -->
          <div class="px-6 py-4 border-b border-border-subtle flex items-start justify-between gap-4 shrink-0">
            <div class="min-w-0">
              <h3
                id="branch-select-modal-title"
                class="text-lg sm:text-xl font-semibold text-ds-text mb-0"
              >
                Sucursales Disponibles
              </h3>
              <div
                v-if="company"
                class="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium text-ds-text-secondary"
              >
                <span class="inline-flex items-center gap-1.5 min-w-0">
                  <Building2 class="h-4 w-4 shrink-0 text-ds-text-muted" />
                  <span class="truncate">{{ company.razon_social }}</span>
                </span>
                <span
                  class="px-2 py-0.5 text-xs font-mono rounded-md bg-app text-ds-text-secondary border border-border-subtle shrink-0"
                >
                  RUC: {{ company.ruc }}
                </span>
              </div>
            </div>

            <button
              type="button"
              class="hover:bg-app text-ds-text-secondary hover:text-ds-text rounded-full p-1.5 transition-colors cursor-pointer shrink-0"
              aria-label="Cerrar"
              @click="emit('close')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <!-- Search -->
          <div class="px-6 pt-4 pb-2 shrink-0">
            <div class="relative">
              <Search
                class="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ds-text-secondary pointer-events-none"
              />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Buscar sucursal por nombre, código o dirección..."
                class="h-10 w-full pl-10 pr-4 rounded-lg border border-border-subtle bg-input text-sm text-ds-text placeholder:text-ds-text-secondary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              />
            </div>
          </div>

          <!-- Cards List -->
          <div class="px-6 py-4 flex flex-col gap-3 max-h-[420px] overflow-y-auto flex-1">
            <div v-if="loading" class="space-y-3 py-2">
              <div
                v-for="n in 3"
                :key="n"
                class="h-20 rounded-xl border border-border-subtle bg-app/40 animate-pulse"
              />
            </div>

            <div
              v-else-if="branches.length === 0"
              class="py-8 text-center space-y-3"
            >
              <p class="text-sm text-ds-text-secondary mb-0">
                No hay sucursales registradas para esta empresa.
              </p>
              <Button variant="outline" size="sm" @click="emit('select', null)">
                Continuar al Dashboard
              </Button>
            </div>

            <div
              v-else-if="filteredBranches.length === 0"
              class="py-8 text-center"
            >
              <p class="text-sm text-ds-text-secondary mb-0">
                No se encontraron sucursales que coincidan con tu búsqueda.
              </p>
            </div>

            <div
              v-for="branch in filteredBranches"
              v-else
              :key="branch.id"
              role="button"
              tabindex="0"
              class="flex items-center justify-between gap-4 p-4 rounded-xl border border-border-subtle bg-app/40 hover:bg-app/80 hover:border-primary/30 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              @click="emit('select', branch)"
              @keydown.enter.prevent="emit('select', branch)"
            >
              <div class="flex items-center gap-3.5 flex-1 min-w-0">
                <div
                  class="w-11 h-8 rounded-lg bg-primary-soft text-primary font-bold text-sm font-mono flex items-center justify-center shrink-0 border border-primary/10"
                >
                  {{ branch.code }}
                </div>

                <div class="flex-1 min-w-0 flex flex-col gap-1">
                  <div class="text-sm font-semibold text-ds-text flex flex-wrap items-center gap-2">
                    <span class="truncate">{{ branch.name }}</span>
                    <span
                      v-if="isMainBranch(branch)"
                      class="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0"
                    >
                      • Matriz Principal
                    </span>
                  </div>

                  <div class="text-xs text-ds-text-secondary flex items-start gap-1.5">
                    <MapPin class="h-3.5 w-3.5 shrink-0 mt-0.5 text-ds-text-muted" />
                    <span class="break-words">{{ branch.address || 'Sin dirección registrada' }}</span>
                  </div>

                  <div
                    v-if="branch.reference || branch.description"
                    class="text-[11px] text-ds-text-muted truncate max-w-md"
                  >
                    {{ branch.reference || branch.description }}
                  </div>
                </div>
              </div>

              <button
                type="button"
                class="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary-hover rounded-lg shadow-sm transition-all shrink-0 cursor-pointer"
                @click.stop="emit('select', branch)"
              >
                <span>Ingresar</span>
                <ArrowRight class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Footer -->
          <div class="border-t border-border-subtle px-6 py-4 flex items-center justify-between gap-3 shrink-0">
            <span class="text-xs text-ds-text-secondary">
              Mostrando {{ filteredBranches.length }}
              {{ filteredBranches.length === 1 ? 'sucursal' : 'sucursales' }}
            </span>

            <div class="flex items-center">
              <button
                type="button"
                :disabled="page <= 1"
                class="px-3 py-1.5 text-xs font-medium rounded-lg border border-border-subtle bg-surface text-ds-text-secondary hover:bg-app disabled:opacity-50 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
                @click="emit('prev-page')"
              >
                Anterior
              </button>
              <span class="text-xs text-ds-text-secondary mx-2">
                Página {{ page }} de {{ totalPages }}
              </span>
              <button
                type="button"
                :disabled="page >= totalPages"
                class="px-3 py-1.5 text-xs font-medium rounded-lg border border-border-subtle bg-surface text-ds-text-secondary hover:bg-app disabled:opacity-50 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
                @click="emit('next-page')"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowRight, Building2, MapPin, Search, X } from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'

export interface BranchRow {
  id: number
  code: string
  name: string
  address?: string
  reference?: string
  description?: string
  es_matriz?: boolean
  is_main?: boolean
}

interface Props {
  open: boolean
  company: { razon_social: string; ruc: string } | null
  branches: BranchRow[]
  loading: boolean
  page: number
  limit: number
  total: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', branch: BranchRow | null): void
  (e: 'prev-page'): void
  (e: 'next-page'): void
}>()

const searchQuery = ref('')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      searchQuery.value = ''
    }
  },
)

const isMainBranch = (branch: BranchRow): boolean =>
  Boolean(branch.es_matriz || branch.is_main || branch.code === '001')

const filteredBranches = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.branches
  return props.branches.filter((b) => {
    const name = (b.name || '').toLowerCase()
    const code = (b.code || '').toLowerCase()
    const address = (b.address || '').toLowerCase()
    const refText = (b.reference || b.description || '').toLowerCase()
    return name.includes(q) || code.includes(q) || address.includes(q) || refText.includes(q)
  })
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(props.total / Math.max(1, props.limit))),
)

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) {
    emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
