<template>
  <div class="flex w-full flex-1 flex-col space-y-6">
    <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
      <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
        <PageHeader
          title="Órdenes de Cita & Recepción"
          subtitle="Seguimiento de citas programadas, atención y facturación"
        >
          <template #actions>
            <Button @click="router.push('/citas/calendario')">
              <Calendar class="h-4 w-4" />
              <span>Ver Calendario</span>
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
            v-model="searchQuery"
            placeholder="Buscar orden, cliente o especialista..."
            class="pl-9"
            @update:model-value="debouncedSearch"
          />
        </div>

        <div class="w-full sm:w-44">
          <SearchableSelect
            v-model="filterStatus"
            :options="statusOptions"
            placeholder="Estado..."
            search-placeholder="Buscar estado..."
            @update:model-value="loadOrders"
          />
        </div>

        <div class="w-full sm:w-52">
          <SearchableSelect
            v-model="filterEmployeeValue"
            :options="specialistOptions"
            placeholder="Especialista..."
            search-placeholder="Buscar especialista..."
            @update:model-value="(v) => onSpecialistChange(String(v))"
          />
        </div>

        <div class="w-full sm:w-40">
          <Input
            v-model="filterStartDate"
            type="date"
            @update:model-value="loadOrders"
          />
        </div>

        <div class="w-full sm:w-40">
          <Input
            v-model="filterEndDate"
            type="date"
            @update:model-value="loadOrders"
          />
        </div>
      </div>

      <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
        <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
          <DataTable
            :columns="columns"
            :items="paginatedOrders"
            :loading="loading"
            empty-title="No se encontraron órdenes de cita"
            empty-description="No hay registros con los filtros seleccionados. Agenda nuevas citas desde Ver Calendario."
          >
        <template #cell-order_number="{ item }">
          <Badge variant="primary" class="font-mono">
            {{ item.order_number }}
          </Badge>
        </template>

        <template #cell-appointment_date="{ item }">
          <div class="font-semibold text-ds-text text-xs">{{ item.appointment_date }}</div>
          <div class="text-[11px] font-mono text-ds-text-secondary">
            {{ formatTime(item.start_time) }} - {{ formatTime(item.end_time) }}
          </div>
        </template>

        <template #cell-customer="{ item }">
          <div class="font-semibold text-ds-text text-xs">
            {{ item.customer?.razon_social || item.customer?.nombre_comercial }}
          </div>
          <div class="text-[11px] font-mono text-ds-text-secondary">
            {{ item.customer?.num_document }}
          </div>
        </template>

        <template #cell-employee="{ item }">
          <div class="flex items-center gap-2 text-xs font-medium text-ds-text">
            <span class="h-2.5 w-2.5 rounded-full bg-ds-primary shrink-0" />
            <span>{{ item.employee?.first_name }} {{ item.employee?.last_name }}</span>
          </div>
        </template>

        <template #cell-services="{ item }">
          <div class="text-xs text-ds-text truncate max-w-[240px]">
            {{ getServicesList(item) }}
          </div>
          <div class="text-[11px] text-ds-text-secondary">
            {{ getTotalDuration(item) }} min de atención
          </div>
        </template>

        <template #cell-status="{ item }">
          <Badge :variant="getStatusVariant(item.status)">
            {{ item.status }}
          </Badge>
        </template>

        <template #cell-total_estimated="{ item }">
          <span class="font-mono font-semibold text-ds-text">
            {{ formatMoney(item.total_estimated) }}
          </span>
        </template>

        <template #cell-actions="{ item }">
          <ActionMenu :items="buildRowActions(item)" />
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

    <AppointmentTicketModal :order="ticketOrder" @close="ticketOrder = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Calendar, CheckCircle, Play, Printer, Receipt, Search, XCircle } from 'lucide-vue-next'
import { appointmentsService, type Appointment } from '@/services/appointments.service'
import { getEmployees, type EmployeeItem } from '@/services/hr.service'
import { formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import Badge, { type BadgeVariant } from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Input from '@/components/ui/Input.vue'
import { type SelectOption } from '@/components/ui/Select.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Pagination from '@/components/ui/Pagination.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppointmentTicketModal from './components/AppointmentTicketModal.vue'

const router = useRouter()

const loading = ref(false)
const searchQuery = ref('')
const filterStatus = ref('')
const filterEmployeeId = ref<number | null>(null)
const filterStartDate = ref('')
const filterEndDate = ref('')

const orders = ref<Appointment[]>([])
const currentPage = ref(1)
const pageSize = 10

const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return orders.value.slice(start, start + pageSize)
})

watch(orders, () => {
  currentPage.value = 1
})
const specialists = ref<EmployeeItem[]>([])
const ticketOrder = ref<Appointment | null>(null)

let debounceTimeout: ReturnType<typeof setTimeout> | null = null

