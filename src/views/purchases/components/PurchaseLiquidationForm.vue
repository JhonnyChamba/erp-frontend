<script setup lang="ts">
import { computed } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Button from '@/components/ui/Button.vue'
import { formatMoney } from '@/lib/services/formatters'
import { calculateDocumentTotals, calculateLineTotals } from '@/lib/services/tax-calculation'
import type { BranchItem } from '@/services/config.service'
import type { EmissionPointItem } from '@/services/emission-points.service'
import type { ProviderItem } from '@/services/contacts.service'

export interface PurchaseLiquidationFormState {
  provider_id?: number
  branch_id?: number
  emission_point: string
  issue_date: string
  provider_id_type: string
  provider_id_number: string
  provider_name: string
  provider_address: string
  provider_email: string
  provider_phone: string
  payment_method: string
  notes: string
  details: Array<{
    code: string
    description: string
    quantity: number
    unit_price: number
    discount: number
    tax_rate: number
  }>
}

const props = defineProps<{
  form: PurchaseLiquidationFormState
  isReadOnly: boolean
  saving: boolean
  selectedProviderId: string | number
  nextSequentialPreview: string
  providers: ProviderItem[]
  branches: BranchItem[]
  emissionPoints: EmissionPointItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
  (e: 'branch-change'): void
  (e: 'refresh-sequential'): void
  (e: 'select-provider', val: string | number): void
}>()

const providerOptions = computed<SearchableSelectOption[]>(() =>
  props.providers.map((p) => ({
    value: p.id,
    label: p.razon_social,
    subtitle: `RUC/C.I.: ${p.num_document}`,
    avatarText: p.razon_social.slice(0, 2).toUpperCase(),
  })),
)

const branchOptions = computed<SearchableSelectOption[]>(() =>
  props.branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
)

const emissionPointOptions = computed<SearchableSelectOption[]>(() =>
  props.emissionPoints.map((ep) => ({
    value: ep.serie,
    label: `${ep.serie} - ${ep.description || 'Caja'}`,
  })),
)

const idTypeOptions: SearchableSelectOption[] = [
  { value: '05', label: 'Cédula (05)' },
  { value: '04', label: 'RUC (04)' },
  { value: '06', label: 'Pasaporte (06)' },
  { value: '08', label: 'ID Exterior (08)' },
]

const paymentMethodOptions: SearchableSelectOption[] = [
  { value: '01', label: '01 - Sin utilización sistema financiero' },
  { value: '20', label: '20 - Otros con utilización sist. financiero' },
  { value: '19', label: '19 - Tarjeta de crédito' },
  { value: '16', label: '16 - Tarjeta de débito' },
]

const liqTaxRateOptions: SearchableSelectOption[] = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 13, label: '13%' },
  { value: 14, label: '14%' },
  { value: 15, label: '15%' },
]

const totals = computed(() => calculateDocumentTotals(props.form.details, 0))

const addDetailRow = () => {
  props.form.details.push({
    code: `LIQ-0${props.form.details.length + 1}`,
    description: '',
    quantity: 1,
    unit_price: 0,
    discount: 0,
    tax_rate: 0,
  })
}
</script>

