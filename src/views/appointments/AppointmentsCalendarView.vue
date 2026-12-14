<template>
  <div class="w-full space-y-4">
    <PageHeader
      title="Agenda & Calendario de Citas"
      subtitle="Disponibilidad diaria por especialista y gestión de reservas"
    >
      <template #actions>
        <Button @click="openNewAppointmentModal()">
          <CalendarPlus class="h-4 w-4" />
          <span>Nueva Cita</span>
        </Button>
      </template>
    </PageHeader>

    <Card>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <!-- Navegación de fecha -->
        <div class="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" title="Día Anterior" @click="changeDate(-1)">
            <ChevronLeft class="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" @click="setToday">Hoy</Button>
          <Button variant="outline" size="sm" title="Día Siguiente" @click="changeDate(1)">
            <ChevronRight class="h-4 w-4" />
          </Button>

          <div class="w-40">
            <Input v-model="selectedDate" type="date" @update:model-value="loadAppointments" />
          </div>

          <Badge variant="primary" class="uppercase">{{ formattedDateDisplay }}</Badge>
        </div>

        <!-- Filtro de especialistas -->
        <div class="flex flex-wrap items-center gap-2">
          <div class="w-52">
            <SearchableSelect
              v-model="filterEmployeeValue"
              :options="filterSpecialistOptions"
              :searchable="false"
              @update:model-value="onFilterEmployee(String($event))"
            />
          </div>
          <Button variant="outline" size="sm" :loading="loading" @click="loadAppointments">
            <RefreshCw class="h-3.5 w-3.5" />
            <span>Actualizar</span>
          </Button>
        </div>
      </div>
    </Card>

    <Card padding="none">
      <div v-if="loading" class="p-5 space-y-3">
        <Skeleton v-for="n in 6" :key="n" height-class="h-12" />
      </div>

      <EmptyState
        v-else-if="visibleSpecialists.length === 0"
        title="No hay especialistas configuradas"
        description="Asegúrate de marcar 'Habilitada para Agendamiento de Citas' en la ficha del empleado."
      >
        <template #action>
          <Button size="sm" @click="router.push('/talento-humano/empleados')">
            Ir a Registro de Empleados
          </Button>
        </template>
      </EmptyState>

      <div v-else class="max-h-[720px] overflow-auto">
        <table class="w-full border-collapse text-left">
          <thead class="sticky top-0 z-10 bg-ds-surface-alt border-b border-ds-border">
            <tr>
              <th class="w-20 px-3 py-3 text-center text-xs font-bold uppercase text-ds-text-muted border-r border-ds-border">
                Hora
              </th>
              <th
                v-for="spec in visibleSpecialists"
                :key="spec.id"
                class="min-w-[240px] px-3 py-3 border-r border-ds-border"
              >
                <div class="flex items-center justify-center gap-2.5">
                  <div class="h-9 w-9 rounded-full bg-ds-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {{ spec.first_name?.[0] }}{{ spec.last_name?.[0] }}
                  </div>
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-ds-text mb-0 truncate">
                      {{ spec.first_name }} {{ spec.last_name }}
                    </p>
                    <p class="text-[11px] text-ds-text-secondary mb-0 truncate">
                      {{ spec.category?.name || 'Especialista' }}
                    </p>
                  </div>
                </div>
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="timeSlot in timeSlots" :key="timeSlot" class="border-b border-dashed border-ds-border">
              <td class="px-3 py-2 text-center align-top text-xs font-semibold text-ds-text-muted bg-ds-surface-alt border-r border-ds-border">
                {{ timeSlot }}
              </td>
              <td
                v-for="spec in visibleSpecialists"
                :key="spec.id"
                class="p-1.5 align-top min-h-[60px] border-r border-ds-border cursor-pointer hover:bg-ds-primary-soft/30 transition-colors"
                @click="openNewAppointmentModal(spec.id, timeSlot)"
              >
                <div
                  v-for="apt in getAppointmentsForSlot(spec.id, timeSlot)"
                  :key="apt.id"
                  class="mb-1 rounded-lg border border-ds-border border-l-4 border-l-ds-primary bg-ds-surface p-2 shadow-sm hover:shadow transition-shadow cursor-pointer"
                  @click.stop="selectedAppointment = apt"
                >
                  <div class="flex items-center justify-between gap-1 mb-1">
                    <Badge :variant="getStatusVariant(apt.status)">{{ apt.status }}</Badge>
                    <span class="text-[11px] font-mono font-bold text-ds-text-secondary">
                      {{ apt.order_number }}
                    </span>
                  </div>
                  <p class="text-xs font-bold text-ds-text truncate mb-0.5">
                    {{ apt.customer?.razon_social || apt.customer?.nombre_comercial || 'Cliente' }}
                  </p>
                  <p class="text-[11px] text-ds-text-secondary truncate mb-1">
                    {{ getServicesSummary(apt) }}
                  </p>
                  <div class="flex items-center justify-between pt-1 border-t border-ds-border text-[11px]">
                    <span class="inline-flex items-center gap-1 text-ds-text-muted">
                      <Clock class="h-3 w-3" />
                      {{ formatTimeOnly(apt.start_time) }} - {{ formatTimeOnly(apt.end_time) }}
                    </span>
                    <span class="font-mono font-bold text-ds-text">
                      {{ formatMoney(apt.total_estimated) }}
                    </span>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <NewAppointmentModal
      :open="newModalOpen"
      :initial-data="formAppointment"
      :customer-options="customerSelectOptions"
      :specialist-options="specialistSelectOptions"
      :available-services="availableServices"
      :saving="savingApt"
      @close="newModalOpen = false"
      @submit="saveNewAppointment"
    />

    <AppointmentDetailModal
      :appointment="selectedAppointment"
      @close="selectedAppointment = null"
      @update-status="updateStatus"
      @bill="goToBilling"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, RefreshCw } from 'lucide-vue-next'
