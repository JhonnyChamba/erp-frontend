<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  Eye,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
} from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Badge from '@/components/ui/Badge.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import WorkOrderForm from './components/WorkOrderForm.vue'
import WorkOrderTicketModal from './components/WorkOrderTicketModal.vue'
import WorkOrderStatusModal from './components/WorkOrderStatusModal.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { DEFAULT_TAX_RATE } from '@/lib/services/tax-calculation'
import { toastService } from '@/lib/services/toast'
import {
  technicalServiceService,
  type WorkOrder,
  type WorkOrderFilters,
} from '@/services/technical-service.service'
import { getCustomers, type CustomerItem } from '@/services/contacts.service'
import { getEmployees, type EmployeeItem } from '@/services/hr.service'
import { getBranches, type BranchItem } from '@/services/config.service'
import {
  formatStatusLabel,
  getPriorityBadgeVariant,
  getStatusBadgeVariant,
  initialWorkOrderForm,
  type WorkOrderFormData,
} from './work-orders.types'

const loading = ref(false)
const saving = ref(false)
const isFormOpen = ref(false)
const isEditing = ref(false)
const isReadOnly = ref(false)
const editingId = ref<number | null>(null)

const orders = ref<WorkOrder[]>([])
const customers = ref<CustomerItem[]>([])
const employees = ref<EmployeeItem[]>([])
const branches = ref<BranchItem[]>([])
const form = ref<WorkOrderFormData>(initialWorkOrderForm())

const filters = ref<WorkOrderFilters>({
  search: '',
  status: '',
  priority: '',
  service_type: '',
  branch_id: undefined,
})

const ticketModalOpen = ref(false)
const selectedTicketOrder = ref<WorkOrder | null>(null)

const statusModalOpen = ref(false)
const selectedStatusOrder = ref<WorkOrder | null>(null)
const newStatus = ref('RECIBIDO')
const statusNotes = ref('')
const savingStatus = ref(false)

const deleteDialogOpen = ref(false)
const orderToDelete = ref<WorkOrder | null>(null)
const deleting = ref(false)

const activeCompanyName = computed(() => {
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const comp = JSON.parse(raw) as { razon_social?: string; nombre_comercial?: string }
      return comp?.razon_social || comp?.nombre_comercial || 'Deskounta Service'
    }
  } catch {
    // ignore storage errors
  }
  return 'Deskounta Service'
})

let searchTimeout: ReturnType<typeof setTimeout> | null = null
const debouncedSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    void loadOrders()
  }, 350)
}

const hasActiveFilters = computed(() =>
  Boolean(
    filters.value.search ||
      filters.value.status ||
      filters.value.priority ||
      filters.value.service_type ||
      filters.value.branch_id,
  ),
)

const resetFilters = () => {
  filters.value = {
    search: '',
    status: '',
    priority: '',
    service_type: '',
    branch_id: undefined,
  }
  void loadOrders()
}

const loadOrders = async () => {
  loading.value = true
  try {
    const res = await technicalServiceService.list(filters.value)
    orders.value = res.items || []
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cargar las órdenes de servicio técnico')
  } finally {
    loading.value = false
  }
}

const loadAuxiliaryData = async () => {
  try {
    const companyId = getActiveCompanyId()
    const [custs, emps, branchRes] = await Promise.all([
      getCustomers(companyId).catch(() => []),
      getEmployees().catch(() => []),
      getBranches(companyId).catch(() => []),
    ])
    customers.value = Array.isArray(custs) ? custs : []
    employees.value = Array.isArray(emps) ? emps : []
    branches.value = Array.isArray(branchRes)
      ? branchRes
      : (branchRes as { data?: BranchItem[] })?.data || []
  } catch (err) {
    console.error('Error cargando catálogos auxiliares', err)
  }
}

