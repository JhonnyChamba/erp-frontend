<template>
  <div class="w-full space-y-4">
    <PageHeader
      title="Horarios & Disponibilidad de Especialistas"
      subtitle="Configura días laborables, turnos de atención y horas de almuerzo"
    >
      <template #actions>
        <Button
          :loading="saving"
          :disabled="saving || !selectedEmployeeId"
          @click="saveSchedules"
        >
          <Save class="h-4 w-4" />
          <span>{{ saving ? 'Guardando...' : 'Guardar Horarios' }}</span>
        </Button>
      </template>
    </PageHeader>

    <Card>
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div class="md:col-span-5">
          <p class="text-sm font-semibold text-ds-text mb-0.5">
            Seleccionar Colaborador / Especialista
          </p>
          <p class="text-xs text-ds-text-secondary mb-0">
            Elige un colaborador para editar su horario semanal.
          </p>
        </div>
        <div class="md:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div class="flex-1 min-w-0">
            <SearchableSelect
              v-model="selectedEmployeeValue"
              :options="specialistOptions"
              placeholder="-- Seleccione un colaborador --"
              search-placeholder="Buscar colaborador..."
              @update:model-value="onSelectSpecialist(String($event))"
            />
          </div>
          <Button
            variant="outline"
            :disabled="!selectedEmployeeId"
            @click="copyMondayToAll"
          >
            <Copy class="h-4 w-4" />
            <span>Replicar Lunes a Sábado</span>
          </Button>
        </div>
      </div>
    </Card>

    <Card v-if="selectedEmployeeId" padding="none">
      <DataTable
        :columns="scheduleColumns"
        :items="weekDays"
        row-key="day_of_week"
        :loading="loading"
      >
        <template #mobile-card="{ item: day }">
          <div class="space-y-3" :class="!day.active ? 'opacity-70' : ''">
            <div class="flex items-center justify-between border-b border-ds-border pb-2.5">
              <div class="flex items-center gap-2 font-semibold text-ds-text">
                <CalendarCheck v-if="day.active" class="h-4 w-4 text-ds-primary shrink-0" />
                <CalendarX v-else class="h-4 w-4 text-ds-text-muted shrink-0" />
                <span>{{ day.name }}</span>
              </div>
              <div class="flex items-center gap-2">
                <Badge :variant="day.active ? 'success' : 'neutral'">
                  {{ day.active ? 'Disponible' : 'Descanso' }}
                </Badge>
                <Switch v-model="day.active" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <span class="mb-1 block text-ds-text-secondary">Inicio jornada</span>
                <Input v-model="day.start_time" type="time" :disabled="!day.active" />
              </div>
              <div>
                <span class="mb-1 block text-ds-text-secondary">Fin jornada</span>
                <Input v-model="day.end_time" type="time" :disabled="!day.active" />
              </div>
              <div>
                <span class="mb-1 block text-ds-text-secondary">Inicio receso</span>
                <Input v-model="day.break_start" type="time" :disabled="!day.active" />
              </div>
              <div>
                <span class="mb-1 block text-ds-text-secondary">Fin receso</span>
                <Input v-model="day.break_end" type="time" :disabled="!day.active" />
              </div>
            </div>
          </div>
        </template>

        <template #cell-name="{ item: day }">
          <div class="flex items-center gap-2 font-semibold text-ds-text whitespace-nowrap">
            <CalendarCheck v-if="day.active" class="h-4 w-4 text-ds-primary shrink-0" />
            <CalendarX v-else class="h-4 w-4 text-ds-text-muted shrink-0" />
            <span>{{ day.name }}</span>
          </div>
        </template>
        <template #cell-active="{ item: day }">
          <div class="inline-flex justify-center">
            <Switch v-model="day.active" />
          </div>
        </template>
        <template #cell-start_time="{ item: day }">
          <div class="w-32">
            <Input v-model="day.start_time" type="time" :disabled="!day.active" />
          </div>
        </template>
        <template #cell-end_time="{ item: day }">
          <div class="w-32">
            <Input v-model="day.end_time" type="time" :disabled="!day.active" />
          </div>
        </template>
        <template #cell-break_start="{ item: day }">
          <div class="w-32">
            <Input v-model="day.break_start" type="time" :disabled="!day.active" />
          </div>
        </template>
        <template #cell-break_end="{ item: day }">
          <div class="w-32">
            <Input v-model="day.break_end" type="time" :disabled="!day.active" />
          </div>
        </template>
        <template #cell-status="{ item: day }">
          <Badge :variant="day.active ? 'success' : 'neutral'">
            {{ day.active ? 'Disponible' : 'Descanso' }}
          </Badge>
        </template>
      </DataTable>

      <div class="flex justify-end px-5 py-4 border-t border-ds-border">
        <Button :loading="saving" :disabled="saving" @click="saveSchedules">
          <Save class="h-4 w-4" />
          <span>{{ saving ? 'Guardando cambios...' : 'Guardar Configuración Semanal' }}</span>
        </Button>
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CalendarCheck, CalendarX, Copy, Save } from 'lucide-vue-next'
import { appointmentsService } from '@/services/appointments.service'
import { getEmployees, type EmployeeItem } from '@/services/hr.service'
import { toastService } from '@/lib/services/toast'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption as SelectOption } from '@/components/ui/SearchableSelect.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'

const scheduleColumns: DataTableColumn[] = [
  { key: 'name', label: 'Día de la semana' },
  { key: 'active', label: '¿Labora?', align: 'center' },
  { key: 'start_time', label: 'Inicio jornada' },
  { key: 'end_time', label: 'Fin jornada' },
  { key: 'break_start', label: 'Inicio receso' },
  { key: 'break_end', label: 'Fin receso' },
  { key: 'status', label: 'Estado', align: 'right' },
]
import Skeleton from '@/components/ui/Skeleton.vue'
import Switch from '@/components/ui/Switch.vue'
import PageHeader from '@/components/layout/PageHeader.vue'

