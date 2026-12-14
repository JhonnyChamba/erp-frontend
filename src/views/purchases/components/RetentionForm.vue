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
import { roundMoney } from '@/lib/services/tax-calculation'
import type { BranchItem } from '@/services/config.service'
import type { EmissionPointItem } from '@/services/emission-points.service'
import type { PurchaseItem } from '@/services/purchases.service'

const SRI_RETENTION_CODES: Record<
  string,
  Array<{ code: string; label: string; pct: number }>
> = {
  '1': [
    { code: '312', label: '312 - Transferencia bienes muebles (1.75%)', pct: 1.75 },
    { code: '303', label: '303 - Honorarios profesionales (10%)', pct: 10 },
    { code: '304', label: '304 - Servicios predomina intelecto (8%)', pct: 8 },
    { code: '307', label: '307 - Servicios predomina mano de obra (2%)', pct: 2 },
    { code: '308', label: '308 - Servicios entre sociedades (2%)', pct: 2 },
    { code: '309', label: '309 - Servicios publicidad y comunicación (1.75%)', pct: 1.75 },
    { code: '310', label: '310 - Transporte privado/público (1%)', pct: 1 },
    { code: '319', label: '319 - Arrendamiento mercantil (1.75%)', pct: 1.75 },
    { code: '320', label: '320 - Arrendamiento bienes inmuebles (8%)', pct: 8 },
    { code: '322', label: '322 - Seguros y reaseguros (1.75%)', pct: 1.75 },
    { code: '332', label: '332 - Otras compras de bienes y servicios no sujetas (0%)', pct: 0 },
    { code: '343', label: '343 - Otras retenciones aplicables el 1% (1%)', pct: 1 },
    { code: '3440', label: '3440 - Otras retenciones aplicables el 2.75% (2.75%)', pct: 2.75 },
  ],
  '2': [
    { code: '721', label: '721 - Retención IVA 10%', pct: 10 },
    { code: '723', label: '723 - Retención IVA 20%', pct: 20 },
    { code: '725', label: '725 - Retención IVA 30%', pct: 30 },
    { code: '727', label: '727 - Retención IVA 50%', pct: 50 },
    { code: '729', label: '729 - Retención IVA 70%', pct: 70 },
    { code: '731', label: '731 - Retención IVA 100%', pct: 100 },
  ],
  '6': [{ code: '4580', label: '4580 - Impuesto a la Salida de Divisas (5%)', pct: 5 }],
}

export interface RetentionFormState {
  purchase_id?: number
  branch_id?: number
  emission_point: string
  issue_date: string
  fiscal_period: string
  subject_id_type: string
  subject_id_number: string
  subject_name: string
  subject_address: string
  subject_email: string
  subject_phone: string
  support_doc_type: string
  support_doc_number: string
  support_doc_date: string
  notes: string
  details: Array<{
    tax_code: '1' | '2' | '6'
    retention_code: string
    description: string
    tax_base: number
    retention_percentage: number
  }>
}

const props = defineProps<{
  form: RetentionFormState
  isReadOnly: boolean
  saving: boolean
  selectedPurchaseId: string | number
  nextSequentialPreview: string
  purchases: PurchaseItem[]
  branches: BranchItem[]
  emissionPoints: EmissionPointItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
  (e: 'branch-change'): void
  (e: 'refresh-sequential'): void
  (e: 'sync-fiscal-period'): void
  (e: 'select-purchase', val: string | number): void
}>()

const purchaseOptions = computed(() =>
  props.purchases
    .filter((p) => p.status === 'COMPLETED')
    .map((p) => ({
      value: p.id,
      label: `${p.invoice_number} - ${p.provider_name} (${formatMoney(Number(p.total || 0))})`,
    })),
)

const totalRetained = computed(() =>
  roundMoney(
    props.form.details.reduce(
      (sum, d) => sum + (Number(d.tax_base || 0) * Number(d.retention_percentage || 0)) / 100,
      0,
    ),
  ),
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

const subjectIdTypeOptions: SearchableSelectOption[] = [
  { value: '04', label: 'RUC (04)' },
  { value: '05', label: 'Cédula (05)' },
  { value: '06', label: 'Pasaporte (06)' },
]

const taxCodeOptions: SearchableSelectOption[] = [
  { value: '1', label: 'Renta (1)' },
  { value: '2', label: 'IVA (2)' },
  { value: '6', label: 'ISD (6)' },
]

const getRetentionSelectOptions = (taxCode: string): SearchableSelectOption[] =>
  getRetentionCodeOptions(taxCode).map((opt) => ({
    value: opt.code,
    label: opt.label,
  }))

const getRetentionCodeOptions = (taxCode: string) => SRI_RETENTION_CODES[taxCode] || []

const onTaxCodeChange = (row: RetentionFormState['details'][number]) => {
  const first = (SRI_RETENTION_CODES[row.tax_code] || [])[0]
  if (first) {
    row.retention_code = first.code
    row.retention_percentage = first.pct
    row.description = first.label.replace(/^\d+\s-\s/, '').replace(/\s*\([^)]*\)$/, '')
  }
}