const columns: DataTableColumn[] = [
  { key: 'order_number', label: 'Orden #' },
  { key: 'appointment_date', label: 'Fecha & Hora' },
  { key: 'customer', label: 'Cliente' },
  { key: 'employee', label: 'Especialista' },
  { key: 'services', label: 'Servicios' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'total_estimated', label: 'Total', align: 'right' },
  { key: 'actions', label: 'Acciones', align: 'right', width: '70px' },
]

const statusOptions: SelectOption[] = [
  { value: '', label: 'Todos los Estados' },
  { value: 'PROGRAMADA', label: 'Programada' },
  { value: 'CONFIRMADA', label: 'Confirmada' },
  { value: 'EN_ATENCION', label: 'En Atención' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'FACTURADA', label: 'Facturada' },
  { value: 'CANCELADA', label: 'Cancelada' },
]

const specialistOptions = computed<SelectOption[]>(() => [
  { value: '', label: 'Todas las Especialistas' },
  ...specialists.value.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name} (${emp.category?.name || 'General'})`,
  })),
])

const filterEmployeeValue = computed(() =>
  filterEmployeeId.value ? String(filterEmployeeId.value) : '',
)

const onSpecialistChange = (val: string) => {
  const num = Number(val)
  filterEmployeeId.value = Number.isFinite(num) && num > 0 ? num : null
  loadOrders()
}

const debouncedSearch = () => {
  if (debounceTimeout) clearTimeout(debounceTimeout)
  debounceTimeout = setTimeout(() => {
    loadOrders()
  }, 300)
}

const loadOrders = async () => {
  loading.value = true
  try {
    orders.value = await appointmentsService.list({
      status: filterStatus.value || undefined,
      employeeId: filterEmployeeId.value || undefined,
      startDate: filterStartDate.value || undefined,
      endDate: filterEndDate.value || undefined,
      search: searchQuery.value || undefined,
    })
  } catch (err) {
    console.error('Error loading orders:', err)
  } finally {
    loading.value = false
  }
}

const loadSpecialists = async () => {
  try {
    specialists.value = await getEmployees(undefined, { acceptsAppointments: true, status: 'ACTIVO' })
  } catch (err) {
    console.error('Error loading specialists:', err)
  }
}

const updateStatus = async (order: Appointment, newStatus: string) => {
  try {
    const updated = await appointmentsService.changeStatus(order.id, newStatus)
    order.status = updated.status
    toastService.success(
      `La orden ${order.order_number} ahora está en estado ${newStatus}.`,
      'Estado Actualizado',
    )
  } catch {
    toastService.error('No se pudo actualizar el estado.')
  }
}

const goToBilling = (order: Appointment) => {
  router.push({
    path: '/ventas/facturas',
    query: {
      customerId: String(order.customer_id),
      appointmentId: String(order.id),
      orderNumber: order.order_number,
    },
  })
}

const buildRowActions = (order: Appointment): UiActionMenuItem[] => [
  {
    label: 'Imprimir Ticket de Orden',
    icon: Printer,
    onClick: () => {
      ticketOrder.value = order
    },
  },
  {
    label: 'Cobrar en Facturación',
    icon: Receipt,
    visible: order.status !== 'FACTURADA' && order.status !== 'CANCELADA',
    onClick: () => goToBilling(order),
  },
  { divider: true },
  {
    label: 'Marcar como Confirmada',
    icon: CheckCircle,
    visible: order.status === 'PROGRAMADA',
    onClick: () => updateStatus(order, 'CONFIRMADA'),
  },
  {
    label: 'Pasar a "En Atención"',
    icon: Play,
    visible: ['PROGRAMADA', 'CONFIRMADA'].includes(order.status),
    onClick: () => updateStatus(order, 'EN_ATENCION'),
  },
  {
    label: 'Marcar como Finalizada',
    icon: CheckCircle,
    visible: order.status === 'EN_ATENCION',
    onClick: () => updateStatus(order, 'FINALIZADA'),
  },
  {
    label: 'Cancelar Cita',
    icon: XCircle,
    danger: true,
    visible: order.status !== 'CANCELADA',
    onClick: () => updateStatus(order, 'CANCELADA'),
  },
]

const getServicesList = (order: Appointment) =>
  (order.items || []).map((i) => i.service_name).join(', ') || 'Sin servicios'

const getTotalDuration = (order: Appointment) =>
  (order.items || []).reduce((acc, it) => acc + (it.duration_minutes || 30), 0)

const formatTime = (timeStr?: string) => (timeStr ? timeStr.substring(0, 5) : '')

const getStatusVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'PROGRAMADA':
      return 'info'
    case 'CONFIRMADA':
    case 'FINALIZADA':
      return 'primary'
    case 'EN_ATENCION':
      return 'warning'
    case 'FACTURADA':
      return 'success'
    case 'CANCELADA':
      return 'danger'
    default:
      return 'neutral'
  }
}

onMounted(async () => {
  await loadSpecialists()
  await loadOrders()
})
</script>
