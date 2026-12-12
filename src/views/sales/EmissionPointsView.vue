<template>
  <div class="flex w-full flex-1 flex-col space-y-6">
    <template v-if="currentView === 'list'">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Puntos de Emisión"
            subtitle="Series de establecimientos y secuenciales autorizados"
          >
            <template #actions>
              <Button @click="openCreateForm">
                <Plus class="h-4 w-4" />
                <span>Nuevo Punto de Emisión</span>
              </Button>
            </template>
          </PageHeader>
        </div>

        <div class="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-6">
          <div class="relative min-w-[220px] flex-1">
            <Search
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              v-model="searchTerm"
              placeholder="Buscar por descripción, serie o sucursal..."
              class="pl-9"
              @keyup.enter="loadData"
            />
          </div>

          <div class="flex items-center gap-2">
            <Button
              v-if="searchTerm"
              variant="outline"
              @click="searchTerm = ''; loadData()"
            >
              <X class="h-4 w-4" />
              <span>Limpiar</span>
            </Button>
            <Button variant="outline" :loading="loading" @click="loadData">
              <Search class="h-4 w-4" />
              <span>Buscar</span>
            </Button>
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="columns"
              :items="paginatedPoints"
              :loading="loading"
              empty-title="No se encontraron puntos de emisión"
              empty-description="Haz clic en + Nuevo Punto de Emisión en la parte superior para habilitar series de facturación."
            >
          <template #cell-branch="{ item }">
            <div class="flex items-center gap-2.5">
              <Badge variant="primary" class="font-mono">
                {{ item.branch?.code || '001' }}
              </Badge>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-ds-text mb-0">
                  {{ item.branch?.name || 'Sucursal' }}
                </p>
                <p class="text-[11px] text-ds-text-secondary mb-0 truncate">
                  {{ item.branch?.address || 'Sin dirección' }}
                </p>
              </div>
            </div>
          </template>

          <template #cell-description="{ item }">
            <span class="font-semibold text-ds-text">{{ item.description }}</span>
          </template>

          <template #cell-serie="{ item }">
            <Badge variant="neutral" class="font-mono font-semibold">
              {{ item.serie }}
            </Badge>
          </template>

          <template #cell-sequences="{ item }">
            <div class="flex flex-wrap gap-1.5">
              <Badge
                v-for="seq in item.sequences"
                :key="seq.id"
                variant="neutral"
                class="font-mono"
              >
                {{ shortSeqLabel(seq.document_type) }}: #{{ seq.correlative }}
              </Badge>
            </div>
          </template>

          <template #cell-enabled="{ item }">
            <StatusPill :status="item.enabled ? 'ACTIVO' : 'INACTIVO'" />
          </template>

          <template #cell-actions="{ item }">
            <ActionMenu :items="buildRowActions(item)" />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="filteredPoints.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredPoints.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <EmissionPointForm
      v-else-if="currentView === 'form'"
      :initial-data="form"
      :branch-options="branchSelectOptions"
      :is-editing="Boolean(editingPoint)"
      :serie="editingPoint?.serie"
      :saving="saving"
      @submit="submitPoint"
      @cancel="backToList"
    />

    <EmissionPointSequences
      v-else-if="currentView === 'sequences' && selectedPointForSequences"
      :point="selectedPointForSequences"
      :correlatives="editingCorrelative"
      :saving-sequence-id="savingSequenceId"
      @back="backToList"
      @update-correlative="(id, val) => (editingCorrelative[id] = val)"
      @save-sequence="saveSequenceCorrelative"
    />

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Eliminar punto de emisión"
      :message="`¿Estás seguro de eliminar el punto de emisión &quot;${deleteTarget?.serie || ''} - ${deleteTarget?.description || ''}&quot;?`"
      confirm-label="Eliminar"
      :loading="Boolean(deletingId)"
      @confirm="confirmDeletePoint"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import {
  createEmissionPoint,
  deleteEmissionPoint,
  getEmissionPoints,
  updateEmissionPoint,
  updateSequenceCorrelative,
  type CreateEmissionPointPayload,
  type EmissionPointItem,
  type EmissionPointSequence,
} from '@/services/emission-points.service'
import { getBranches, type BranchItem } from '@/services/config.service'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { toastService } from '@/lib/services/toast'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Input from '@/components/ui/Input.vue'
import Pagination from '@/components/ui/Pagination.vue'
import type { SelectOption } from '@/components/ui/Select.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import EmissionPointForm, { type EmissionPointFormState } from './components/EmissionPointForm.vue'
import EmissionPointSequences from './components/EmissionPointSequences.vue'

