<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Eye, RefreshCw } from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Modal from '@/components/ui/Modal.vue'
import Pagination from '@/components/ui/Pagination.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import type { CompanyItem } from '@/services/config.service'
import {
  formatEcuadorDateTime,
  getCompanyCleanHistory,
  getCompanyCleanHistoryDetail,
  type CompanyCleanHistoryItem,
  type CompanyCleanStatus,
  type CompanyCleanTableSummary,
} from '@/services/company-clean.service'
import { toastService as toast } from '@/lib/services/toast'

const props = defineProps<{
  companies: CompanyItem[]
  fixedCompanyId?: number | null
  refreshKey?: number
}>()

const loading = ref(false)
const items = ref<CompanyCleanHistoryItem[]>([])
const page = ref(1)
const total = ref(0)
const totalPages = ref(1)
const stats = ref({
  total: 0,
  completed: 0,
  completed_with_errors: 0,
  failed: 0,
})

const filterCompanyId = ref<string>(props.fixedCompanyId ? String(props.fixedCompanyId) : '')
const filterStatus = ref<CompanyCleanStatus | ''>('')
const filterFrom = ref('')
const filterTo = ref('')

const detailModalOpen = ref(false)
const loadingDetail = ref(false)
const detailItem = ref<CompanyCleanHistoryItem | null>(null)

const companyOptions = computed(() => [
  { value: '', label: 'Todas las empresas' },
  ...props.companies.map((c) => ({
    value: String(c.id),
    label: `${c.business_name} (${c.ruc})`,
  })),
])

const statusOptions = [
  { value: '', label: 'Todos los estados' },
  { value: 'COMPLETED', label: 'Completada' },
  { value: 'COMPLETED_WITH_ERRORS', label: 'Con errores' },
  { value: 'FAILED', label: 'Fallida' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
]

const columns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'company', label: 'Empresa' },
  { key: 'user', label: 'Usuario' },
  { key: 'started_at', label: 'Inicio (Ecuador)' },
  { key: 'finished_at', label: 'Fin (Ecuador)' },
  { key: 'totals', label: 'Tablas / Filas', align: 'right' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Detalle', align: 'right' },
]

function statusLabel(status: CompanyCleanStatus): string {
  if (status === 'COMPLETED') return 'Completada'
  if (status === 'COMPLETED_WITH_ERRORS') return 'Con errores'
  if (status === 'FAILED') return 'Fallida'
  return 'En progreso'
}

function statusVariant(status: CompanyCleanStatus): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'COMPLETED') return 'success'
  if (status === 'COMPLETED_WITH_ERRORS') return 'warning'
  if (status === 'FAILED') return 'danger'
  return 'info'
}

const groupedDetailSummary = computed(() => {
  if (!detailItem.value?.summary) return []
  const map = new Map<string, CompanyCleanTableSummary[]>()
  for (const row of detailItem.value.summary) {
    const list = map.get(row.module) || []
    list.push(row)
    map.set(row.module, list)
  }
  return [...map.entries()].map(([module, rows]) => ({
    module,
    rows,
    totalDeleted: rows.reduce((acc, r) => acc + Number(r.rows_deleted || 0), 0),
  }))
})

async function loadHistory(targetPage = 1) {
  loading.value = true
  page.value = targetPage
  try {
    const effectiveCompanyId = props.fixedCompanyId
      ? props.fixedCompanyId
      : filterCompanyId.value
        ? Number(filterCompanyId.value)
        : undefined
    const res = await getCompanyCleanHistory({
      page: targetPage,
      limit: 15,
      company_id: effectiveCompanyId,
      status: filterStatus.value,
      from: filterFrom.value || undefined,
      to: filterTo.value || undefined,
    })
    items.value = res.items
    total.value = res.meta.total
    totalPages.value = res.meta.totalPages
    stats.value = res.stats
  } catch {
    toast.error('No se pudo cargar el historial de limpiezas.')
  } finally {
    loading.value = false
  }
}