const onRetentionCodeSelected = (
  row: RetentionFormState['details'][number],
  code: string | number,
) => {
  const codeStr = String(code)
  row.retention_code = codeStr
  const match = (SRI_RETENTION_CODES[row.tax_code] || []).find((c) => c.code === codeStr)
  if (match) {
    row.retention_percentage = match.pct
    row.description = match.label.replace(/^\d+\s-\s/, '').replace(/\s*\([^)]*\)$/, '')
  }
}

const addDetailRow = () => {
  props.form.details.push({
    tax_code: '2',
    retention_code: '725',
    description: 'Retención IVA 30%',
    tax_base: 0,
    retention_percentage: 30,
  })
}
</script>

<template>
  <Card padding="lg">
    <FormHeader
      badge="COMPRAS • EMISIÓN SRI • COMPROBANTE 07"
      :title="
        isReadOnly ? 'Detalle de Comprobante de Retención' : 'Emitir Comprobante de Retención'
      "
      subtitle="Completa los datos tributarios del comprobante de retención según la ficha técnica del SRI."
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <section class="space-y-4">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            1. Compra Asociada y Punto de Emisión
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField label="Vincular Factura de Compra (Opcional)" class="md:col-span-6">
              <SearchableSelect
                :model-value="selectedPurchaseId"
                :options="purchaseOptions"
                :disabled="isReadOnly"
                placeholder="Buscar compra por factura o proveedor..."
                search-placeholder="Buscar factura de compra..."
                allow-clear
                @update:model-value="emit('select-purchase', $event)"
              />
              <p class="mt-1 text-xs text-[var(--text-secondary)]">
                Al seleccionar una compra se autocompletan proveedor, documento sustento y bases.
              </p>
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

            <FormField label="Fecha de Emisión" required class="md:col-span-3">
              <Input
                v-model="form.issue_date"
                type="date"
                required
                @change="emit('sync-fiscal-period')"
              />
            </FormField>

            <FormField label="Período Fiscal (MM/AAAA)" required class="md:col-span-3">
              <Input
                v-model="form.fiscal_period"
                class="font-mono"
                placeholder="11/2026"
                required
              />
            </FormField>

            <FormField label="No. Documento Sustento" required class="md:col-span-3">
              <Input
                v-model="form.support_doc_number"
                class="font-mono"
                placeholder="001-001-000000001"
                required
              />
            </FormField>

            <FormField label="Fecha Doc. Sustento" required class="md:col-span-3">
              <Input v-model="form.support_doc_date" type="date" required />
            </FormField>
          </div>
        </section>

        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            2. Datos del Sujeto Retenido
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField label="Tipo ID" class="md:col-span-2">
              <SearchableSelect
                v-model="form.subject_id_type"
                :options="subjectIdTypeOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField label="Identificación" required class="md:col-span-3">
              <Input v-model="form.subject_id_number" class="font-mono" required />
            </FormField>

            <FormField label="Razón Social / Nombre" required class="md:col-span-4">
              <Input v-model="form.subject_name" required />
            </FormField>

            <FormField label="Correo Electrónico" class="md:col-span-3">
              <Input v-model="form.subject_email" type="email" />
            </FormField>

            <FormField label="Dirección" class="md:col-span-6">
              <Input v-model="form.subject_address" />
            </FormField>

            <FormField label="Observaciones" class="md:col-span-6">
              <Input v-model="form.notes" placeholder="Opcional" />
            </FormField>
          </div>
        </section>

        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              3. Detalle de Impuestos Retenidos
            </h3>
            <Button v-if="!isReadOnly" type="button" variant="outline" size="sm" @click="addDetailRow">
              <Plus class="h-3.5 w-3.5" />
              Agregar Línea
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="w-36 px-3 py-2.5">Impuesto</th>
                  <th class="w-64 px-3 py-2.5">Código Retención SRI</th>
                  <th class="px-3 py-2.5">Descripción</th>
                  <th class="w-32 px-3 py-2.5 text-right">Base Imponible</th>
                  <th class="w-24 px-3 py-2.5 text-right">% Ret.</th>
                  <th class="w-32 px-3 py-2.5 text-right">Valor Retenido</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-for="(row, idx) in form.details" :key="idx">
                  <td class="px-2 py-2">
                    <SearchableSelect
                      v-model="row.tax_code"
                      :options="taxCodeOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @change="onTaxCodeChange(row)"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <SearchableSelect
                      :model-value="row.retention_code"
                      :options="getRetentionSelectOptions(row.tax_code)"
                      :disabled="isReadOnly"
                      search-placeholder="Buscar código SRI..."
                      @update:model-value="onRetentionCodeSelected(row, $event)"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input v-model="row.description" required />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.tax_base"
                      type="number"
                      step="0.01"
                      min="0"
                      class="text-right font-mono"
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.retention_percentage"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      class="text-right font-mono"
                      required
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{
                      formatMoney(
                        roundMoney(
                          (Number(row.tax_base || 0) * Number(row.retention_percentage || 0)) / 100,
                        ),
                      )
                    }}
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
            <div class="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm">
              <div class="flex items-center justify-between font-bold">
                <span class="text-[var(--text-primary)]">TOTAL RETENIDO:</span>
                <span class="font-mono text-base text-[var(--text-primary)]">
                  {{ formatMoney(totalRetained) }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        submit-label="Emitir Retención"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