const openCreateForm = async () => {
  isEditing.value = false
  isReadOnly.value = false
  editingId.value = null
  form.value = initialWorkOrderForm()

  if (branches.value.length > 0 && branches.value[0]?.id) {
    form.value.branch_id = branches.value[0].id
  }

  try {
    form.value.order_number = await technicalServiceService.getNextOrderNumber()
  } catch {
    form.value.order_number = 'OT-0001'
  }

  isFormOpen.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const openEditForm = async (order: WorkOrder) => {
  isReadOnly.value = false
  try {
    const detail = await technicalServiceService.getById(order.id)
    isEditing.value = true
    editingId.value = detail.id
    form.value = {
      order_number: detail.order_number,
      branch_id: detail.branch_id || undefined,
      customer_id: detail.customer_id || null,
      customer_name: detail.customer_name,
      customer_phone: detail.customer_phone || '',
      customer_email: detail.customer_email || '',
      technician_id: detail.technician_id || null,
      technician_name: detail.technician_name || '',
      service_type: detail.service_type,
      priority: detail.priority,
      equipment_type: detail.equipment_type,
      brand: detail.brand,
      model: detail.model || '',
      serial_number: detail.serial_number || '',
      color: detail.color || '',
      security_pin: detail.security_pin || '',
      accessories: detail.accessories || '',
      physical_condition: detail.physical_condition || '',
      reported_failure: detail.reported_failure,
      technical_diagnosis: detail.technical_diagnosis || '',
      solution_applied: detail.solution_applied || '',
      estimated_delivery_date: (detail.estimated_delivery_date || '').substring(0, 10),
      warranty_days: detail.warranty_days || 30,
      labor_cost: Number(detail.base_labor_cost || 0),
      advance_payment: Number(detail.advance_payment || 0),
      notes: detail.notes || '',
      items: (detail.items || []).map((it) => ({
        item_type: it.item_type,
        product_id: it.product_id,
        code: it.code,
        description: it.description,
        quantity: Number(it.quantity || 1),
        unit_price: Number(it.unit_price || 0),
        tax_rate: Number(it.tax_rate ?? DEFAULT_TAX_RATE),
        warranty_days: Number(it.warranty_days || 0),
        notes: it.notes,
      })),
    }
    isFormOpen.value = true
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al obtener el detalle de la orden')
  }
}

const openViewForm = async (order: WorkOrder) => {
  await openEditForm(order)
  isReadOnly.value = true
}

const closeForm = () => {
  isFormOpen.value = false
  isEditing.value = false
  isReadOnly.value = false
  editingId.value = null
}

const submitForm = async () => {
  if (isReadOnly.value) return
  if (!form.value.customer_id) {
    toastService.warning('Por favor seleccione un cliente registrado')
    return
  }
  if (!form.value.customer_name.trim()) {
    toastService.warning('Por favor ingrese el nombre del cliente')
    return
  }
  if (!form.value.brand.trim() || !form.value.reported_failure.trim()) {
    toastService.warning('Por favor ingrese la marca del equipo y la falla reportada')
    return
  }

  const laborTax = Number(form.value.labor_cost || 0) * (DEFAULT_TAX_RATE / 100)
  const itemsTax = form.value.items.reduce((sum, it) => {
    const base = Number(it.quantity || 0) * Number(it.unit_price || 0)
    return sum + base * (Number(it.tax_rate || 0) / 100)
  }, 0)

  saving.value = true
  try {
    const payload = {
      branch_id: form.value.branch_id || null,
      customer_id: form.value.customer_id,
      customer_name: form.value.customer_name,
      customer_phone: form.value.customer_phone,
      customer_email: form.value.customer_email,
      technician_id: form.value.technician_id || null,
      technician_name: form.value.technician_name,
      service_type: form.value.service_type,
      priority: form.value.priority,
      equipment_type: form.value.equipment_type,
      brand: form.value.brand,
      model: form.value.model,
      serial_number: form.value.serial_number,
      color: form.value.color,
      security_pin: form.value.security_pin,
      accessories: form.value.accessories,
      physical_condition: form.value.physical_condition,
      reported_failure: form.value.reported_failure,
      technical_diagnosis: form.value.technical_diagnosis,
      solution_applied: form.value.solution_applied,
      estimated_delivery_date: form.value.estimated_delivery_date || null,
      warranty_days: Number(form.value.warranty_days) || 0,
      labor_cost: Number(form.value.labor_cost) || 0,
      tax_amount: Math.round((laborTax + itemsTax) * 100) / 100,
      advance_payment: Number(form.value.advance_payment) || 0,
      notes: form.value.notes,
      items: form.value.items.map((it) => ({
        item_type: it.item_type,
        description: it.description,
        quantity: it.quantity,
        unit_price: it.unit_price,
      })),
    }

    if (isEditing.value && editingId.value) {
      await technicalServiceService.update(editingId.value, payload)
      toastService.success('Orden de trabajo actualizada con éxito')
    } else {
      await technicalServiceService.create(payload)
      toastService.success('Orden de servicio técnico registrada exitosamente')
    }

    closeForm()
    await loadOrders()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al procesar la orden de trabajo')
  } finally {
    saving.value = false
  }
}

const askDelete = (order: WorkOrder) => {
  orderToDelete.value = order
  deleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!orderToDelete.value) return
  deleting.value = true
  try {
    await technicalServiceService.delete(orderToDelete.value.id)
    toastService.success('Orden de trabajo eliminada correctamente')
    deleteDialogOpen.value = false
    orderToDelete.value = null
    await loadOrders()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'No se pudo eliminar la orden')
  } finally {
    deleting.value = false
  }
}

