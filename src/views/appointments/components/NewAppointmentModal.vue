<template>
  <Modal :open="open" title="Nueva Cita / Reserva" size="xl" @close="emit('close')">
    <form class="space-y-4" @submit.prevent="onSubmit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Cliente" html-for="apt-customer" required>
          <SearchableSelect
            id="apt-customer"
            v-model="customerValue"
            :options="customerOptions"
            placeholder="Seleccionar cliente..."
            search-placeholder="Buscar cliente..."
            required
          />
        </FormField>

        <FormField label="Especialista / Profesional" html-for="apt-employee" required>
          <SearchableSelect
            id="apt-employee"
            v-model="employeeValue"
            :options="specialistOptions"
            placeholder="Seleccione especialista..."
            search-placeholder="Buscar especialista..."
            required
          />
        </FormField>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField label="Fecha de la Cita" html-for="apt-date" required>
          <Input id="apt-date" v-model="localForm.appointment_date" type="date" required />
        </FormField>

        <FormField label="Hora Inicio" html-for="apt-start" required>
          <Input
            id="apt-start"
            v-model="localForm.start_time"
            type="time"
            required
            @update:model-value="recalcTimes"
          />
        </FormField>

        <FormField label="Hora Fin Estimada" html-for="apt-end">
          <Input id="apt-end" v-model="localForm.end_time" type="time" readonly />
        </FormField>
      </div>

      <!-- Servicios -->
      <div class="space-y-3 pt-2 border-t border-ds-border">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-ds-text">
            Servicios Solicitados <span class="text-ds-danger">*</span>
          </span>
          <span class="text-xs text-ds-text-muted">
            Seleccione los servicios para calcular duración y total
          </span>
        </div>

        <div class="rounded-xl border border-ds-border bg-ds-bg p-3.5 space-y-3">
          <div class="flex flex-col sm:flex-row gap-2">
            <div class="flex-1">
              <SearchableSelect
                v-model="selectedServiceId"
                :options="serviceOptions"
                placeholder="-- Elegir servicio para agregar --"
                search-placeholder="Buscar servicio..."
              />
            </div>
            <Button :disabled="!selectedServiceId" @click="addService">
              <Plus class="h-4 w-4" />
              <span>Agregar Servicio</span>
            </Button>
          </div>

          <div v-if="localForm.items.length === 0" class="py-4 text-center text-xs text-ds-text-muted">
            No ha agregado servicios a esta cita todavía. Seleccione uno arriba.
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-ds-border text-ds-text-secondary uppercase">
                  <th class="py-2 pr-2">Servicio</th>
                  <th class="py-2 px-2 text-center">Duración</th>
                  <th class="py-2 px-2 text-right">Precio</th>
                  <th class="py-2 px-2 text-right">IVA (15%)</th>
                  <th class="py-2 px-2 text-right">Total</th>
                  <th class="py-2 pl-2 text-center w-10" />
                </tr>
              </thead>
              <tbody class="divide-y divide-ds-border">
                <tr v-for="(it, idx) in localForm.items" :key="idx">
                  <td class="py-2 pr-2 font-medium text-ds-text">{{ it.service_name }}</td>
                  <td class="py-2 px-2 text-center text-ds-text-secondary">{{ it.duration_minutes }} min</td>
                  <td class="py-2 px-2 text-right font-mono">{{ formatMoney(it.price) }}</td>
                  <td class="py-2 px-2 text-right font-mono">{{ formatMoney(Number(it.price) * 0.15) }}</td>
                  <td class="py-2 px-2 text-right font-mono font-semibold text-ds-text">
                    {{ formatMoney(Number(it.price) * 1.15) }}
                  </td>
                  <td class="py-2 pl-2 text-center">
                    <button
                      type="button"
                      class="text-ds-danger hover:opacity-80 cursor-pointer"
                      aria-label="Quitar servicio"
                      @click="removeService(idx)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t border-ds-border-strong font-bold text-ds-text">
                  <td colspan="2" class="py-2.5 text-right pr-2">
                    Duración Total: {{ totalDurationMinutes }} min
                  </td>
                  <td class="py-2.5 px-2 text-right font-mono">{{ formatMoney(calculatedSubtotal) }}</td>
                  <td class="py-2.5 px-2 text-right font-mono">{{ formatMoney(calculatedTax) }}</td>
                  <td class="py-2.5 px-2 text-right font-mono text-sm">{{ formatMoney(calculatedTotal) }}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <FormField label="Notas u Observaciones del Cliente" html-for="apt-notes">
        <Textarea
          id="apt-notes"
          v-model="localForm.notes"
          :rows="2"
          placeholder="Ej: Prefiere esmalte tono nude, tiene uñas frágiles, piel sensible..."
        />
      </FormField>

      <div class="flex justify-end gap-3 pt-4 border-t border-ds-border">
        <Button variant="outline" :disabled="saving" @click="emit('close')">Cancelar</Button>
        <Button type="submit" :loading="saving" :disabled="saving || localForm.items.length === 0">
          <CheckCircle2 class="h-4 w-4" />
          <span>{{ saving ? 'Guardando Cita...' : 'Confirmar y Agendar' }}</span>
        </Button>
      </div>
    </form>
  </Modal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CheckCircle2, Plus, Trash2 } from 'lucide-vue-next'
