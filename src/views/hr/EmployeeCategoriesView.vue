<template>
  <div class="flex w-full flex-1 flex-col space-y-6">
    <template v-if="!formState.isOpen.value">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Categorías y Cargos"
            subtitle="Puestos de trabajo, especialidades operativas y comisión sugerida por servicio"
          >
            <template #actions>
              <Button @click="onOpenCreate">
                <Plus class="h-4 w-4" />
                <span>Nuevo Cargo</span>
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
              v-model="list.search.value"
              placeholder="Buscar categoría o cargo..."
              class="pl-9"
            />
          </div>

          <Button
            v-if="list.search.value"
            variant="outline"
            @click="list.search.value = ''"
          >
            <X class="h-4 w-4" />
            <span>Limpiar</span>
          </Button>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="columns"
              :items="list.paginatedItems.value"
              :loading="list.loading.value"
              empty-title="Sin cargos registrados"
              empty-description="No hay cargos registrados coincidentes con tu búsqueda."
            >
          <template #cell-name="{ item }">
            <span class="font-semibold text-ds-text">{{ item.name }}</span>
          </template>

          <template #cell-description="{ item }">
            <span class="text-xs text-ds-text-secondary">
              {{ item.description || 'Sin descripción' }}
            </span>
          </template>

          <template #cell-default_commission_rate="{ item }">
            <span class="font-mono text-xs font-semibold text-ds-text">
              {{ item.default_commission_rate }}%
            </span>
          </template>

          <template #cell-active="{ item }">
            <StatusPill
              :status="item.active ? 'ACTIVO' : 'INACTIVO'"
              clickable
              @click="onToggleStatus(item)"
            />
          </template>

          <template #cell-actions="{ item }">
            <ActionMenu
              :items="[
                { label: 'Ver Detalle', icon: Eye, onClick: () => onOpenView(item) },
                { label: 'Editar Cargo', icon: Pencil, onClick: () => onOpenEdit(item) },
                { divider: true },
                { label: 'Eliminar Cargo', icon: Trash2, danger: true, onClick: () => askDelete(item) },
              ]"
            />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="list.totalItems.value > 0"
            v-model:page="list.page.value"
            :page-size="list.pageSize.value"
            :total-items="list.totalItems.value"
            class="mt-4"
          />
        </div>
      </Card>
    </template>

    <EmployeeCategoryForm
      v-else
      :initial-data="formData"
      :is-editing="formState.isEditing.value"
      :is-read-only="formState.isReadOnly.value"
      :saving="formState.saving.value"
      @submit="saveCategory"
      @cancel="formState.close()"
    />

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Eliminar cargo"
      :message="`¿Estás seguro de eliminar el cargo &quot;${deleteTarget?.name || ''}&quot;?`"
      confirm-label="Eliminar"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import {
  createEmployeeCategory,
  deleteEmployeeCategory,
  getEmployeeCategories,
  toggleEmployeeCategoryStatus,
  updateEmployeeCategory,
  type EmployeeCategoryItem,
} from '@/services/hr.service'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { toastService } from '@/lib/services/toast'
import { useCrudList } from '@/composables/useCrudList'
import { useFormState } from '@/composables/useFormState'
import ActionMenu from '@/components/ui/ActionMenu.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Input from '@/components/ui/Input.vue'
import Pagination from '@/components/ui/Pagination.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import EmployeeCategoryForm, {
  type EmployeeCategoryFormState,
} from './components/EmployeeCategoryForm.vue'

const authStore = useAuthStore()
const categoriesList = ref<EmployeeCategoryItem[]>([])
const formState = useFormState<number>()
const deleteTarget = ref<EmployeeCategoryItem | null>(null)
const deleting = ref(false)

const formData = ref<EmployeeCategoryFormState>({
  name: '',
  description: '',
  default_commission_rate: 0,
  active: true,
})

const columns: DataTableColumn[] = [
  { key: 'name', label: 'Nombre del Cargo' },
  { key: 'description', label: 'Descripción' },
  { key: 'default_commission_rate', label: 'Comisión Sugerida (%)', align: 'center' },
  { key: 'active', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'right', width: '70px' },
]

const list = useCrudList(categoriesList, {
  pageSize: 15,
  searchPredicate: (c, q) =>
    c.name.toLowerCase().includes(q) ||
    Boolean(c.description && c.description.toLowerCase().includes(q)),
})

const activeCompanyId = () =>
  getActiveCompanyId(authStore.accessInfo?.companyId || authStore.tokenPayload?.company_id)

const loadData = async () => {
  list.loading.value = true
  try {
    categoriesList.value = await getEmployeeCategories(activeCompanyId()).catch(() => [])
  } catch {
    toastService.error('Error al cargar cargos y categorías')
  } finally {
    list.loading.value = false
  }
}

const onOpenCreate = () => {
  formData.value = { name: '', description: '', default_commission_rate: 0, active: true }
  formState.openCreate()
}

const onOpenEdit = (cat: EmployeeCategoryItem) => {
  formData.value = {
    name: cat.name,
    description: cat.description || '',
    default_commission_rate: Number(cat.default_commission_rate || 0),
    active: cat.active,
  }
  formState.openEdit(cat.id)
}

const onOpenView = (cat: EmployeeCategoryItem) => {
  onOpenEdit(cat)
  formState.openView(cat.id)
}

const saveCategory = async (payload: EmployeeCategoryFormState) => {
  formState.saving.value = true
  const companyId = activeCompanyId()
  try {
    if (formState.isEditing.value && formState.editingId.value) {
      await updateEmployeeCategory(formState.editingId.value, payload, companyId)
      toastService.success('Cargo actualizado exitosamente.', 'Configuración')
    } else {
      await createEmployeeCategory(payload, companyId)
      toastService.success('Cargo registrado exitosamente.', 'Configuración')
    }
    formState.close()
    await loadData()
  } catch (err: unknown) {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el cargo.'
    toastService.error(message)
  } finally {
    formState.saving.value = false
  }
}

const onToggleStatus = async (cat: EmployeeCategoryItem) => {
  try {
    await toggleEmployeeCategoryStatus(cat.id, activeCompanyId())
    cat.active = !cat.active
    toastService.success(`Estado de "${cat.name}" actualizado.`)
  } catch {
    toastService.error('Error al cambiar estado del cargo.')
  }
}

const askDelete = (cat: EmployeeCategoryItem) => {
  deleteTarget.value = cat
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteEmployeeCategory(deleteTarget.value.id, activeCompanyId())
    toastService.success('Cargo eliminado.')
    deleteTarget.value = null
    await loadData()
  } catch (err: unknown) {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se puede eliminar el cargo si tiene empleados asignados.'
    toastService.error(message)
  } finally {
    deleting.value = false
  }
}

const closeForm = () => formState.close()

onMounted(() => {
  loadData()
  window.addEventListener('deskounta:reset-view', closeForm)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeForm)
})
</script>