interface DayConfig {
  day_of_week: number
  name: string
  start_time: string
  end_time: string
  break_start: string
  break_end: string
  active: boolean
}

const loading = ref(false)
const saving = ref(false)
const specialists = ref<EmployeeItem[]>([])
const selectedEmployeeId = ref<number | null>(null)
const loadedEmployeeId = ref<number | null>(null)

const defaultWeekDays: DayConfig[] = [
  { day_of_week: 1, name: 'Lunes', start_time: '09:00', end_time: '19:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 2, name: 'Martes', start_time: '09:00', end_time: '19:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 3, name: 'Miércoles', start_time: '09:00', end_time: '19:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 4, name: 'Jueves', start_time: '09:00', end_time: '19:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 5, name: 'Viernes', start_time: '09:00', end_time: '19:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 6, name: 'Sábado', start_time: '09:00', end_time: '18:00', break_start: '13:00', break_end: '14:00', active: true },
  { day_of_week: 0, name: 'Domingo', start_time: '10:00', end_time: '16:00', break_start: '13:00', break_end: '14:00', active: false },
]

const weekDays = ref<DayConfig[]>(defaultWeekDays.map((d) => ({ ...d })))

const specialistOptions = computed<SelectOption[]>(() =>
  specialists.value.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name} - ${emp.category?.name || 'General'}`,
  })),
)

const selectedEmployeeValue = computed(() =>
  selectedEmployeeId.value ? String(selectedEmployeeId.value) : '',
)

const onSelectSpecialist = (val: string) => {
  const num = Number(val)
  selectedEmployeeId.value = Number.isFinite(num) && num > 0 ? num : null
  loadEmployeeSchedule()
}

const loadSpecialists = async () => {
  try {
    specialists.value = await getEmployees(undefined, { acceptsAppointments: true, status: 'ACTIVO' })
    if (specialists.value.length > 0 && !selectedEmployeeId.value) {
      selectedEmployeeId.value = specialists.value[0]?.id ?? null
      await loadEmployeeSchedule()
    }
  } catch (err) {
    console.error('Error loading specialists:', err)
  }
}

const loadEmployeeSchedule = async () => {
  if (!selectedEmployeeId.value) return
  const employeeId = selectedEmployeeId.value
  loadedEmployeeId.value = null
  loading.value = true
  try {
    const existing = await appointmentsService.getSchedules(employeeId)
    if (employeeId !== selectedEmployeeId.value) return
    if (existing && existing.length > 0) {
      weekDays.value = defaultWeekDays.map((defDay) => {
        const found = existing.find((e) => e.day_of_week === defDay.day_of_week)
        if (found) {
          return {
            day_of_week: defDay.day_of_week,
            name: defDay.name,
            start_time: found.start_time?.substring(0, 5) || defDay.start_time,
            end_time: found.end_time?.substring(0, 5) || defDay.end_time,
            break_start: found.break_start?.substring(0, 5) || '',
            break_end: found.break_end?.substring(0, 5) || '',
            active: found.active,
          }
        }
        return { ...defDay }
      })
    } else {
      weekDays.value = defaultWeekDays.map((d) => ({ ...d }))
    }
    loadedEmployeeId.value = employeeId
  } catch (err) {
    console.error('Error loading schedule:', err)
    if (employeeId === selectedEmployeeId.value) {
      toastService.error(
        'No se pudo cargar el horario del especialista. Vuelve a seleccionarlo antes de guardar.',
      )
    }
  } finally {
    if (employeeId === selectedEmployeeId.value) loading.value = false
  }
}

const copyMondayToAll = () => {
  const monday = weekDays.value.find((d) => d.day_of_week === 1)
  if (!monday) return
  weekDays.value.forEach((d) => {
    if (d.day_of_week !== 0) {
      d.start_time = monday.start_time
      d.end_time = monday.end_time
      d.break_start = monday.break_start
      d.break_end = monday.break_end
      d.active = monday.active
    }
  })
  toastService.info('Se han copiado las horas del Lunes a los días Martes a Sábado.', 'Horario Replicado')
}

const saveSchedules = async () => {
  if (!selectedEmployeeId.value) return
  if (loadedEmployeeId.value !== selectedEmployeeId.value) {
    toastService.warning(
      'El horario de este especialista no se cargó. Vuelve a seleccionarlo antes de guardar.',
      'Horario no cargado',
    )
    return
  }
  const incompleteBreak = weekDays.value.find((d) => Boolean(d.break_start) !== Boolean(d.break_end))
  if (incompleteBreak) {
    toastService.warning(
      `Completa o borra ambas horas del receso del día ${incompleteBreak.name}.`,
      'Receso incompleto',
    )
    return
  }
  saving.value = true
  try {
    const payload = weekDays.value.map((d) => ({
      day_of_week: d.day_of_week,
      start_time: d.start_time,
      end_time: d.end_time,
      break_start: d.break_start || undefined,
      break_end: d.break_end || undefined,
      active: d.active,
    }))
    await appointmentsService.saveSchedules(selectedEmployeeId.value, payload)
    toastService.success('La jornada y disponibilidad ha sido actualizada.', '¡Horarios Guardados!')
  } catch (err: unknown) {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudieron guardar los horarios.'
    toastService.error(message)
  } finally {
    saving.value = false
  }
}

onMounted(loadSpecialists)
</script>