import { appointmentsService, type Appointment } from '@/services/appointments.service'
import { getEmployees, type EmployeeItem } from '@/services/hr.service'
import { getCustomers, type CustomerItem } from '@/services/contacts.service'
import { getInventoryServices, type InventoryServiceItem } from '@/services/inventory.service'
import { formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import Badge, { type BadgeVariant } from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption as SelectOption } from '@/components/ui/SearchableSelect.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppointmentDetailModal from './components/AppointmentDetailModal.vue'
import NewAppointmentModal, { type NewAppointmentFormState } from './components/NewAppointmentModal.vue'

const router = useRouter()

const loading = ref(false)
const savingApt = ref(false)
const newModalOpen = ref(false)
const selectedDate = ref(new Date().toISOString().split('T')[0] || '')
const filterEmployeeId = ref<number | null>(null)

const appointments = ref<Appointment[]>([])
const specialists = ref<EmployeeItem[]>([])
const customersList = ref<CustomerItem[]>([])
const availableServices = ref<InventoryServiceItem[]>([])
const selectedAppointment = ref<Appointment | null>(null)

const formAppointment = ref<NewAppointmentFormState>({
  customer_id: null,
  employee_id: null,
  appointment_date: selectedDate.value,
  start_time: '10:00',
  end_time: '10:30',
  notes: '',
  items: [],
})

const slotIndexOf = (time: string): number => {
  const [h, m] = String(time || '').split(':').map(Number)
  return (h || 0) * 2 + ((m || 0) >= 30 ? 1 : 0)
}

const slotLabel = (index: number): string =>
  `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`

const timeSlots = computed(() => {
  let first = slotIndexOf('08:00')
  let last = slotIndexOf('19:30')
  for (const apt of appointments.value) {
    const idx = slotIndexOf(apt.start_time)
    if (idx < first) first = idx
    if (idx > last) last = idx
  }
  const slots: string[] = []
  for (let i = first; i <= last; i++) slots.push(slotLabel(i))
  return slots
})

const visibleSpecialists = computed(() =>
  filterEmployeeId.value
    ? specialists.value.filter((e) => e.id === filterEmployeeId.value)
    : specialists.value,
)

const formattedDateDisplay = computed(() => {
  if (!selectedDate.value) return ''
  const d = new Date(`${selectedDate.value}T00:00:00`)
  return d.toLocaleDateString('es-EC', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
})

const filterSpecialistOptions = computed<SelectOption[]>(() => [
  { value: '', label: 'Todas las Especialistas' },
  ...specialists.value.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name}`,
  })),
])

const filterEmployeeValue = computed(() =>
  filterEmployeeId.value ? String(filterEmployeeId.value) : '',
)

const onFilterEmployee = (val: string) => {
  const num = Number(val)
  filterEmployeeId.value = Number.isFinite(num) && num > 0 ? num : null
  loadAppointments()
}

const customerSelectOptions = computed<SelectOption[]>(() =>
  customersList.value.map((c) => ({
    value: c.id,
    label: `${c.razon_social || c.nombre_comercial} (${c.num_document})`,
  })),
)

const specialistSelectOptions = computed<SelectOption[]>(() =>
  specialists.value.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name} (${emp.category?.name || 'Profesional'})`,
  })),
)