const authStore = useAuthStore()

const loading = ref(false)
const saving = ref(false)
const savingSequenceId = ref<number | null>(null)
const deletingId = ref<number | null>(null)
const deleteTarget = ref<EmissionPointItem | null>(null)

const currentView = ref<'list' | 'form' | 'sequences'>('list')
const emissionPointsList = ref<EmissionPointItem[]>([])
const branchesList = ref<BranchItem[]>([])
const searchTerm = ref('')
const currentPage = ref(1)
const pageSize = 10

const editingPoint = ref<EmissionPointItem | null>(null)
const selectedPointForSequences = ref<EmissionPointItem | null>(null)
const editingCorrelative = ref<Record<number, number>>({})

const form = ref<EmissionPointFormState>({
  branch_id: null,
  description: '',
  serie: '',
  initial_correlative: 0,
  enabled: true,
})

const columns: DataTableColumn[] = [
  { key: 'branch', label: 'Sucursal / Establecimiento' },
  { key: 'description', label: 'Descripción' },
  { key: 'serie', label: 'Serie', align: 'center' },
  { key: 'sequences', label: 'Secuencias de Documentos' },
  { key: 'enabled', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'right', width: '70px' },
]

const activeCompanyId = () =>
  getActiveCompanyId(authStore.accessInfo?.companyId || authStore.tokenPayload?.company_id)

const getActiveBranchId = (): number | null => {
  try {
    const raw = localStorage.getItem('selectedBranch')
    if (raw) {
      const b = JSON.parse(raw) as { id?: number }
      if (b?.id && Number(b.id) > 0) return Number(b.id)
    }
  } catch {
    // ignore storage parse error
  }
  return null
}

const loadData = async () => {
  loading.value = true
  const companyId = activeCompanyId()
  try {
    const [pts, brs] = await Promise.all([
      getEmissionPoints(companyId),
      getBranches(companyId).catch(() => []),
    ])
    emissionPointsList.value = Array.isArray(pts) ? pts : []
    const branchesData = (brs as { data?: BranchItem[] })?.data || brs || []
    branchesList.value = Array.isArray(branchesData) ? branchesData : []
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al cargar los puntos de emisión'
    toastService.error(msg, 'Error en Punto de Emisión')
  } finally {
    loading.value = false
  }
}

const activeBranches = computed(() =>
  branchesList.value.filter((b: BranchItem) => b.enabled !== false),
)

const branchSelectOptions = computed<SelectOption[]>(() =>
  activeBranches.value.map((b) => ({
    value: b.id,
    label: `${b.code} - ${b.name}${b.isMatrix ? ' (Matriz)' : ''}`,
  })),
)

const filteredPoints = computed(() => {
  let list = emissionPointsList.value
  const activeBranchId = getActiveBranchId()
  if (activeBranchId) {
    list = list.filter((p) => p.branch?.id === activeBranchId)
  }
  if (searchTerm.value.trim()) {
    const term = searchTerm.value.trim().toLowerCase()
    list = list.filter(
      (p) =>
        p.description?.toLowerCase().includes(term) ||
        p.serie?.toLowerCase().includes(term) ||
        p.branch?.name?.toLowerCase().includes(term) ||
        p.branch?.code?.toLowerCase().includes(term),
    )
  }
  return list
})

const paginatedPoints = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredPoints.value.slice(start, start + pageSize)
})

watch(filteredPoints, () => {
  currentPage.value = 1
})

const shortSeqLabel = (docType: string) => {
  if (docType === 'FACTURAS') return 'FAC'
  if (docType === 'NOTAS DE CRÉDITO') return 'NC'
  if (docType === 'GUÍAS DE REMISIÓN') return 'GR'
  return 'ND'
}

const openCreateForm = () => {
  editingPoint.value = null
  const defaultBranch = activeBranches.value[0]
  form.value = {
    branch_id: defaultBranch?.id || null,
    description: '',
    serie: '',
    initial_correlative: 0,
    enabled: true,
  }
  currentView.value = 'form'
}

const openEditForm = (point: EmissionPointItem) => {
  editingPoint.value = point
  form.value = {
    branch_id: point.branch?.id || null,
    description: point.description,
    serie: point.serie,
    initial_correlative: 0,
    enabled: point.enabled,
  }
  currentView.value = 'form'
}

