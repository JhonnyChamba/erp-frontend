<script setup lang="ts">
import { computed } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Button from '@/components/ui/Button.vue'
import { formatMoney } from '@/lib/services/formatters'
import { DEFAULT_TAX_RATE } from '@/lib/services/tax-calculation'
import type { CustomerItem } from '@/services/contacts.service'
import type { EmployeeItem } from '@/services/hr.service'
import type { BranchItem } from '@/services/config.service'
import type { WorkOrderFormData } from '../work-orders.types'

const props = defineProps<{
  form: WorkOrderFormData
  isEditing: boolean
  isReadOnly: boolean
  saving: boolean
  customers: CustomerItem[]
  employees: EmployeeItem[]
  branches: BranchItem[]
}>()

const customerOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Seleccionar cliente...' },
  ...props.customers.map((c) => ({
    value: c.id,
    label: c.razon_social || c.nombre_comercial || 'Cliente',
    subtitle: c.num_document ? `RUC/C.I.: ${c.num_document}` : undefined,
    avatarText: (c.razon_social || c.nombre_comercial || 'CL').slice(0, 2).toUpperCase(),
  })),
])

const technicianOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Por Asignar' },
  ...props.employees.map((e) => ({
    value: e.id,
    label: `${e.first_name} ${e.last_name}`,
    subtitle: e.category?.name || undefined,
    avatarText: `${e.first_name?.[0] || ''}${e.last_name?.[0] || ''}`.toUpperCase() || 'TC',
  })),
])

const branchOptions = computed<SearchableSelectOption[]>(() =>
  props.branches.map((b) => ({ value: b.id, label: b.name })),
)

const serviceTypeOptions: SearchableSelectOption[] = [
  { value: 'REPARACION', label: 'Reparación' },
  { value: 'MANTENIMIENTO_PREVENTIVO', label: 'Mantenimiento Preventivo' },
  { value: 'DIAGNOSTICO', label: 'Solo Diagnóstico' },
  { value: 'GARANTIA', label: 'Garantía' },
]

const priorityOptions: SearchableSelectOption[] = [
  { value: 'BAJA', label: 'Baja' },
  { value: 'MEDIA', label: 'Media' },
  { value: 'ALTA', label: 'Alta' },
  { value: 'URGENTE', label: 'Urgente' },
]

const equipmentTypeOptions: SearchableSelectOption[] = [
  { value: 'Smartphone', label: 'Smartphone / Celular' },
  { value: 'Laptop', label: 'Laptop / Portátil' },
  { value: 'PC Escritorio', label: 'PC de Escritorio / Torre' },
  { value: 'Tablet', label: 'Tablet / iPad' },
  { value: 'Consola', label: 'Consola de Videojuegos' },
  { value: 'Smartwatch', label: 'Smartwatch / Reloj Inteligente' },
  { value: 'TV / Monitor', label: 'TV / Monitor' },
  { value: 'Impresora', label: 'Impresora / Multifunción' },
  { value: 'Audio / Parlante', label: 'Equipo de Audio / Parlante' },
  { value: 'Otro', label: 'Otro Dispositivo' },
]

const itemTypeOptions: SearchableSelectOption[] = [
  { value: 'REPUESTO', label: 'Repuesto' },
  { value: 'MANO_OBRA', label: 'Mano de Obra' },
  { value: 'SERVICIO', label: 'Servicio' },
  { value: 'OTRO', label: 'Otro' },
]

const itemTaxRateOptions: SearchableSelectOption[] = [
  { value: 15, label: '15%' },
  { value: 0, label: '0%' },
]

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
}>()

const onCustomerSelected = (val: string | number | null) => {
  const id = val ? Number(val) : null
  props.form.customer_id = id
  if (!id) return
  const c = props.customers.find((cust) => cust.id === id)
  if (c) {
    props.form.customer_name = c.razon_social || c.nombre_comercial || ''
    props.form.customer_phone = c.telefono || ''
    props.form.customer_email = c.email || ''
  }
}

const onTechnicianSelected = (val: string | number | null) => {
  const id = val ? Number(val) : null
  props.form.technician_id = id
  if (!id) {
    props.form.technician_name = ''
    return
  }
  const t = props.employees.find((emp) => emp.id === id)
  if (t) {
    props.form.technician_name = `${t.first_name} ${t.last_name}`
  }
}

const getItemTotal = (item: { quantity: number; unit_price: number; tax_rate: number }) => {
  const base = Number(item.quantity || 0) * Number(item.unit_price || 0)
  const tax = base * (Number(item.tax_rate || 0) / 100)
  return base + tax
}

const addItemRow = () => {
  props.form.items.push({
    item_type: 'REPUESTO',
    description: '',
    quantity: 1,
    unit_price: 0,
    tax_rate: DEFAULT_TAX_RATE,
    warranty_days: 30,
    notes: '',
  })
}

const removeItemRow = (index: number) => {
  props.form.items.splice(index, 1)
}

const calculatedPartsCost = computed(() => {
  return props.form.items
    .filter((it) => it.item_type === 'REPUESTO')
    .reduce((sum, it) => sum + Number(it.quantity || 0) * Number(it.unit_price || 0), 0)
})