const openTicketModal = (order: WorkOrder) => {
  selectedTicketOrder.value = order
  ticketModalOpen.value = true
}

const openStatusModal = (order: WorkOrder) => {
  selectedStatusOrder.value = order
  newStatus.value = order.status
  statusNotes.value = ''
  statusModalOpen.value = true
}

const saveStatusChange = async () => {
  if (!selectedStatusOrder.value) return
  savingStatus.value = true
  try {
    await technicalServiceService.updateStatus(
      selectedStatusOrder.value.id,
      newStatus.value,
      statusNotes.value,
    )
    toastService.success('Estado actualizado correctamente')
    statusModalOpen.value = false
    await loadOrders()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al actualizar el estado')
  } finally {
    savingStatus.value = false
  }
}

const getOrderMenuItems = (order: WorkOrder): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => void openViewForm(order) },
  { label: 'Imprimir Ticket / Orden', icon: Printer, onClick: () => openTicketModal(order) },
  { label: 'Cambiar Estado', icon: RefreshCw, onClick: () => openStatusModal(order) },
  { divider: true },
  { label: 'Editar Orden', icon: Pencil, onClick: () => void openEditForm(order) },
  {
    label: 'Eliminar Orden',
    icon: Trash2,
    danger: true,
    onClick: () => askDelete(order),
  },
]

const closeWorkOrderForm = () => {
  isFormOpen.value = false
}

const handleBranchChanged = () => {
  void loadOrders()
}

onMounted(() => {
  void loadOrders()
  void loadAuxiliaryData()
  window.addEventListener('deskounta:reset-view', closeWorkOrderForm)
  window.addEventListener('deskounta:branch-changed', handleBranchChanged)
  window.addEventListener('storage', handleBranchChanged)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeWorkOrderForm)
  window.removeEventListener('deskounta:branch-changed', handleBranchChanged)
  window.removeEventListener('storage', handleBranchChanged)
})
const currentPage = ref(1)
const pageSize = 10

const statusFilterOptions = [
  { value: '', label: 'Estado: Todos' },
  { value: 'RECIBIDO', label: 'Recibido' },
  { value: 'EN_DIAGNOSTICO', label: 'En Diagnóstico' },
  { value: 'PRESUPUESTADO', label: 'Presupuestado' },
  { value: 'APROBADO', label: 'Aprobado' },
  { value: 'EN_REPARACION', label: 'En Reparación' },
  { value: 'EN_ESPERA_REPUESTOS', label: 'Espera Repuestos' },
  { value: 'LISTO_ENTREGA', label: 'Listo p/ Entrega' },
  { value: 'ENTREGADO', label: 'Entregado' },
  { value: 'CANCELADO', label: 'Cancelado' },
]

const priorityFilterOptions = [
  { value: '', label: 'Prioridad: Todas' },
  { value: 'BAJA', label: 'Baja' },
  { value: 'MEDIA', label: 'Media' },
  { value: 'ALTA', label: 'Alta' },
  { value: 'URGENTE', label: 'Urgente' },
]