const backToList = () => {
  currentView.value = 'list'
  editingPoint.value = null
  selectedPointForSequences.value = null
}

const submitPoint = async (payloadData: EmissionPointFormState) => {
  if (!payloadData.description.trim()) {
    toastService.warning('Ingresa una descripción para el punto de emisión.', 'Atención')
    return
  }
  if (!payloadData.serie.trim()) {
    toastService.warning('Ingresa la serie de 3 dígitos (ej: 001, 856).', 'Atención')
    return
  }
  if (!editingPoint.value && !payloadData.branch_id) {
    toastService.warning('Selecciona una sucursal para el punto de emisión.', 'Atención')
    return
  }

  saving.value = true
  const companyId = activeCompanyId()
  try {
    if (editingPoint.value) {
      await updateEmissionPoint(
        editingPoint.value.id,
        {
          description: payloadData.description.trim(),
          serie: payloadData.serie.trim(),
          enabled: payloadData.enabled,
        },
        companyId,
      )
      toastService.success('Punto de emisión actualizado con éxito.', 'Puntos de Emisión')
    } else {
      const payload: CreateEmissionPointPayload = {
        branch_id: Number(payloadData.branch_id),
        description: payloadData.description.trim(),
        serie: payloadData.serie.trim(),
        initial_correlative: Number(payloadData.initial_correlative || 0),
      }
      await createEmissionPoint(payload, companyId)
      toastService.success('Punto de emisión y secuencias registradas con éxito.', 'Puntos de Emisión')
    }
    backToList()
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el punto de emisión'
    toastService.error(msg, 'Error en Punto de Emisión')
  } finally {
    saving.value = false
  }
}

const openSequencesView = (point: EmissionPointItem) => {
  selectedPointForSequences.value = point
  editingCorrelative.value = {}
  if (point.sequences) {
    for (const seq of point.sequences) {
      editingCorrelative.value[seq.id] = seq.correlative
    }
  }
  currentView.value = 'sequences'
}

const saveSequenceCorrelative = async (seq: EmissionPointSequence) => {
  const newCorrelative = Number(editingCorrelative.value[seq.id])
  if (Number.isNaN(newCorrelative) || newCorrelative < 0) {
    toastService.warning('El correlativo debe ser un número igual o mayor a 0.', 'Atención')
    return
  }

  savingSequenceId.value = seq.id
  const companyId = activeCompanyId()
  try {
    const updated = await updateSequenceCorrelative(seq.id, newCorrelative, companyId)
    seq.correlative = updated.correlative
    toastService.success(
      `Correlativo de ${seq.document_type} actualizado a ${updated.correlative}.`,
      'Puntos de Emisión',
    )
    await loadData()
    if (selectedPointForSequences.value) {
      const refreshed = emissionPointsList.value.find(
        (p) => p.id === selectedPointForSequences.value?.id,
      )
      if (refreshed) selectedPointForSequences.value = refreshed
    }
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al actualizar el correlativo'
    toastService.error(msg, 'Error en Punto de Emisión')
  } finally {
    savingSequenceId.value = null
  }
}

const confirmDeletePoint = async () => {
  if (!deleteTarget.value) return
  deletingId.value = deleteTarget.value.id
  try {
    await deleteEmissionPoint(deleteTarget.value.id, activeCompanyId())
    toastService.success('Punto de emisión eliminado correctamente.', 'Puntos de Emisión')
    deleteTarget.value = null
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al eliminar el punto de emisión'
    toastService.error(msg, 'Error en Punto de Emisión')
  } finally {
    deletingId.value = null
  }
}

const buildRowActions = (point: EmissionPointItem): UiActionMenuItem[] => [
  {
    label: 'Secuencias de Emisión',
    icon: FileText,
    onClick: () => openSequencesView(point),
  },
  {
    label: 'Editar Serie',
    icon: Pencil,
    onClick: () => openEditForm(point),
  },
  { divider: true },
  {
    label: 'Eliminar',
    icon: Trash2,
    danger: true,
    disabled: deletingId.value === point.id,
    onClick: () => {
      deleteTarget.value = point
    },
  },
]

const handleBranchChanged = () => {
  loadData()
}

onMounted(() => {
  loadData()
  window.addEventListener('deskounta:branch-changed', handleBranchChanged)
  window.addEventListener('storage', handleBranchChanged)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:branch-changed', handleBranchChanged)
  window.removeEventListener('storage', handleBranchChanged)
})
</script>
