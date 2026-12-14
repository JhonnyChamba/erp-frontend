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
import {
  calculateDocumentTotals,
  calculateLineTotals,
  DEFAULT_TAX_RATE,
} from '@/lib/services/tax-calculation'
import type { ProviderItem } from '@/services/contacts.service'
import type { InventoryArticle, InventoryWarehouse } from '@/services/inventory.service'

export interface PurchaseDetailFormRow {
  item_type: string
  item_id?: number
  code: string
  description: string
  unit: string
  quantity: number
  unit_cost: number
  tax_rate: number
}

export interface PurchaseFormState {
  provider_id: number | null
  provider_name: string
  provider_id_type: string
  provider_id_number: string
  provider_email: string
  provider_phone: string
  provider_address: string
  establishment: string
  emission_point: string
  sequential: string
  authorization_number: string
  issue_date: string
  warehouse_id: number | null
  payment_method: string
  notes: string
  items: PurchaseDetailFormRow[]
}

const props = defineProps<{
  form: PurchaseFormState
  isReadOnly: boolean
  saving: boolean
  providers: ProviderItem[]
  warehouses: InventoryWarehouse[]
  articles: InventoryArticle[]
  docTypeOptions: Array<{ value: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
  (e: 'provider-change'): void
  (e: 'article-change', index: number): void
  (e: 'add-row'): void
  (e: 'remove-row', index: number): void
}>()

const isRegisteredProvider = computed(() => Boolean(props.form.provider_id))

const providerOptions = computed<SearchableSelectOption[]>(() =>
  props.providers.map((p) => ({
    value: p.id,
    label: p.razon_social || p.nombre_comercial || '',
    subtitle: `RUC/C.I.: ${p.num_document}`,
    meta: [p.email, p.telefono].filter(Boolean).join(' • '),
    avatarText: (p.razon_social || p.nombre_comercial || 'PR').slice(0, 2).toUpperCase(),
  })),
)

const purchasePaymentOptions: SearchableSelectOption[] = [
  { value: 'contado', label: 'Contado / Efectivo' },
  { value: 'credito_15', label: 'Crédito 15 días' },
  { value: 'credito_30', label: 'Crédito 30 días' },
  { value: 'credito_60', label: 'Crédito 60 días' },
  { value: 'transferencia', label: 'Transferencia Bancaria' },
]

const warehouseOptions = computed<SearchableSelectOption[]>(() =>
  props.warehouses.map((wh) => ({
    value: wh.id,
    label: `${wh.name}${wh.isDefault ? ' (Predeterminada)' : ''}`,
  })),
)

const articleOptions = computed<SearchableSelectOption[]>(() =>
  props.articles.map((art) => ({
    value: art.id,
    label: art.name,
    subtitle: `Código: ${art.code || '—'}`,
    meta: `Stock: ${Number(art.stockCurrent || 0)} • ${formatMoney(Number(art.costPrice || 0))}`,
    avatarText: art.code?.slice(0, 2).toUpperCase() || 'AR',
  })),
)

const taxRateOptions: SearchableSelectOption[] = [
  { value: 15, label: '15%' },
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
]

const previewInvoiceNumber = computed(() => {
  const est = (props.form.establishment || '001').padStart(3, '0')
  const pto = (props.form.emission_point || '001').padStart(3, '0')
  const seq = (props.form.sequential || '1').replace(/\D/g, '').padStart(9, '0')
  return `${est}-${pto}-${seq}`
})

const totals = computed(() =>
  calculateDocumentTotals(
    props.form.items.map((r) => ({
      quantity: r.quantity,
      unit_price: r.unit_cost,
      tax_rate: r.tax_rate,
    })),
    DEFAULT_TAX_RATE,
  ),
)

const getRowTotal = (row: PurchaseDetailFormRow) =>
  calculateLineTotals(
    { quantity: row.quantity, unit_price: row.unit_cost, tax_rate: row.tax_rate },
    DEFAULT_TAX_RATE,
  ).total
</script>

<template>
  <Card padding="lg">
    <FormHeader
      badge="COMPRAS • INGRESO A BODEGA"
      :title="
        isReadOnly
          ? `Detalle de Compra ${previewInvoiceNumber}`
          : 'Registrar Nueva Compra a Proveedor'
      "
      subtitle="Registra la factura del proveedor e ingresa existencias directamente a la bodega seleccionada."
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <!-- Sección 1 -->
        <section class="space-y-4">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            1. Datos del Proveedor y Comprobante
          </h3>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
            <FormField
              label="Seleccionar Proveedor Registrado (Opcional si es nuevo)"
              class="md:col-span-6"
            >
              <SearchableSelect
                :model-value="form.provider_id ?? ''"
                :options="providerOptions"
                :disabled="isReadOnly"
                placeholder="-- Seleccionar de la agenda o ingresar abajo --"
                search-placeholder="Buscar proveedor por nombre o RUC..."
                allow-clear
                @update:model-value="form.provider_id = $event ? Number($event) : null; emit('provider-change')"
              />
            </FormField>

            <FormField label="Nombre / Razón Social del Proveedor" required class="md:col-span-6">
              <Input
                v-model="form.provider_name"
                :readonly="isRegisteredProvider"
                placeholder="Ej: IMPORTADORA TECNOLOGICA S.A."
                required
              />
              <p v-if="isRegisteredProvider" class="mt-1 text-xs text-[var(--text-secondary)]">
                Dato cargado del proveedor seleccionado
              </p>
            </FormField>

            <FormField label="Tipo Documento" required class="md:col-span-3">
              <SearchableSelect
                v-model="form.provider_id_type"
                :options="docTypeOptions"
                :searchable="false"
                :disabled="isReadOnly || isRegisteredProvider"
                required
              />
            </FormField>

            <FormField label="Número de Identificación (RUC / CI)" required class="md:col-span-3">
              <Input
                v-model="form.provider_id_number"
                :readonly="isRegisteredProvider"
                class="font-mono"
                placeholder="Ej: 1792003456001"
                required
              />
            </FormField>

            <FormField label="Teléfono de Contacto" class="md:col-span-3">
              <Input
                v-model="form.provider_phone"
                :readonly="isRegisteredProvider"
                placeholder="Ej: 0991234567"
              />
            </FormField>

            <FormField label="Correo Electrónico" class="md:col-span-3">
              <Input
                v-model="form.provider_email"
                type="email"
                :readonly="isRegisteredProvider"
                placeholder="proveedor@empresa.com"
              />
            </FormField>

            <FormField label="Dirección del Proveedor" class="md:col-span-6">
              <Input
                v-model="form.provider_address"
                :readonly="isRegisteredProvider"
                placeholder="Ej: Av. Amazonas y República"
              />
            </FormField>

            <FormField label="Establecimiento" required class="md:col-span-2">
              <Input
                v-model="form.establishment"
                maxlength="3"
                class="text-center font-mono"
                placeholder="001"
                required
              />
            </FormField>

            <FormField label="Punto de Emisión" required class="md:col-span-2">
              <Input
                v-model="form.emission_point"
                maxlength="3"
                class="text-center font-mono"
                placeholder="001"
                required
              />
            </FormField>

            <FormField label="Secuencial" required class="md:col-span-2">
              <Input
                v-model="form.sequential"
                maxlength="9"
                class="text-center font-mono"
                placeholder="12450"
                required
              />
            </FormField>

            <FormField label="Vista previa comprobante" class="md:col-span-3">
              <div
                class="flex h-[38px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 font-mono text-xs font-semibold text-[var(--text-primary)]"
              >
                {{ previewInvoiceNumber }}
              </div>
            </FormField>

            <FormField label="Fecha de Emisión" required class="md:col-span-3">
              <Input v-model="form.issue_date" type="date" required />
            </FormField>

            <FormField label="Forma de Pago" class="md:col-span-3">
              <SearchableSelect
                v-model="form.payment_method"
                :options="purchasePaymentOptions"
                :searchable="false"
                :disabled="isReadOnly"
              />
            </FormField>

            <FormField
              label="Autorización / Clave de Acceso SRI (Opcional)"
              class="md:col-span-6"
            >
              <Input
                :model-value="form.authorization_number"
                maxlength="49"
                inputmode="numeric"
                class="font-mono"
                placeholder="49 dígitos para electrónico o 10 para físico"
                @update:model-value="
                  form.authorization_number = String($event).replace(/\D/g, '').slice(0, 49)
                "
              />
            </FormField>

            <FormField
              label="Bodega de Destino para Ingreso de Mercadería"
              required
              class="md:col-span-6"
            >
              <SearchableSelect
                :model-value="form.warehouse_id ?? ''"
                :options="warehouseOptions"
                :searchable="false"
                :disabled="isReadOnly"
                placeholder="-- Seleccione la bodega --"
                required
                @update:model-value="form.warehouse_id = $event ? Number($event) : null"
              />
            </FormField>
          </div>
        </section>

        <!-- Sección 2 -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              2. Detalle de Artículos y Costos de Compra
            </h3>
            <Button
              v-if="!isReadOnly"
              type="button"
              variant="outline"
              size="sm"
              @click="emit('add-row')"
            >
              <Plus class="h-3.5 w-3.5" />
              Agregar Producto
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="min-w-[220px] px-3 py-2.5">Producto / Catálogo</th>
                  <th class="w-28 px-3 py-2.5">Código</th>
                  <th class="w-20 px-3 py-2.5 text-center">Unidad</th>
                  <th class="w-24 px-3 py-2.5 text-right">Cantidad</th>
                  <th class="w-28 px-3 py-2.5 text-right">Costo Unit. ($)</th>
                  <th class="w-24 px-3 py-2.5 text-center">IVA</th>
                  <th class="w-28 px-3 py-2.5 text-right">Total ($)</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-for="(row, idx) in form.items" :key="idx">
                  <td class="px-2 py-2">
                    <SearchableSelect
                      :model-value="row.item_id ?? ''"
                      :options="articleOptions"
                      :disabled="isReadOnly"
                      placeholder="-- Seleccionar producto --"
                      search-placeholder="Buscar producto por código o nombre..."
                      required
                      @update:model-value="row.item_id = $event ? Number($event) : undefined; emit('article-change', idx)"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input v-model="row.code" class="font-mono" placeholder="Código" />
                  </td>
                  <td class="px-2 py-2">
                    <Input v-model="row.unit" class="text-center" placeholder="UND" />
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
                      v-model.number="row.unit_cost"
                      type="number"
                      step="0.0001"
                      min="0"
                      class="text-right font-mono"
                      required
                    />
                  </td>
                  <td class="px-2 py-2">
                    <SearchableSelect
                      :model-value="row.tax_rate"
                      :options="taxRateOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="row.tax_rate = Number($event || 0)"
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(getRowTotal(row)) }}
                  </td>
                  <td v-if="!isReadOnly" class="px-2 py-2 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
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

        <!-- Sección 3 -->
        <section class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-12">
          <div class="md:col-span-7">
            <FormField label="Notas / Observaciones de la Compra">
              <Textarea
                v-model="form.notes"
                :rows="4"
                placeholder="Ej: Compra de lote según orden de compra #OC-1024..."
              />
            </FormField>
          </div>

          <div class="md:col-span-5">
            <div class="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm">
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal gravado:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.subtotalTaxable) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">Subtotal 0% (Tarifa cero):</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.subtotalZero) }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-[var(--text-secondary)]">IVA:</span>
                <span class="font-mono text-[var(--text-primary)]">
                  {{ formatMoney(totals.taxTotal) }}
                </span>
              </div>
              <div class="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-bold">
                <span class="text-[var(--text-primary)]">TOTAL COMPRA:</span>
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
        submit-label="Registrar Compra"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