const calculatedSubtotal = computed(() => {
  const labor = Number(props.form.labor_cost || 0)
  const itemsSubtotal = props.form.items.reduce(
    (sum, it) => sum + Number(it.quantity || 0) * Number(it.unit_price || 0),
    0,
  )
  return labor + itemsSubtotal
})

const calculatedTaxAmount = computed(() => {
  const laborTax = Number(props.form.labor_cost || 0) * (DEFAULT_TAX_RATE / 100)
  const itemsTax = props.form.items.reduce((sum, it) => {
    const base = Number(it.quantity || 0) * Number(it.unit_price || 0)
    return sum + base * (Number(it.tax_rate || 0) / 100)
  }, 0)
  return laborTax + itemsTax
})

const calculatedTotal = computed(() => calculatedSubtotal.value + calculatedTaxAmount.value)

const calculatedBalance = computed(() => {
  const bal = calculatedTotal.value - Number(props.form.advance_payment || 0)
  return bal < 0 ? 0 : bal
})
</script>

<template>
  <Card padding="lg">
    <FormHeader
      :badge="isEditing || isReadOnly ? `ORDEN: ${form.order_number}` : 'SERVICIO TÉCNICO • NUEVA RECEPCIÓN'"
      :title="
        isReadOnly
          ? `Detalle de Orden de Trabajo #${form.order_number}`
          : isEditing
            ? `Editar Orden de Trabajo #${form.order_number}`
            : 'Registrar Nueva Orden de Servicio Técnico'
      "
      subtitle="Control de recepción, diagnóstico técnico, repuestos y liquidación presupuestaria"
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <!-- Sección 1 -->
        <section class="space-y-4">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            1. Datos del Cliente & Recepción
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <FormField label="Seleccionar Cliente Registrado" required class="md:col-span-2">
              <SearchableSelect
                :model-value="form.customer_id ?? ''"
                :options="customerOptions"
                :disabled="isReadOnly"
                placeholder="Seleccionar cliente..."
                search-placeholder="Buscar cliente..."
                @update:model-value="onCustomerSelected"
              />
            </FormField>

            <FormField label="Nombre Completo del Cliente" required class="md:col-span-2">
              <Input v-model="form.customer_name" placeholder="Ej. Juan Pérez" required />
            </FormField>

            <FormField label="Teléfono / WhatsApp">
              <Input v-model="form.customer_phone" placeholder="Ej. 0991234567" />
            </FormField>

            <FormField label="Correo Electrónico">
              <Input v-model="form.customer_email" type="email" placeholder="correo@ejemplo.com" />
            </FormField>

            <FormField label="Técnico Responsable" class="md:col-span-2">
              <SearchableSelect
                :model-value="form.technician_id ?? ''"
                :options="technicianOptions"
                :disabled="isReadOnly"
                placeholder="Por Asignar"
                search-placeholder="Buscar técnico..."
                @update:model-value="onTechnicianSelected"
              />
            </FormField>

            <FormField v-if="branches.length > 0" label="Sucursal / Taller">
              <SearchableSelect
                v-model="form.branch_id"
                :options="branchOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Tipo de Servicio" required>
              <SearchableSelect
                v-model="form.service_type"
                :options="serviceTypeOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Prioridad">
              <SearchableSelect
                v-model="form.priority"
                :options="priorityOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Fecha Promesa Entrega">
              <Input v-model="form.estimated_delivery_date" type="date" />
            </FormField>
          </div>
        </section>

        <!-- Sección 2 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            2. Datos del Dispositivo o Equipo Electrónico
          </h3>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Tipo de Equipo" required>
              <SearchableSelect
                v-model="form.equipment_type"
                :options="equipmentTypeOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Marca" required>
              <Input v-model="form.brand" placeholder="Ej. Apple, Samsung, Lenovo" required />
            </FormField>

            <FormField label="Modelo">
              <Input v-model="form.model" placeholder="Ej. iPhone 13, ThinkPad T14" />
            </FormField>

            <FormField label="N° Serie / IMEI">
              <Input v-model="form.serial_number" placeholder="Ej. SN892348123" class="font-mono" />
            </FormField>

            <FormField label="Color">
              <Input v-model="form.color" placeholder="Ej. Negro Mate, Plata" />
            </FormField>

            <FormField label="Clave / PIN de Desbloqueo">
              <Input v-model="form.security_pin" placeholder="PIN o patrón" class="font-mono" />
            </FormField>

            <FormField label="Accesorios Entregados" class="sm:col-span-2">
              <Input
                v-model="form.accessories"
                placeholder="Ej. Cargador original, funda, cable HDMI, caja"
              />
            </FormField>

            <FormField label="Estado Estético y Físico en Recepción" class="sm:col-span-2 lg:col-span-4">
              <Input
                v-model="form.physical_condition"
                placeholder="Ej. Pantalla intacta, tapa trasera rayada, esquinas con marcas de impacto"
              />
            </FormField>
          </div>
        </section>

        <!-- Sección 3 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            3. Falla Reportada por el Cliente & Diagnóstico Técnico
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Falla Reportada por el Cliente" required>
              <Textarea
                v-model="form.reported_failure"
                :rows="3"
                placeholder="Detalle los síntomas descritos por el cliente..."
                required
              />
            </FormField>

            <FormField label="Diagnóstico Técnico / Procedimiento">
              <Textarea
                v-model="form.technical_diagnosis"
                :rows="3"
                placeholder="Observaciones del técnico tras inspección..."
              />
            </FormField>
          </div>
        </section>

        <!-- Sección 4 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              4. Repuestos Utilizados & Mano de Obra
            </h3>
            <Button v-if="!isReadOnly" type="button" variant="outline" size="sm" @click="addItemRow">
              <Plus class="h-3.5 w-3.5" />
              Agregar Ítem
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="w-36 px-3 py-2.5">Tipo</th>
                  <th class="px-3 py-2.5">Descripción del Repuesto / Trabajo</th>
                  <th class="w-24 px-3 py-2.5 text-center">Cant.</th>
                  <th class="w-32 px-3 py-2.5 text-right">P. Unitario ($)</th>
                  <th class="w-24 px-3 py-2.5 text-center">IVA %</th>
                  <th class="w-28 px-3 py-2.5 text-center">Garantía (Días)</th>
                  <th class="w-28 px-3 py-2.5 text-right">Total ($)</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-if="form.items.length === 0">
                  <td
                    :colspan="isReadOnly ? 7 : 8"
                    class="px-4 py-6 text-center text-xs text-[var(--text-secondary)]"
                  >
                    No se han agregado repuestos o ítems adicionales.
                  </td>
                </tr>
                <tr v-for="(item, index) in form.items" :key="index">
                  <td class="px-2 py-2">
                    <SearchableSelect
                      v-model="item.item_type"
                      :options="itemTypeOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model="item.description"
                      placeholder="Descripción del ítem o repuesto..."
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="item.quantity"
                      type="number"
                      min="1"
                      step="1"
                      class="text-center"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="item.unit_price"
                      type="number"
                      min="0"
                      step="0.01"
                      class="text-right font-mono"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <SearchableSelect
                      :model-value="item.tax_rate"
                      :options="itemTaxRateOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="item.tax_rate = Number($event || 0)"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="item.warranty_days"
                      type="number"
                      min="0"
                      class="text-center"
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(getItemTotal(item)) }}
                  </td>
                  <td v-if="!isReadOnly" class="px-2 py-2 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      title="Quitar ítem"
                      @click="removeItemRow(index)"
                    >
                      <Trash2 class="h-3.5 w-3.5 text-[var(--color-danger)]" />
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Sección 5 -->
        <section class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 lg:grid-cols-2">
          <div class="space-y-4">
            <FormField label="Días de Garantía del Trabajo">
              <div class="max-w-[180px]">
                <Input v-model.number="form.warranty_days" type="number" min="0" />
              </div>
            </FormField>

            <FormField label="Observaciones Internas o Condiciones Especiales">
              <Textarea
                v-model="form.notes"
                :rows="3"
                placeholder="Notas adicionales sobre la entrega, datos respaldados, etc."
              />
            </FormField>
          </div>

          <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5">
            <h4 class="mb-3 border-b border-[var(--border-subtle)] pb-2 text-sm font-semibold text-[var(--text-primary)]">
              Liquidación Presupuestaria
            </h4>

            <div class="space-y-2.5 text-sm">
              <div class="flex items-center justify-between gap-4">
                <span class="text-[var(--text-secondary)]">Mano de Obra Base:</span>
                <div class="w-36">
                  <Input
                    v-model.number="form.labor_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    class="text-right font-mono"
                  />
                </div>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-[var(--text-secondary)]">Total Repuestos / Partes:</span>
                <span class="font-mono font-medium text-[var(--text-primary)]">
                  {{ formatMoney(calculatedPartsCost) }}
                </span>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal:</span>
                <span class="font-mono font-medium text-[var(--text-primary)]">
                  {{ formatMoney(calculatedSubtotal) }}
                </span>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-[var(--text-secondary)]">IVA Total ({{ DEFAULT_TAX_RATE }}%):</span>
                <span class="font-mono font-medium text-[var(--text-primary)]">
                  {{ formatMoney(calculatedTaxAmount) }}
                </span>
              </div>

              <div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-base font-bold">
                <span class="text-[var(--text-primary)]">TOTAL DE LA ORDEN:</span>
                <span class="font-mono text-[var(--text-primary)]">{{ formatMoney(calculatedTotal) }}</span>
              </div>

              <div class="flex items-center justify-between gap-4">
                <span class="font-medium text-[var(--text-secondary)]">Abono / Anticipo Dejado:</span>
                <div class="w-36">
                  <Input
                    v-model.number="form.advance_payment"
                    type="number"
                    min="0"
                    step="0.01"
                    class="text-right font-mono"
                  />
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-base font-bold text-[var(--color-danger)]">
                <span>SALDO PENDIENTE:</span>
                <span class="font-mono">{{ formatMoney(calculatedBalance) }}</span>
              </div>
            </div>
          </div>
        </section>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar Orden de Trabajo'"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