<template>
  <Card padding="lg">
    <FormHeader
      badge="COMPRAS • EMISIÓN SRI • COMPROBANTE 03"
      :title="
        isReadOnly ? 'Detalle de Liquidación de Compra' : 'Emitir Nueva Liquidación de Compra'
      "
      subtitle="Genera la liquidación de compra electrónica cumpliendo la ficha técnica SRI v1.1.0."
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <section class="space-y-4">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            1. Punto de Emisión y Proveedor
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField label="Proveedor Registrado (Opcional)" class="md:col-span-4">
              <SearchableSelect
                :model-value="selectedProviderId"
                :options="providerOptions"
                :disabled="isReadOnly"
                placeholder="Buscar proveedor..."
                search-placeholder="Buscar proveedor por nombre o RUC..."
                allow-clear
                @update:model-value="emit('select-provider', $event)"
              />
            </FormField>

            <FormField label="Sucursal" required class="md:col-span-3">
              <SearchableSelect
                v-model="form.branch_id"
                :options="branchOptions"
                :searchable="false"
                :disabled="isReadOnly"
                required
                @change="emit('branch-change')"
              />
            </FormField>

            <FormField label="Punto de Emisión" required class="md:col-span-3">
              <SearchableSelect
                v-model="form.emission_point"
                :options="emissionPointOptions"
                :searchable="false"
                :disabled="isReadOnly"
                required
                @change="emit('refresh-sequential')"
              />
              <div
                v-if="nextSequentialPreview"
                class="mt-1 font-mono text-xs text-[var(--text-secondary)]"
              >
                Próx. Secuencial: {{ nextSequentialPreview }}
              </div>
            </FormField>

            <FormField label="Fecha Emisión" required class="md:col-span-2">
              <Input v-model="form.issue_date" type="date" required />
            </FormField>

            <FormField label="Tipo ID" required class="md:col-span-2">
              <SearchableSelect
                v-model="form.provider_id_type"
                :options="idTypeOptions"
                :searchable="false"
                :disabled="isReadOnly"
                required
              />
            </FormField>

            <FormField label="Identificación Proveedor" required class="md:col-span-3">
              <Input v-model="form.provider_id_number" class="font-mono" required />
            </FormField>

            <FormField label="Nombre / Razón Social" required class="md:col-span-4">
              <Input v-model="form.provider_name" required />
            </FormField>

            <FormField label="Forma de Pago SRI" class="md:col-span-3">
              <SearchableSelect
                v-model="form.payment_method"
                :options="paymentMethodOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Correo Electrónico" class="md:col-span-4">
              <Input v-model="form.provider_email" type="email" />
            </FormField>

            <FormField label="Dirección" class="md:col-span-4">
              <Input v-model="form.provider_address" />
            </FormField>

            <FormField label="Observaciones" class="md:col-span-4">
              <Input v-model="form.notes" placeholder="Opcional" />
            </FormField>
          </div>
        </section>

        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              2. Detalle de Bienes o Servicios
            </h3>
            <Button v-if="!isReadOnly" type="button" variant="outline" size="sm" @click="addDetailRow">
              <Plus class="h-3.5 w-3.5" />
              Agregar Ítem
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="w-28 px-3 py-2.5">Código</th>
                  <th class="px-3 py-2.5">Descripción *</th>
                  <th class="w-24 px-3 py-2.5 text-right">Cantidad</th>
                  <th class="w-28 px-3 py-2.5 text-right">Precio Unit.</th>
                  <th class="w-24 px-3 py-2.5 text-right">Desc.</th>
                  <th class="w-24 px-3 py-2.5">IVA %</th>
                  <th class="w-28 px-3 py-2.5 text-right">Total Línea</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-for="(row, idx) in form.details" :key="idx">
                  <td class="px-2 py-2">
                    <Input v-model="row.code" class="font-mono" placeholder="LIQ-01" />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model="row.description"
                      placeholder="Descripción del bien o servicio"
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.quantity"
                      type="number"
                      step="0.01"
                      min="0.01"
                      class="text-right font-mono"
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.unit_price"
                      type="number"
                      step="0.0001"
                      min="0"
                      class="text-right font-mono"
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.discount"
                      type="number"
                      step="0.01"
                      min="0"
                      class="text-right font-mono"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <SearchableSelect
                      :model-value="row.tax_rate"
                      :options="liqTaxRateOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="row.tax_rate = Number($event || 0)"
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(calculateLineTotals(row, 0).total) }}
                  </td>
                  <td v-if="!isReadOnly" class="px-2 py-2 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      :disabled="form.details.length <= 1"
                      @click="form.details.splice(idx, 1)"
                    >
                      <Trash2 class="h-3.5 w-3.5 text-[var(--color-danger)]" />
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="flex justify-end">
            <div class="w-full max-w-xs space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm">
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.subtotalTotal) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">IVA:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.taxTotal) }}
                </span>
              </div>
              <div class="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-bold">
                <span class="text-[var(--text-primary)]">TOTAL LIQUIDACIÓN:</span>
                <span class="font-mono text-base text-[var(--text-primary)]">
                  {{ formatMoney(totals.grandTotal) }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        submit-label="Emitir Liquidación"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