const setToday = () => {
  selectedDate.value = new Date().toISOString().split('T')[0] || ''
  loadAppointments()
}

const changeDate = (days: number) => {
  const current = new Date(`${selectedDate.value}T00:00:00`)
  current.setDate(current.getDate() + days)
  selectedDate.value = current.toISOString().split('T')[0] || ''
  loadAppointments()
}

const loadAppointments = async () => {
  loading.value = true
  try {
    appointments.value = await appointmentsService.list({
      startDate: selectedDate.value,
      endDate: selectedDate.value,
      employeeId: filterEmployeeId.value || undefined,
    })
  } catch (err) {
    console.error('Error loading appointments:', err)
  } finally {
    loading.value = false
  }
}

const loadInitialData = async () => {
  try {
    const [empsData, custData, srvData] = await Promise.all([
      getEmployees(undefined, { acceptsAppointments: true, status: 'ACTIVO' }),
      getCustomers(),
      getInventoryServices(),
    ])
    specialists.value = empsData
    customersList.value = custData
    availableServices.value = srvData
  } catch (err) {
    console.error('Error loading initial data:', err)
  }
}

const getAppointmentsForSlot = (employeeId: number, slotTime: string) =>
  appointments.value.filter(
    (apt) => apt.employee_id === employeeId && slotLabel(slotIndexOf(apt.start_time)) === slotTime,
  )

const openNewAppointmentModal = (employeeId?: number, timeSlot?: string) => {
  formAppointment.value = {
    customer_id: customersList.value[0]?.id || null,
    employee_id: employeeId || specialists.value[0]?.id || null,
    appointment_date: selectedDate.value || new Date().toISOString().split('T')[0] || '',
    start_time: timeSlot || '10:00',
    end_time: '10:30',
    notes: '',
    items: [],
  }
  newModalOpen.value = true
}

const saveNewAppointment = async (payloadData: NewAppointmentFormState) => {
  if (!payloadData.customer_id || !payloadData.employee_id) {
    toastService.warning('Seleccione cliente y especialista.')
    return
  }
  if (payloadData.items.length === 0) {
    toastService.warning('Debe agregar al menos un servicio a la cita.')
    return
  }

  savingApt.value = true
  try {
    await appointmentsService.create({
      customer_id: payloadData.customer_id,
      employee_id: payloadData.employee_id,
      appointment_date: payloadData.appointment_date,
      start_time: payloadData.start_time,
      end_time: payloadData.end_time,
      status: 'CONFIRMADA',
      notes: payloadData.notes,
      items: payloadData.items.map((i) => ({
        service_id: i.service_id || undefined,
        service_name: i.service_name,
        duration_minutes: i.duration_minutes,
        price: i.price,
        tax_rate: i.tax_rate,
      })),
    })
    newModalOpen.value = false
    toastService.success('La cita ha sido registrada exitosamente en el calendario.', '¡Cita Agendada!')
    await loadAppointments()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo guardar la cita.'
    toastService.error(msg)
  } finally {
    savingApt.value = false
  }
}

const updateStatus = async (newStatus: string) => {
  if (!selectedAppointment.value) return
  try {
    const updated = await appointmentsService.changeStatus(selectedAppointment.value.id, newStatus)
    selectedAppointment.value = updated
    toastService.success(`La cita ahora está en estado: ${newStatus}`, 'Estado Actualizado')
    await loadAppointments()
  } catch {
    toastService.error('No se pudo actualizar el estado.')
  }
}

const goToBilling = (apt: Appointment) => {
  selectedAppointment.value = null
  router.push({
    path: '/ventas/facturas',
    query: {
      customerId: String(apt.customer_id),
      appointmentId: String(apt.id),
      orderNumber: apt.order_number,
    },
  })
}

const getServicesSummary = (apt: Appointment) =>
  (apt.items || []).map((i) => i.service_name).join(', ') || 'Servicios'

const formatTimeOnly = (timeStr?: string) => (timeStr ? timeStr.substring(0, 5) : '')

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
  await loadInitialData()
  await loadAppointments()
})
</script>