async function openDetail(row: CompanyCleanHistoryItem) {
  detailModalOpen.value = true
  loadingDetail.value = true
  detailItem.value = row
  try {
    detailItem.value = await getCompanyCleanHistoryDetail(row.id)
  } catch {
    toast.error('No se pudo cargar el detalle de la limpieza.')
  } finally {
    loadingDetail.value = false
  }
}

watch([filterCompanyId, filterStatus, filterFrom, filterTo], () => {
  void loadHistory(1)
})

watch(
  () => [props.fixedCompanyId, props.refreshKey],
  () => {
    if (props.fixedCompanyId) filterCompanyId.value = String(props.fixedCompanyId)
    void loadHistory(1)
  },
)

onMounted(() => {
  void loadHistory(1)
})
</script>

<template>
  <div class="space-y-5">
    <!-- Tarjetas de resumen -->
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
        <p class="text-xs font-medium text-ds-text-secondary">Total de limpiezas</p>
        <p class="mt-1 text-2xl font-bold text-ds-text">{{ stats.total }}</p>
      </div>
      <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
        <p class="text-xs font-medium text-ds-text-secondary">Completadas</p>
        <p class="mt-1 text-2xl font-bold text-success">{{ stats.completed }}</p>
      </div>
      <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
        <p class="text-xs font-medium text-ds-text-secondary">Con errores</p>
        <p class="mt-1 text-2xl font-bold text-warning">{{ stats.completed_with_errors }}</p>
      </div>
      <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
        <p class="text-xs font-medium text-ds-text-secondary">Fallidas</p>
        <p class="mt-1 text-2xl font-bold text-danger">{{ stats.failed }}</p>
      </div>
    </div>

    <!-- Filtros -->
    <div class="flex flex-wrap items-end gap-3 rounded-xl border border-ds-border bg-ds-surface p-4">
      <FormField v-if="!fixedCompanyId" label="Empresa" class="min-w-[220px] flex-1">
        <SearchableSelect v-model="filterCompanyId" :options="companyOptions" />
      </FormField>
      <FormField label="Estado" class="min-w-[170px]">
        <SearchableSelect v-model="filterStatus" :options="statusOptions" :searchable="false" />
      </FormField>
      <FormField label="Desde" class="min-w-[150px]">
        <Input v-model="filterFrom" type="date" />
      </FormField>
      <FormField label="Hasta" class="min-w-[150px]">
        <Input v-model="filterTo" type="date" />
      </FormField>
      <Button variant="outline" @click="loadHistory(page)">
        <RefreshCw class="h-4 w-4" />
        <span>Actualizar</span>
      </Button>
    </div>

    <!-- Tabla -->
    <DataTable
      :columns="columns"
      :items="items"
      :loading="loading"
      empty-title="Sin limpiezas registradas"
      empty-description="Aún no existen ejecuciones de limpieza con los filtros seleccionados."
    >
      <template #cell-code="{ item }">
        <span class="font-mono text-xs font-semibold text-ds-text">{{ item.code }}</span>
      </template>
      <template #cell-company="{ item }">
        <div class="text-sm font-medium text-ds-text">{{ item.company_name }}</div>
        <div class="font-mono text-xs text-ds-text-secondary">{{ item.company_ruc }}</div>
      </template>
      <template #cell-user="{ item }">
        <span class="text-sm text-ds-text">{{ item.user_name }}</span>
      </template>
      <template #cell-started_at="{ item }">
        <span class="font-mono text-xs text-ds-text-secondary">{{ formatEcuadorDateTime(item.started_at) }}</span>
      </template>
      <template #cell-finished_at="{ item }">
        <span class="font-mono text-xs text-ds-text-secondary">{{ formatEcuadorDateTime(item.finished_at) }}</span>
      </template>
      <template #cell-totals="{ item }">
        <div class="font-mono text-xs text-ds-text">
          {{ item.total_tables }} tablas / {{ item.total_rows_deleted }} filas
        </div>
      </template>
      <template #cell-status="{ item }">
        <Badge :variant="statusVariant(item.status)">{{ statusLabel(item.status) }}</Badge>
      </template>
      <template #cell-actions="{ item }">
        <Button size="sm" variant="outline" @click="openDetail(item)">
          <Eye class="h-3.5 w-3.5" />
          <span>Detalle</span>
        </Button>
      </template>
    </DataTable>

    <Pagination
      v-if="totalPages > 1"
      :page="page"
      :page-size="15"
      :total-items="total"
      @update:page="loadHistory"
    />

    <!-- Modal ancho de detalle -->
    <Modal
      :open="detailModalOpen"
      size="xl"
      :title="`Detalle de Limpieza ${detailItem?.code || ''}`"
      @close="detailModalOpen = false"
    >
      <div v-if="loadingDetail && !detailItem" class="py-8 text-center text-sm text-ds-text-secondary">
        Cargando detalle...
      </div>
      <div v-else-if="detailItem" class="space-y-5">
        <div class="grid grid-cols-1 gap-3 rounded-lg border border-ds-border bg-ds-bg p-4 sm:grid-cols-3">
          <div>
            <p class="text-xs text-ds-text-secondary">Empresa</p>
            <p class="text-sm font-semibold text-ds-text">{{ detailItem.company_name }}</p>
            <p class="font-mono text-xs text-ds-text-secondary">{{ detailItem.company_ruc }}</p>
          </div>
          <div>
            <p class="text-xs text-ds-text-secondary">Ejecutado por</p>
            <p class="text-sm font-medium text-ds-text">{{ detailItem.user_name }}</p>
            <p class="mt-1 text-xs text-ds-text-secondary">
              Inicio: <span class="font-mono">{{ formatEcuadorDateTime(detailItem.started_at) }}</span>
            </p>
          </div>
          <div>
            <p class="text-xs text-ds-text-secondary">Resultado</p>
            <div class="mt-0.5 flex items-center gap-2">
              <Badge :variant="statusVariant(detailItem.status)">{{ statusLabel(detailItem.status) }}</Badge>
              <span class="font-mono text-xs text-ds-text">
                {{ detailItem.total_tables }} tablas / {{ detailItem.total_rows_deleted }} filas
              </span>
            </div>
            <p class="mt-1 text-xs text-ds-text-secondary">
              Fin: <span class="font-mono">{{ formatEcuadorDateTime(detailItem.finished_at) }}</span>
            </p>
          </div>
        </div>

        <div
          v-if="detailItem.error_message"
          class="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger"
        >
          {{ detailItem.error_message }}
        </div>

        <div v-if="groupedDetailSummary.length === 0" class="text-sm text-ds-text-secondary">
          No se eliminaron filas en esta ejecución.
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="group in groupedDetailSummary"
            :key="group.module"
            class="overflow-hidden rounded-lg border border-ds-border"
          >
            <div class="flex items-center justify-between border-b border-ds-border bg-ds-bg px-4 py-2.5">
              <span class="text-xs font-bold uppercase tracking-wider text-ds-text">{{ group.module }}</span>
              <span class="font-mono text-xs text-ds-text-secondary">
                {{ group.totalDeleted }} filas eliminadas
              </span>
            </div>
            <div class="divide-y divide-ds-border">
              <div
                v-for="row in group.rows"
                :key="row.table"
                class="flex items-center justify-between px-4 py-2 text-sm"
              >
                <span class="font-mono text-xs text-ds-text">{{ row.table }}</span>
                <div class="font-mono text-xs text-ds-text-secondary">
                  Previas: {{ row.rows_before }} · Eliminadas:
                  <span class="font-semibold text-ds-text">{{ row.rows_deleted }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <Button variant="outline" @click="detailModalOpen = false">Cerrar</Button>
      </template>
    </Modal>
  </div>
</template>