import type { AppointmentItem } from '@/services/appointments.service'
import type { InventoryServiceItem } from '@/services/inventory.service'
import { formatMoney } from '@/lib/services/formatters'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Modal from '@/components/ui/Modal.vue'
import SearchableSelect, { type SearchableSelectOption as SelectOption } from '@/components/ui/SearchableSelect.vue'
import Textarea from '@/components/ui/Textarea.vue'

export interface NewAppointmentFormState {
  customer_id: number | null
  employee_id: number | null
  appointment_date: string
  start_time: string
  end_time: string
  notes: string
  items: AppointmentItem[]
}

interface Props {
  open: boolean
  initialData: NewAppointmentFormState
  customerOptions: SelectOption[]
  specialistOptions: SelectOption[]
  availableServices: InventoryServiceItem[]
  saving: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: NewAppointmentFormState): void
}>()

const localForm = reactive<NewAppointmentFormState>({
  ...props.initialData,
  items: [...props.initialData.items],
})
const selectedServiceId = ref('')

watch(
  () => props.initialData,
  (next) => {
    localForm.customer_id = next.customer_id
    localForm.employee_id = next.employee_id
    localForm.appointment_date = next.appointment_date
    localForm.start_time = next.start_time
    localForm.end_time = next.end_time
    localForm.notes = next.notes
    localForm.items = [...next.items]
    selectedServiceId.value = ''
  },
  { deep: true },
)

const customerValue = computed({
  get: () => (localForm.customer_id ? String(localForm.customer_id) : ''),
  set: (v: string) => {
    const n = Number(v)
    localForm.customer_id = Number.isFinite(n) && n > 0 ? n : null
  },
})

const employeeValue = computed({
  get: () => (localForm.employee_id ? String(localForm.employee_id) : ''),
  set: (v: string) => {
    const n = Number(v)
    localForm.employee_id = Number.isFinite(n) && n > 0 ? n : null
  },
})

const serviceOptions = computed<SelectOption[]>(() =>
  props.availableServices.map((srv) => ({
    value: srv.id,
    label: `${srv.name} (${formatMoney(srv.salePrice)} - ${srv.estimatedDuration || 30} min)`,
  })),
)

const totalDurationMinutes = computed(() =>
  localForm.items.reduce((acc, it) => acc + (it.duration_minutes || 30), 0),
)
const calculatedSubtotal = computed(() =>
  localForm.items.reduce((acc, it) => acc + Number(it.price || 0), 0),
)
const calculatedTax = computed(() => calculatedSubtotal.value * 0.15)
const calculatedTotal = computed(() => calculatedSubtotal.value + calculatedTax.value)

const recalcTimes = () => {
  if (!localForm.start_time) return
  const [h, m] = localForm.start_time.split(':').map(Number)
  const totalMin =
    (h || 0) * 60 + (m || 0) + (totalDurationMinutes.value > 0 ? totalDurationMinutes.value : 30)
  const endH = Math.floor(totalMin / 60) % 24
  const endM = totalMin % 60
  localForm.end_time = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
}

const addService = () => {
  const srv = props.availableServices.find((s) => String(s.id) === selectedServiceId.value)
  if (!srv) return
  const duration = Number.parseInt(String(srv.estimatedDuration || 45), 10) || 45
  const price = Number(srv.salePrice) || 20
  localForm.items.push({
    service_id: srv.id,
    service_name: srv.name,
    duration_minutes: duration,
    price,
    tax_rate: 15,
    notes: '',
  })
  selectedServiceId.value = ''
  recalcTimes()
}

const removeService = (idx: number) => {
  localForm.items.splice(idx, 1)
  recalcTimes()
}

const onSubmit = () => {
  emit('submit', { ...localForm, items: [...localForm.items] })
}
</script>