const serviceTypeFilterOptions = [
  { value: '', label: 'Servicio: Todos' },
  { value: 'REPARACION', label: 'Reparación' },
  { value: 'MANTENIMIENTO_PREVENTIVO', label: 'Mantenimiento Prev.' },
  { value: 'DIAGNOSTICO', label: 'Solo Diagnóstico' },
  { value: 'GARANTIA', label: 'Garantía' },
]

const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return orders.value.slice(start, start + pageSize)
})

watch(orders, () => {
  currentPage.value = 1
})

const workOrderColumns: DataTableColumn[] = [
  { key: 'order_number', label: 'N° Orden' },
  { key: 'customer_name', label: 'Cliente' },
  { key: 'equipment_type', label: 'Equipo Electrónico' },
  { key: 'reported_failure', label: 'Falla / Diagnóstico' },
  { key: 'technician_name', label: 'Técnico' },
  { key: 'priority', label: 'Prioridad', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'total_amount', label: 'Total / Saldo', align: 'right' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="!isFormOpen">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Órdenes de Trabajo & Servicio Técnico"
            subtitle="Control de recepción, diagnóstico, reparaciones y entregas"
          >
            <template #actions>
              <Button type="button" variant="primary" @click="openCreateForm">
                <Plus class="h-4 w-4" />
                Nueva Orden de Trabajo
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
              v-model="filters.search"
              placeholder="Buscar por N° Orden, cliente, equipo, serie o falla..."
              class="pl-9"
              @input="debouncedSearch"
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filters.status"
              :options="statusFilterOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
              @update:model-value="loadOrders"
            />
          </div>

          <div class="w-full sm:w-40">
            <SearchableSelect
              v-model="filters.priority"
              :options="priorityFilterOptions"
              placeholder="Prioridad..."
              search-placeholder="Buscar prioridad..."
              @update:model-value="loadOrders"
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filters.service_type"
              :options="serviceTypeFilterOptions"
              placeholder="Servicio..."
              search-placeholder="Buscar servicio..."
              @update:model-value="loadOrders"
            />
          </div>

          <Button v-if="hasActiveFilters" type="button" variant="outline" @click="resetFilters">
            <RotateCcw class="h-4 w-4" />
            Limpiar
          </Button>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="workOrderColumns"
              :items="paginatedOrders"
              :loading="loading"
              empty-title="No se encontraron órdenes de servicio técnico"
              empty-description="Haz clic en Nueva Orden de Trabajo en la parte superior para registrar la primera."
            >
          <template #mobile-card="{ item: order }">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div class="min-w-0 flex-1">
                <div class="font-mono text-xs font-semibold text-[var(--color-primary)]">
                  {{ order.order_number }}
                </div>
                <div class="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {{ formatDateShort(order.entry_date) }} • {{ order.technician_name || 'Por Asignar' }}
                </div>
              </div>
              <ActionMenu :items="getOrderMenuItems(order)" />
            </div>

            <div class="mt-3 space-y-2 text-xs">
              <div>
                <div class="font-medium text-[var(--text-primary)]">{{ order.customer_name }}</div>
                <div class="text-[var(--text-secondary)]">
                  {{ order.brand }} {{ order.model || '' }} ({{ order.equipment_type }})
                </div>
              </div>
              <div class="text-[var(--text-secondary)]">{{ order.reported_failure }}</div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div class="flex items-center gap-1.5">
                  <Badge :variant="getPriorityBadgeVariant(order.priority)">
                    {{ order.priority }}
                  </Badge>
                  <Badge :variant="getStatusBadgeVariant(order.status)">
                    {{ formatStatusLabel(order.status) }}
                  </Badge>
                </div>
                <div class="text-right font-mono">
                  <div class="font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(Number(order.total_amount || 0)) }}
                  </div>
                  <div
                    v-if="Number(order.pending_balance) > 0"
                    class="text-[11px] font-medium text-[var(--color-danger)]"
                  >
                    Saldo: {{ formatMoney(Number(order.pending_balance)) }}
                  </div>
                </div>
              </div>
            </div>
          </template>

          <template #cell-order_number="{ item: order }">
            <div class="whitespace-nowrap">
              <div class="font-mono text-xs font-semibold text-[var(--color-primary)]">
                {{ order.order_number }}
              </div>
              <div class="text-[11px] text-[var(--text-secondary)]">
                {{ formatDateShort(order.entry_date) }}
              </div>
            </div>
          </template>
          <template #cell-customer_name="{ item: order }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">{{ order.customer_name }}</div>
              <div class="flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <Phone class="h-3 w-3" />
                <span>{{ order.customer_phone || 'Sin teléfono' }}</span>
              </div>
            </div>
          </template>
          <template #cell-equipment_type="{ item: order }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">
                {{ order.brand }} {{ order.model || '' }}
              </div>
              <div class="text-[11px] text-[var(--text-secondary)]">
                {{ order.equipment_type }}
                <span v-if="order.serial_number" class="font-mono">
                  | S/N: {{ order.serial_number }}
                </span>
              </div>
            </div>
          </template>
          <template #cell-reported_failure="{ item: order }">
            <div class="max-w-[220px]">
              <div class="truncate text-xs text-[var(--text-primary)]" :title="order.reported_failure">
                {{ order.reported_failure }}
              </div>
              <div
                v-if="order.technical_diagnosis"
                class="truncate text-[11px] text-[var(--text-secondary)]"
              >
                Diag: {{ order.technical_diagnosis }}
              </div>
            </div>
          </template>
          <template #cell-technician_name="{ item: order }">
            <div class="flex items-center gap-1.5 whitespace-nowrap text-xs text-[var(--text-primary)]">
              <User class="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>{{ order.technician_name || 'Por Asignar' }}</span>
            </div>
          </template>
          <template #cell-priority="{ item: order }">
            <Badge :variant="getPriorityBadgeVariant(order.priority)">
              {{ order.priority }}
            </Badge>
          </template>
          <template #cell-status="{ item: order }">
            <Badge :variant="getStatusBadgeVariant(order.status)">
              {{ formatStatusLabel(order.status) }}
            </Badge>
          </template>
          <template #cell-total_amount="{ item: order }">
            <div class="whitespace-nowrap text-right">
              <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {{ formatMoney(Number(order.total_amount || 0)) }}
              </div>
              <div
                v-if="Number(order.pending_balance) > 0"
                class="font-mono text-[11px] font-medium text-[var(--color-danger)]"
              >
                Saldo: {{ formatMoney(Number(order.pending_balance)) }}
              </div>
              <div v-else class="text-[11px] text-[var(--color-success)]">Pagado</div>
            </div>
          </template>
          <template #cell-actions="{ item: order }">
            <ActionMenu :items="getOrderMenuItems(order)" />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="orders.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="orders.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <WorkOrderForm
      v-else
      :form="form"
      :is-editing="isEditing"
      :is-read-only="isReadOnly"
      :saving="saving"
      :customers="customers"
      :employees="employees"
      :branches="branches"
      @close="closeForm"
      @submit="submitForm"
    />

    <WorkOrderTicketModal
      :open="ticketModalOpen"
      :order="selectedTicketOrder"
      :company-name="activeCompanyName"
      @close="ticketModalOpen = false"
    />

    <WorkOrderStatusModal
      :open="statusModalOpen"
      :order="selectedStatusOrder"
      :status="newStatus"
      :notes="statusNotes"
      :saving="savingStatus"
      @close="statusModalOpen = false"
      @update:status="newStatus = $event"
      @update:notes="statusNotes = $event"
      @save="saveStatusChange"
    />

    <ConfirmDialog
      :open="deleteDialogOpen"
      title="Eliminar Orden de Trabajo"
      :message="`¿Está seguro de eliminar la orden de trabajo ${orderToDelete?.order_number || ''}?`"
      confirm-label="Eliminar"
      variant="danger"
      :loading="deleting"
      @cancel="deleteDialogOpen = false"
      @confirm="confirmDelete"
    />
  </div>
</template>
