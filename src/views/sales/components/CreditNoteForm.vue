<script setup lang="ts">
import { computed } from 'vue'
import { RefreshCw, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Switch from '@/components/ui/Switch.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { formatMoney } from '@/lib/services/formatters'
import {
  calculateDocumentTotals,
  calculateLineTotals,
  DEFAULT_TAX_RATE,
} from '@/lib/services/tax-calculation'
import type { BranchItem } from '@/services/config.service'
import type { EmissionPointItem } from '@/services/emission-points.service'

export interface CreditNoteDetailRow {
  item_type: string
  item_id?: number
  warehouse_id?: number
  code?: string
  description: string
  quantity: number
  original_quantity?: number
  unit_price: number
  discount: number
  original_discount?: number
  tax_rate: number
}

export interface CreditNoteFormState {
  invoiceId?: number
  branchId: number | null
  emission_point: string
  issue_date: string
  modified_document_type: string
  modified_document_number: string
  modified_document_date: string
  reason: string
  customer_id_type: string
  customer_id_number: string
  customer_name: string
  customer_address: string
  customer_email: string
  customer_phone: string
  adjust_inventory: boolean
  notes: string
  details: CreditNoteDetailRow[]
}

export interface InvoiceSelectOption {
  id: number
  invoice_number: string
  customer_name: string
  total: number
  issue_date: string
  sri_status: string
  status: string
}

const props = defineProps<{
  form: CreditNoteFormState
  isReadOnly: boolean
  saving: boolean
  autoSendSri: boolean
  hideAutoSendToggle?: boolean
  selectedInvoiceId?: number
  hasSelectedInvoice: boolean
  quickReasonSelect: string
  previewSequential: string
  invoices: InvoiceSelectOption[]
  branches: BranchItem[]
  emissionPoints: EmissionPointItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
  (e: 'select-invoice', val: string | number): void
  (e: 'branch-change'): void
  (e: 'refresh-sequential'): void
  (e: 'quick-reason-change', val: string): void
  (e: 'update:autoSendSri', val: boolean): void
  (e: 'reset-items'): void
  (e: 'remove-row', index: number): void
}>()

const establishmentCode = computed(() => {
  const branch = props.branches.find((b) => b.id === props.form.branchId)
  return String(branch?.code || '001').padStart(3, '0')
})

const authorizedInvoices = computed(() =>
  props.invoices.filter((inv) => inv.sri_status === 'AUTHORIZED' && inv.status !== 'CANCELED'),
)

const branchEmissionPoints = computed(() => {
  const points = props.emissionPoints.filter(
    (p) =>
      !props.form.branchId ||
      (p as EmissionPointItem & { branch_id?: number }).branch_id === props.form.branchId ||
      p.branch?.id === props.form.branchId,
  )
  return points.length > 0 ? points : [{ id: 0, serie: '001', description: 'Punto Principal' }]
})

const invoiceOptions = computed<SearchableSelectOption[]>(() =>
  authorizedInvoices.value.map((inv) => ({
    value: inv.id,
    label: `${inv.invoice_number} - ${inv.customer_name}`,
    subtitle: `Total: ${formatMoney(Number(inv.total || 0))}`,
    avatarText: 'FC',
  })),
)

const branchOptions = computed<SearchableSelectOption[]>(() =>
  props.branches
    .filter((br) => br.enabled !== false)
    .map((b) => ({
      value: b.id,
      label: `${b.code} - ${b.name}${b.isMatrix ? ' (Matriz)' : ''}`,
    })),
)

const emissionPointOptions = computed<SearchableSelectOption[]>(() =>
  branchEmissionPoints.value.map((ep) => ({
    value: ep.serie,
    label: `${ep.serie} - ${ep.description}`,
  })),
)

const quickReasonOptions: SearchableSelectOption[] = [
  { value: 'Devolución de mercadería', label: 'Devolución de mercadería (Reingresa al Kardex)' },
  {
    value: 'Anulación de factura por error en digitación o datos del cliente',
    label: 'Anulación de factura por error en digitación o datos',
  },
  {
    value: 'Descuento o rebaja comercial posterior a la emisión',
    label: 'Descuento o rebaja comercial posterior',
  },
  { value: 'Ajuste de precio o tarifa pactada', label: 'Ajuste de precio o tarifa pactada' },
  {
    value: 'Rescisión o terminación de contrato de servicios',
    label: 'Rescisión o terminación de contrato de servicios',
  },
]

const totals = computed(() => calculateDocumentTotals(props.form.details, DEFAULT_TAX_RATE))

const prorateDiscount = (row: CreditNoteDetailRow) => {
  const originalQty = Number(row.original_quantity || 0)
  const originalDiscount = Number(row.original_discount || 0)
  if (originalQty <= 0 || originalDiscount <= 0) return
  const qty = Math.min(Math.max(Number(row.quantity || 0), 0), originalQty)
  row.discount = Number(((originalDiscount * qty) / originalQty).toFixed(2))
}
</script>

<template>
  <Card padding="lg">
    <FormHeader
      badge="VENTAS • EMISIÓN SRI • COMPROBANTE 04"
      :title="isReadOnly ? 'Detalle de Nota de Crédito' : 'Emitir Nueva Nota de Crédito'"
      subtitle="Anulación parcial o total de factura autorizada con devolución opcional al inventario"
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <!-- Sección 1 -->
        <section class="space-y-4">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            1. Factura Autorizada a Modificar
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField label="Factura Electrónica Autorizada" class="md:col-span-6">
              <SearchableSelect
                :model-value="selectedInvoiceId ?? ''"
                :options="invoiceOptions"
                :disabled="isReadOnly"
                placeholder="-- Seleccionar Factura --"
                search-placeholder="Buscar por número o cliente..."
                allow-clear
                @update:model-value="emit('select-invoice', $event)"
              />
              <p class="mt-1 text-xs text-[var(--text-secondary)]">
                Selecciona la factura para cargar automáticamente número, cliente, sucursal e ítems.
              </p>
            </FormField>

            <FormField label="N° Factura Modificada" required class="md:col-span-3">
              <Input
                v-model="form.modified_document_number"
                class="text-center font-mono font-semibold"
                placeholder="001-001-000000001"
                required
              />
            </FormField>

            <FormField label="Fecha Factura Modificada" required class="md:col-span-3">
              <Input v-model="form.modified_document_date" type="date" required />
            </FormField>
          </div>

          <div
            class="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 sm:grid-cols-12 sm:items-center"
          >
            <div class="sm:col-span-4">
              <div class="text-xs text-[var(--text-secondary)]">Cliente</div>
              <div class="font-semibold text-[var(--text-primary)]">
                {{ form.customer_name || 'No seleccionado' }}
              </div>
            </div>
            <div class="sm:col-span-3">
              <div class="text-xs text-[var(--text-secondary)]">Identificación</div>
              <div class="font-mono text-sm text-[var(--text-primary)]">
                {{ form.customer_id_number || '-' }}
              </div>
            </div>
            <div class="sm:col-span-3">
              <div class="text-xs text-[var(--text-secondary)]">Correo</div>
              <div class="truncate text-xs text-[var(--text-primary)]">
                {{ form.customer_email || 'Sin correo registrado' }}
              </div>
            </div>
            <div class="sm:col-span-2 sm:text-right">
              <Badge variant="neutral">Tipo: {{ form.customer_id_type }}</Badge>
            </div>
          </div>
        </section>

        <!-- Sección 2 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            2. Punto de Emisión y Motivo Fiscal
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField label="Sucursal Emisora" required class="md:col-span-4">
              <SearchableSelect
                v-model="form.branchId"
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
            </FormField>

            <FormField label="Secuencial NC (Previsualización)" class="md:col-span-3">
              <div
                class="flex h-[38px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 font-mono text-xs font-semibold text-[var(--text-primary)]"
              >
                {{ establishmentCode }}-{{ form.emission_point }}-{{ previewSequential }}
              </div>
            </FormField>

            <FormField label="Fecha Emisión NC" required class="md:col-span-2">
              <Input v-model="form.issue_date" type="date" readonly disabled required />
              <p class="mt-1 text-[11px] text-[var(--text-secondary)]">
                Fijada a la fecha actual por SRI
              </p>
            </FormField>

            <FormField label="Motivo Estándar SRI" required class="md:col-span-6">
              <div class="space-y-2">
                <SearchableSelect
                  :model-value="quickReasonSelect"
                  :options="quickReasonOptions"
                  :searchable="false"
                  :disabled="isReadOnly"
                  placeholder="-- Seleccionar motivo predefinido --"
                  allow-clear
                  @update:model-value="emit('quick-reason-change', String($event))"
                />

                <Textarea
                  v-model="form.reason"
                  :rows="2"
                  maxlength="300"
                  placeholder="Describe el motivo formal obligatorio exigido por el SRI (máx. 300 caracteres)..."
                  required
                />
                <div class="text-right text-[11px] text-[var(--text-secondary)]">
                  {{ form.reason.length }}/300 caracteres
                </div>
              </div>
            </FormField>

            <div class="flex items-center md:col-span-6">
              <div class="w-full space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm font-medium text-[var(--text-primary)]">
                    Reingresar artículos físicos devueltos al inventario (Kardex)
                  </span>
                  <Switch v-model="form.adjust_inventory" :disabled="isReadOnly" />
                </div>
                <p class="text-xs text-[var(--text-secondary)]">
                  Al activar esta casilla, los artículos físicos devueltos generarán un movimiento de
                  entrada en la bodega asignada con motivo <code>CUSTOMER_RETURN</code>.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Sección 3 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              3. Detalle de Ítems / Conceptos a Acreditar
            </h3>
            <Button
              v-if="hasSelectedInvoice && !isReadOnly"
              type="button"
              variant="outline"
              size="sm"
              @click="emit('reset-items')"
            >
              <RefreshCw class="h-3.5 w-3.5" />
              Restaurar ítems completos
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="min-w-[240px] px-3 py-2.5">Ítem / Concepto</th>
                  <th class="w-28 px-3 py-2.5 text-center">Cant. Facturada</th>
                  <th class="w-32 px-3 py-2.5 text-center">Cant. a Devolver *</th>
                  <th class="w-28 px-3 py-2.5 text-right">Precio Unit. ($)</th>
                  <th class="w-24 px-3 py-2.5 text-right">Desc. ($)</th>
                  <th class="w-20 px-3 py-2.5 text-center">IVA</th>
                  <th class="w-28 px-3 py-2.5 text-right">Subtotal ($)</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-if="form.details.length === 0">
                  <td
                    :colspan="isReadOnly ? 7 : 8"
                    class="px-4 py-8 text-center text-xs text-[var(--text-secondary)]"
                  >
                    No hay ítems en la nota de crédito. Selecciona una factura arriba para cargar su
                    detalle.
                  </td>
                </tr>
                <tr v-for="(row, idx) in form.details" :key="idx">
                  <td class="px-3 py-2.5">
                    <div class="font-medium text-[var(--text-primary)]">{{ row.description }}</div>
                    <div class="mt-1 flex items-center gap-1.5">
                      <Badge variant="neutral">{{ row.code || 'SIN_COD' }}</Badge>
                      <Badge :variant="row.item_type === 'PRODUCT' || row.item_type === 'ITEM' ? 'info' : 'neutral'">
                        {{
                          row.item_type === 'PRODUCT' || row.item_type === 'ITEM'
                            ? 'Físico'
                            : 'Intangible'
                        }}
                      </Badge>
                    </div>
                  </td>
                  <td class="px-3 py-2.5 text-center font-mono text-[var(--text-secondary)]">
                    {{ row.original_quantity ?? row.quantity }}
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.quantity"
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      :max="row.original_quantity || 999999"
                      class="text-center font-mono font-semibold"
                      required
                      @input="prorateDiscount(row)"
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
                  <td class="px-3 py-2.5 text-center">
                    <Badge variant="neutral">{{ row.tax_rate }}%</Badge>
                  </td>
                  <td class="px-3 py-2.5 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(calculateLineTotals(row, DEFAULT_TAX_RATE).subtotal) }}
                  </td>
                  <td v-if="!isReadOnly" class="px-2 py-2 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      :disabled="form.details.length === 1"
                      @click="emit('remove-row', idx)"
                    >
                      <Trash2 class="h-3.5 w-3.5 text-[var(--color-danger)]" />
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Sección 4 -->
        <section class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-12 md:items-start">
          <div
            v-if="!hideAutoSendToggle"
            class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 md:col-span-6"
          >
            <div class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-[var(--text-primary)]">
                Firmar y Enviar al SRI de inmediato tras registrar
              </span>
              <Switch
                :model-value="autoSendSri"
                :disabled="isReadOnly"
                @update:model-value="emit('update:autoSendSri', $event)"
              />
            </div>
            <p class="mt-1.5 text-xs text-[var(--text-secondary)]">
              Si está activo, el sistema firmará el comprobante XML con su certificado .p12 y lo
              transmitirá al SRI automáticamente.
            </p>
          </div>

          <div :class="hideAutoSendToggle ? 'md:col-span-12' : 'md:col-span-6'">
            <div class="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm">
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal Gravado (15%):</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.subtotalTaxable) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal Tarifa 0%:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.subtotalZero) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Descuento Total:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.discountTotal) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">IVA:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.taxTotal) }}
                </span>
              </div>
              <div class="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-bold">
                <span class="text-[var(--text-primary)]">TOTAL NOTA DE CRÉDITO:</span>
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
        submit-label="Emitir Nota de Crédito"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
