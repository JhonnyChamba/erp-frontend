<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Check, CreditCard, ListChecks, Package, Plus, Printer, Trash2, Users, Wrench, X } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { formatMoney } from '@/lib/services/formatters'
import {
  calculateDynamicInvoiceLine,
  calculateDynamicInvoiceTotals,
} from '@/lib/services/tax-calculation'
import { syncRowTaxUnits } from '@/lib/services/invoice-line-taxes'
import type { TaxItem } from '@/services/taxes.service'
import type { CustomerItem } from '@/services/contacts.service'
import type {
  InventoryArticle,
  InventoryServiceItem,
  InventorySubcontractItem,
  InventoryWarehouse,
} from '@/services/inventory.service'
import type { BranchItem } from '@/services/config.service'
import type { EmissionPointItem } from '@/services/emission-points.service'
import type { InvoiceItem } from '@/services/invoices.service'
import type {
  InvoiceDetailRowForm,
  InvoiceDetailTab,
  InvoiceFormState,
} from '../invoice.types'

const props = defineProps<{
  form: InvoiceFormState
  isReadOnly: boolean
  saving: boolean
  selectedCustomerId: number | null
  activeDetailTab: InvoiceDetailTab
  nextSequentialPreview: string
  cashReceived: number | null
  viewingInvoice: InvoiceItem | null
  customers: CustomerItem[]
  warehouses: InventoryWarehouse[]
  branches: BranchItem[]
  emissionPoints: EmissionPointItem[]
  articles: InventoryArticle[]
  services: InventoryServiceItem[]
  subcontracts: InventorySubcontractItem[]
  taxCatalog: TaxItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit'): void
  (e: 'open-quick-customer'): void
  (e: 'select-customer', id: string | number): void
  (e: 'emission-point-change'): void
  (e: 'update:activeDetailTab', tab: InvoiceDetailTab): void
  (e: 'update:cashReceived', val: number | null): void
  (e: 'add-row', tab: InvoiceDetailTab): void
  (e: 'remove-row-uid', uid: number): void
  (e: 'select-article', row: InvoiceDetailRowForm, id: string | number): void
  (e: 'select-service', row: InvoiceDetailRowForm, id: string | number): void
  (e: 'select-subcontract', row: InvoiceDetailRowForm, id: string | number): void
  (e: 'print-a4', inv: InvoiceItem): void
}>()

const isRegisteredCustomer = computed(() => Boolean(props.form.customer_id_number))
const countArticles = computed(() => props.form.details.filter((d) => d.item_type === 'ITEM').length)
const countServices = computed(
  () => props.form.details.filter((d) => d.item_type === 'SERVICE').length,
)
const countSubcontracts = computed(
  () => props.form.details.filter((d) => d.item_type === 'SUBCONTRACT').length,
)

const visibleDetails = computed(() => {
  if (props.activeDetailTab === 'ALL') return props.form.details
  return props.form.details.filter((d) => d.item_type === props.activeDetailTab)
})

const addRowButtonLabel = computed(() => {
  if (props.activeDetailTab === 'ITEM') return 'Agregar Artículo'
  if (props.activeDetailTab === 'SERVICE') return 'Agregar Servicio'
  if (props.activeDetailTab === 'SUBCONTRACT') return 'Agregar Subcontrato'
  return 'Agregar Línea'
})

const activeTaxes = computed(() => props.taxCatalog.filter((t) => t.status === 'ACTIVO'))
const vatTaxOptions = computed(() =>
  activeTaxes.value.filter((t) => String(t.sri_tax_code) === '2'),
)
const extraTaxOptions = computed(() =>
  activeTaxes.value.filter((t) => String(t.sri_tax_code) !== '2'),
)
const taxById = computed(() => new Map(props.taxCatalog.map((t) => [t.id, t])))

const getInitials = (text?: string | null): string => {
  const parts = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'CL'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] || ''}${parts[1]![0] || ''}`.toUpperCase()
}

const customerOptions = computed<SearchableSelectOption[]>(() =>
  props.customers.map((c) => ({
    value: c.id,
    label: c.razon_social,
    subtitle: `RUC/C.I.: ${c.num_document}`,
    meta: [c.email, c.telefono].filter(Boolean).join(' • '),
    avatarText: getInitials(c.razon_social),
  })),
)

const warehouseSelectOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: '-- Predeterminada / Automática --' },
  ...props.warehouses.map((w) => ({
    value: w.id,
    label: `${w.code ? `[${w.code}] ` : ''}${w.name}`,
  })),
])

const rowWarehouseOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Por Defecto' },
  ...props.warehouses.map((w) => ({
    value: w.id,
    label: w.name,
  })),
])

const emissionPointOptions = computed<SearchableSelectOption[]>(() =>
  branchEmissionPoints.value.map((pt) => ({
    value: pt.serie,
    label: `${pt.serie} - ${pt.description}`,
  })),
)

const paymentMethodOptions: SearchableSelectOption[] = [
  { value: '01', label: '01 - Sin utilización del sistema financiero (Efectivo)' },
  { value: '15', label: '15 - Compensación de deudas' },
  { value: '16', label: '16 - Tarjeta de Débito' },
  { value: '17', label: '17 - Dinero Electrónico' },
  { value: '18', label: '18 - Tarjeta Prepago' },
  { value: '19', label: '19 - Tarjeta de Crédito' },
  { value: '20', label: '20 - Otros con utilización del sistema financiero' },
  { value: '21', label: '21 - Endoso de títulos' },
]

const timeUnitOptions: SearchableSelectOption[] = [
  { value: 'dias', label: 'Días' },
  { value: 'meses', label: 'Meses' },
  { value: 'anos', label: 'Años' },
]

const hasCashPayment = computed(() =>
  props.form.payments.length > 0
    ? props.form.payments.some((p) => p.formaPago === '01')
    : props.form.payment_method === '01',
)

const paymentsSum = computed(() =>
  Number(
    props.form.payments
      .reduce((acc, p, idx) => {
        const val =
          props.form.payments.length === 1 && idx === 0
            ? Number(calculatedTotals.value.total || 0)
            : Number(p.total || 0)
        return acc + val
      }, 0)
      .toFixed(2),
  ),
)

const addPaymentRow = () => {
  const currentTotal = Number(calculatedTotals.value.total || 0)
  if (props.form.payments.length === 1 && Number(props.form.payments[0]?.total || 0) === 0) {
    props.form.payments[0]!.total = Number(currentTotal.toFixed(2))
  }
  const used = props.form.payments.reduce((acc, p) => acc + Number(p.total || 0), 0)
  const remaining = Math.max(0, Number((currentTotal - used).toFixed(2)))
  props.form.payments.push({
    formaPago: '20',
    total: remaining,
    plazo: 0,
    unidadTiempo: 'dias',
  })
}

const removePaymentRow = (idx: number) => {
  if (props.form.payments.length <= 1) return
  props.form.payments.splice(idx, 1)
  if (props.form.payments[0]) {
    props.form.payment_method = props.form.payments[0].formaPago
  }
}

const onPrimaryPaymentChange = (val: unknown) => {
  const code = String(val || '01')
  if (props.form.payments[0]) {
    props.form.payments[0].formaPago = code
  }
}

const onPaymentRowMethodChange = (idx: number, val: unknown) => {
  if (idx === 0) {
    props.form.payment_method = String(val || '01')
  }
}

const articleSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.articles.map((a) => ({
    value: a.id,
    label: a.name,
    subtitle: `Código: ${a.code}`,
    meta: `Stock: ${Number(a.stockCurrent || 0)} • ${formatMoney(Number(a.salePrice || 0))}`,
    avatarText: a.code?.slice(0, 2).toUpperCase() || 'AR',
  })),
)

const serviceSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.services.map((s) => ({
    value: s.id,
    label: s.name,
    subtitle: `Código: ${s.code}`,
    meta: formatMoney(Number(s.salePrice || 0)),
    avatarText: 'SV',
  })),
)

const subcontractSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.subcontracts.map((m) => ({
    value: m.id,
    label: m.name,
    subtitle: `Código: ${m.code}`,
    meta: formatMoney(Number(m.suggestedPrice || 0)),
    avatarText: 'MO',
  })),
)

const vatSelectOptions = computed<SearchableSelectOption[]>(() =>
  vatTaxOptions.value.map((vt) => ({
    value: vt.id,
    label: vt.verified === false ? `${vt.description} (Sin verificar)` : vt.description,
  })),
)

const getAppliedTaxesForRow = (row: InvoiceDetailRowForm): TaxItem[] => {
  const ids = [row.vat_tax_id, ...(row.extra_tax_ids || [])].filter((id): id is number => Boolean(id))
  return ids.map((id) => taxById.value.get(id)).filter((t): t is TaxItem => Boolean(t))
}

const rowHasSpecificTax = (row: InvoiceDetailRowForm): boolean =>
  getAppliedTaxesForRow(row).some((t) => t.calculation_method === 'SPECIFIC_PER_UNIT')

const getExtraTaxesForRow = (row: InvoiceDetailRowForm): TaxItem[] =>
  (row.extra_tax_ids || [])
    .map((id) => taxById.value.get(id))
    .filter((t): t is TaxItem => Boolean(t))

const openTaxMenuUid = ref<number | null>(null)
const taxMenuPos = ref({ top: 0, left: 0 })

const activeMenuRow = computed(
  () => props.form.details.find((d) => d._uid === openTaxMenuUid.value) || null,
)

const closeTaxMenu = () => {
  openTaxMenuUid.value = null
}

const openTaxMenu = (row: InvoiceDetailRowForm, event: MouseEvent) => {
  if (props.isReadOnly) return
  if (openTaxMenuUid.value === row._uid) {
    closeTaxMenu()
    return
  }
  const btn = event.currentTarget as HTMLElement | null
  if (btn) {
    const rect = btn.getBoundingClientRect()
    taxMenuPos.value = {
      top: rect.bottom + 4,
      left: Math.min(rect.left, window.innerWidth - 260),
    }
  }
  openTaxMenuUid.value = row._uid
}

const handleDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && openTaxMenuUid.value !== null) {
    closeTaxMenu()
  }
}

const handleDocumentMousedown = (e: MouseEvent) => {
  if (openTaxMenuUid.value === null) return
  const target = e.target as HTMLElement | null
  if (target?.closest('[data-tax-menu-popover]') || target?.closest('[data-tax-menu-trigger]')) {
    return
  }
  closeTaxMenu()
}

onMounted(() => {
  document.addEventListener('keydown', handleDocumentKeydown)
  document.addEventListener('mousedown', handleDocumentMousedown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleDocumentKeydown)
  document.removeEventListener('mousedown', handleDocumentMousedown)
})

const toggleExtraTax = (row: InvoiceDetailRowForm, taxId: number) => {
  if (!row.extra_tax_ids) row.extra_tax_ids = []
  const idx = row.extra_tax_ids.indexOf(taxId)
  if (idx === -1) {
    const tax = taxById.value.get(taxId)
    if (tax) {
      // Asegurar máximo un impuesto por sri_tax_code en la línea
      row.extra_tax_ids = row.extra_tax_ids.filter(
        (id) => String(taxById.value.get(id)?.sri_tax_code) !== String(tax.sri_tax_code),
      )
    }
    row.extra_tax_ids.push(taxId)
  } else {
    row.extra_tax_ids.splice(idx, 1)
  }
  syncRowTaxUnits(row, taxById.value)
}

const removeExtraTax = (row: InvoiceDetailRowForm, taxId: number) => {
  if (!row.extra_tax_ids) return
  row.extra_tax_ids = row.extra_tax_ids.filter((id) => id !== taxId)
  syncRowTaxUnits(row, taxById.value)
}

const onQuantityChange = (row: InvoiceDetailRowForm) => {
  syncRowTaxUnits(row, taxById.value)
}

const getRowTotals = (row: InvoiceDetailRowForm) =>
  calculateDynamicInvoiceLine({
    quantity: row.quantity,
    unit_price: row.unit_price,
    discount: row.discount,
    tax_units: row.tax_units,
    applied_taxes: getAppliedTaxesForRow(row),
  })

const calculatedTotals = computed(() =>
  calculateDynamicInvoiceTotals(
    props.form.details.map((row) => ({
      quantity: row.quantity,
      unit_price: row.unit_price,
      discount: row.discount,
      tax_units: row.tax_units,
      applied_taxes: getAppliedTaxesForRow(row),
    })),
  ),
)

const cashChange = computed(() => {
  const rec = Number(props.cashReceived || 0)
  const total = Number(calculatedTotals.value.total || 0)
  return rec >= total ? Number((rec - total).toFixed(2)) : 0
})

const cashMissing = computed(() => {
  const rec = Number(props.cashReceived || 0)
  const total = Number(calculatedTotals.value.total || 0)
  return rec > 0 && rec < total ? Number((total - rec).toFixed(2)) : 0
})

const getArticleStockInfo = (itemId?: number) => {
  if (!itemId) return null
  const item = props.articles.find((a) => a.id === Number(itemId))
  if (!item) return null
  return { stock: Number(item.stockCurrent ?? 0), unit: item.unit || 'UND' }
}

const branchEmissionPoints = computed(() => {
  const pts = props.emissionPoints.filter(
    (p) => !props.form.branchId || p.branch?.id === props.form.branchId,
  )
  return pts.length > 0
    ? pts
    : [{ id: 0, serie: props.form.emission_point || '001', description: 'Serie Predeterminada' }]
})
</script>

<template>
  <Card padding="lg">
    <FormHeader
      badge="VENTAS • FACTURACIÓN SRI ECUADOR"
      :title="
        isReadOnly
          ? `Detalle de Factura ${viewingInvoice?.invoice_number || ''}`
          : 'Emitir Factura Electrónica Normal'
      "
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('submit')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 space-y-6 border-0 p-0">
        <!-- Cliente -->
        <section class="space-y-4">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Datos del Cliente (Comprador)
          </div>

          <FormField label="Cliente" required>
            <SearchableSelect
              :model-value="selectedCustomerId ?? ''"
              :options="customerOptions"
              :disabled="isReadOnly"
              placeholder="Seleccione cliente..."
              search-placeholder="Buscar cliente por nombre, RUC o correo..."
              allow-clear
              @update:model-value="emit('select-customer', $event)"
            >
              <template v-if="!isReadOnly" #header-action="{ close }">
                <button
                  type="button"
                  class="font-semibold text-ds-primary hover:underline cursor-pointer"
                  @click="close(); emit('open-quick-customer')"
                >
                  + Nuevo Cliente
                </button>
              </template>
              <template v-if="!isReadOnly" #footer="{ close }">
                <button
                  type="button"
                  class="font-semibold text-ds-primary hover:underline cursor-pointer"
                  @click="close(); emit('open-quick-customer')"
                >
                  + Crear nuevo cliente
                </button>
              </template>
            </SearchableSelect>
          </FormField>

          <div v-if="isRegisteredCustomer" class="grid grid-cols-1 gap-3 md:grid-cols-12">
            <FormField label="RUC / Cédula" required class="md:col-span-4">
              <Input v-model="form.customer_id_number" class="font-mono" readonly disabled required />
            </FormField>
            <FormField label="Razón Social / Nombre Completo" required class="md:col-span-8">
              <Input v-model="form.customer_name" readonly disabled required />
            </FormField>
            <FormField label="Dirección" class="md:col-span-6">
              <Input v-model="form.customer_address" readonly disabled />
            </FormField>
            <FormField label="Correo Electrónico" class="md:col-span-3">
              <Input v-model="form.customer_email" type="email" readonly disabled />
            </FormField>
            <FormField label="Teléfono" class="md:col-span-3">
              <Input v-model="form.customer_phone" readonly disabled />
            </FormField>
          </div>
        </section>

        <!-- Cabecera SRI -->
        <section class="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-12">
          <FormField label="Bodega de Despacho (Inventario)" class="md:col-span-4">
            <SearchableSelect
              :model-value="form.warehouseId ?? ''"
              :options="warehouseSelectOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="form.warehouseId = $event ? Number($event) : undefined"
            />
          </FormField>

          <FormField label="Establecimiento" class="md:col-span-2">
            <Input
              :model-value="form.establishment"
              maxlength="3"
              class="text-center font-mono"
              disabled
              readonly
            />
          </FormField>

          <FormField label="Punto de Emisión" required class="md:col-span-2">
            <SearchableSelect
              v-model="form.emission_point"
              :options="emissionPointOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
              @change="emit('emission-point-change')"
            />
            <div v-if="nextSequentialPreview" class="mt-1 font-mono text-xs text-[var(--text-secondary)]">
              Secuencial: #{{ nextSequentialPreview }}
            </div>
          </FormField>

          <FormField label="Fecha de Emisión" required class="md:col-span-2">
            <Input v-model="form.issue_date" type="date" readonly disabled required />
          </FormField>

          <FormField label="Forma de Pago SRI" class="md:col-span-2">
            <SearchableSelect
              v-model="form.payment_method"
              :options="paymentMethodOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="onPrimaryPaymentChange"
            />
          </FormField>
        </section>

        <!-- Detalles -->
        <section class="space-y-4 border-t border-[var(--border-subtle)] pt-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors"
                :class="
                  activeDetailTab === 'ITEM'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                "
                @click="emit('update:activeDetailTab', 'ITEM')"
              >
                <Package class="h-3.5 w-3.5" />
                <span>Artículos Físicos</span>
                <span
                  class="rounded px-1.5 py-0.5 text-[11px]"
                  :class="
                    activeDetailTab === 'ITEM'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-app)] text-[var(--text-secondary)]'
                  "
                >
                  {{ countArticles }}
                </span>
              </button>

              <button
                type="button"
                class="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors"
                :class="
                  activeDetailTab === 'SERVICE'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                "
                @click="emit('update:activeDetailTab', 'SERVICE')"
              >
                <Wrench class="h-3.5 w-3.5" />
                <span>Servicios Propios</span>
                <span
                  class="rounded px-1.5 py-0.5 text-[11px]"
                  :class="
                    activeDetailTab === 'SERVICE'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-app)] text-[var(--text-secondary)]'
                  "
                >
                  {{ countServices }}
                </span>
              </button>

              <button
                type="button"
                class="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors"
                :class="
                  activeDetailTab === 'SUBCONTRACT'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                "
                @click="emit('update:activeDetailTab', 'SUBCONTRACT')"
              >
                <Users class="h-3.5 w-3.5" />
                <span>Subcontratos / Mano de Obra</span>
                <span
                  class="rounded px-1.5 py-0.5 text-[11px]"
                  :class="
                    activeDetailTab === 'SUBCONTRACT'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-app)] text-[var(--text-secondary)]'
                  "
                >
                  {{ countSubcontracts }}
                </span>
              </button>

              <button
                type="button"
                class="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors"
                :class="
                  activeDetailTab === 'ALL'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                "
                @click="emit('update:activeDetailTab', 'ALL')"
              >
                <ListChecks class="h-3.5 w-3.5" />
                <span>Todos</span>
                <span
                  class="rounded px-1.5 py-0.5 text-[11px]"
                  :class="
                    activeDetailTab === 'ALL'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-app)] text-[var(--text-secondary)]'
                  "
                >
                  {{ form.details.length }}
                </span>
              </button>
            </div>

            <Button
              v-if="!isReadOnly"
              type="button"
              variant="outline"
              size="sm"
              @click="emit('add-row', activeDetailTab)"
            >
              <Plus class="h-3.5 w-3.5" />
              {{ addRowButtonLabel }}
            </Button>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th class="min-w-[260px] px-3 py-2.5">Ítem / Descripción</th>
                  <th class="w-40 px-3 py-2.5">Bodega Despacho</th>
                  <th class="w-24 px-3 py-2.5 text-center">Cant.</th>
                  <th class="w-28 px-3 py-2.5 text-right">Precio ($)</th>
                  <th class="w-24 px-3 py-2.5 text-right">Desc. ($)</th>
                  <th class="w-44 px-3 py-2.5">Impuestos SRI</th>
                  <th class="w-28 px-3 py-2.5 text-right">Subtotal</th>
                  <th v-if="!isReadOnly" class="w-12 px-3 py-2.5 text-center"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-if="visibleDetails.length === 0">
                  <td
                    :colspan="isReadOnly ? 7 : 8"
                    class="px-4 py-8 text-center text-xs text-[var(--text-secondary)]"
                  >
                    No hay ítems en esta categoría.
                  </td>
                </tr>
                <tr v-for="row in visibleDetails" :key="row._uid">
                  <td class="space-y-1.5 px-2 py-2">
                    <SearchableSelect
                      v-if="row.item_type === 'ITEM'"
                      :model-value="row.item_id ?? ''"
                      :options="articleSelectOptions"
                      :disabled="isReadOnly"
                      :required="!row.description"
                      placeholder="-- Seleccionar Artículo --"
                      search-placeholder="Buscar artículo..."
                      @update:model-value="emit('select-article', row, $event)"
                    />
                    <SearchableSelect
                      v-else-if="row.item_type === 'SERVICE'"
                      :model-value="row.item_id ?? ''"
                      :options="serviceSelectOptions"
                      :disabled="isReadOnly"
                      :required="!row.description"
                      placeholder="-- Seleccionar Servicio --"
                      search-placeholder="Buscar servicio..."
                      @update:model-value="emit('select-service', row, $event)"
                    />
                    <SearchableSelect
                      v-else
                      :model-value="row.item_id ?? ''"
                      :options="subcontractSelectOptions"
                      :disabled="isReadOnly"
                      :required="!row.description"
                      placeholder="-- Seleccionar Subcontrato --"
                      search-placeholder="Buscar subcontrato..."
                      @update:model-value="emit('select-subcontract', row, $event)"
                    />

                    <Input
                      v-if="isReadOnly && !row.item_id && row.description"
                      v-model="row.description"
                      placeholder="Descripción *"
                      disabled
                    />
                    <div
                      v-if="row.item_type === 'ITEM' && getArticleStockInfo(row.item_id)"
                      class="text-[11px] text-[var(--text-secondary)]"
                    >
                      Stock: {{ getArticleStockInfo(row.item_id)?.stock }}
                      {{ getArticleStockInfo(row.item_id)?.unit }}
                    </div>
                  </td>
                  <td class="px-2 py-2">
                    <SearchableSelect
                      v-if="row.item_type === 'ITEM'"
                      :model-value="row.warehouse_id ?? ''"
                      :options="rowWarehouseOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="row.warehouse_id = $event ? Number($event) : undefined"
                    />
                    <span v-else class="text-[11px] italic text-[var(--text-secondary)]">
                      No aplica
                    </span>
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.quantity"
                      type="number"
                      step="0.01"
                      min="0.01"
                      class="text-center font-mono"
                      required
                      @update:model-value="onQuantityChange(row)"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <Input
                      v-model.number="row.unit_price"
                      type="number"
                      step="0.01"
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
                  <td class="space-y-1.5 px-2 py-2">
                    <SearchableSelect
                      :model-value="row.vat_tax_id ?? ''"
                      :options="vatSelectOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      placeholder="Seleccione IVA..."
                      required
                      @update:model-value="row.vat_tax_id = $event ? Number($event) : null"
                    />
                    <div class="flex flex-wrap items-center gap-1">
                      <span
                        v-for="et in getExtraTaxesForRow(row)"
                        :key="et.id"
                        class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)]"
                      >
                        <span>{{ et.description }}</span>
                        <button
                          v-if="!isReadOnly"
                          type="button"
                          class="inline-flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                          :aria-label="`Quitar ${et.description}`"
                          @click="removeExtraTax(row, et.id)"
                        >
                          <X class="h-3 w-3" />
                        </button>
                      </span>
                      <button
                        v-if="!isReadOnly && extraTaxOptions.length > 0"
                        type="button"
                        data-tax-menu-trigger
                        class="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                        aria-label="Agregar impuesto adicional"
                        aria-haspopup="menu"
                        :aria-expanded="openTaxMenuUid === row._uid"
                        @click="openTaxMenu(row, $event)"
                      >
                        <Plus class="h-3 w-3" />
                        <span>Impuesto</span>
                      </button>
                    </div>
                    <Input
                      v-if="rowHasSpecificTax(row)"
                      v-model.number="row.tax_units"
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      class="font-mono text-xs"
                      placeholder="Unid. tributables"
                      aria-label="Unidades tributables"
                      @update:model-value="row.tax_units_manual = true"
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(getRowTotals(row).subtotal) }}
                  </td>
                  <td v-if="!isReadOnly" class="px-2 py-2 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      @click="emit('remove-row-uid', row._uid)"
                    >
                      <Trash2 class="h-3.5 w-3.5 text-[var(--color-danger)]" />
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Formas de Pago, Notas y Totales -->
        <section class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-12">
          <div class="space-y-4 md:col-span-7">
            <!-- Formas de pago múltiples y plazo -->
            <div class="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 class="text-xs font-semibold uppercase tracking-wider text-ds-text-secondary mb-0">
                    Formas de Pago y Plazo SRI
                  </h4>
                  <p
                    v-if="form.payments.length > 1 && Math.abs(paymentsSum - calculatedTotals.total) > 0.01"
                    class="text-xs text-ds-danger mb-0 mt-0.5"
                  >
                    Suma de pagos ({{ formatMoney(paymentsSum) }}) debe igualar el total ({{ formatMoney(calculatedTotals.total) }}).
                  </p>
                </div>
                <Button
                  v-if="!isReadOnly"
                  type="button"
                  variant="outline"
                  size="sm"
                  @click="addPaymentRow"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Agregar Forma de Pago
                </Button>
              </div>

              <div class="space-y-2">
                <div
                  v-for="(pay, pIdx) in form.payments"
                  :key="pIdx"
                  class="grid grid-cols-1 gap-2 rounded-lg border border-ds-border bg-ds-surface-alt/40 p-2.5 sm:grid-cols-12 sm:items-end"
                >
                  <div class="sm:col-span-5">
                    <label class="block text-[11px] font-medium text-ds-text-secondary mb-1">
                      Forma de Pago
                    </label>
                    <SearchableSelect
                      v-model="pay.formaPago"
                      :options="paymentMethodOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="onPaymentRowMethodChange(pIdx, $event)"
                    />
                  </div>

                  <div class="sm:col-span-3">
                    <label class="block text-[11px] font-medium text-ds-text-secondary mb-1">
                      Valor ($)
                    </label>
                    <Input
                      :model-value="form.payments.length === 1 ? Number(calculatedTotals.total.toFixed(2)) : pay.total"
                      type="number"
                      step="0.01"
                      min="0"
                      :disabled="isReadOnly || form.payments.length === 1"
                      class="text-right font-mono"
                      @update:model-value="pay.total = Number($event || 0)"
                    />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-[11px] font-medium text-ds-text-secondary mb-1">
                      Plazo
                    </label>
                    <Input
                      :model-value="pay.plazo ?? 0"
                      type="number"
                      min="0"
                      step="1"
                      :disabled="isReadOnly"
                      class="text-right font-mono"
                      @update:model-value="pay.plazo = Number($event || 0)"
                    />
                  </div>

                  <div :class="form.payments.length > 1 && !isReadOnly ? 'sm:col-span-1' : 'sm:col-span-2'">
                    <label class="block text-[11px] font-medium text-ds-text-secondary mb-1">
                      Unidad
                    </label>
                    <SearchableSelect
                      :model-value="pay.unidadTiempo || 'dias'"
                      :options="timeUnitOptions"
                      :searchable="false"
                      :disabled="isReadOnly"
                      @update:model-value="pay.unidadTiempo = String($event || 'dias')"
                    />
                  </div>

                  <div v-if="form.payments.length > 1 && !isReadOnly" class="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Eliminar forma de pago"
                      @click="removePaymentRow(pIdx)"
                    >
                      <Trash2 class="h-4 w-4 text-ds-danger" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <FormField label="Notas / Observaciones">
                <Textarea
                  v-model="form.notes"
                  :rows="3"
                  placeholder="Condiciones de entrega, garantía, observaciones internas..."
                />
              </FormField>
            </div>
          </div>

          <div class="md:col-span-5">
            <div class="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm shadow-sm">
              <h4 class="text-sm font-semibold text-[var(--text-primary)] mb-0">
                Resumen de Factura
              </h4>

              <div class="space-y-2.5">
                <div
                  v-for="ht in calculatedTotals.header_taxes"
                  :key="'sub-' + ht.sri_tax_code + '-' + ht.tax_code + '-' + ht.tax_rate"
                  class="flex items-center justify-between"
                >
                  <span class="text-[var(--text-secondary)]">Subtotal {{ ht.description }}</span>
                  <span class="font-mono text-[var(--text-primary)]">{{ formatMoney(ht.tax_base) }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-[var(--text-secondary)]">Subtotal sin impuestos</span>
                  <span class="font-mono text-[var(--text-primary)]">
                    {{ formatMoney(calculatedTotals.subtotal) }}
                  </span>
                </div>
                <div v-if="calculatedTotals.discount_total > 0" class="flex items-center justify-between">
                  <span class="text-[var(--text-secondary)]">Descuento</span>
                  <span class="font-mono text-[var(--color-danger)]">
                    -{{ formatMoney(calculatedTotals.discount_total) }}
                  </span>
                </div>
                <div
                  v-for="ht in calculatedTotals.header_taxes"
                  :key="'tax-' + ht.sri_tax_code + '-' + ht.tax_code + '-' + ht.tax_rate"
                  class="flex items-center justify-between"
                >
                  <span class="text-[var(--text-secondary)]">{{ ht.description }}</span>
                  <span class="font-mono text-[var(--text-primary)]">{{ formatMoney(ht.tax_value) }}</span>
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                <span class="text-base font-bold text-[var(--text-primary)]">VALOR TOTAL</span>
                <span class="font-mono text-lg font-bold text-[var(--text-primary)]">
                  {{ formatMoney(calculatedTotals.total) }}
                </span>
              </div>

              <div
                v-if="hasCashPayment"
                class="space-y-3 border-t border-[var(--border-subtle)] pt-4"
              >
                <div class="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <CreditCard class="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>Liquidación y Control de Efectivo</span>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-medium text-[var(--text-secondary)]">
                    Efectivo Recibido (USD)
                  </span>
                  <div class="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-ds-surface-hover hover:text-[var(--text-primary)] cursor-pointer"
                      @click="
                        emit('update:cashReceived', Number(calculatedTotals.total.toFixed(2)))
                      "
                    >
                      Importe Exacto
                    </button>
                    <button
                      v-for="amt in [10, 20, 50, 100]"
                      :key="amt"
                      type="button"
                      class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-ds-surface-hover hover:text-[var(--text-primary)] cursor-pointer"
                      @click="emit('update:cashReceived', amt)"
                    >
                      ${{ amt }}
                    </button>
                  </div>
                </div>

                <div class="flex h-10 items-center overflow-hidden rounded-lg border border-ds-border bg-ds-input focus-within:border-ds-primary focus-within:ring-2 focus-within:ring-ds-primary/20">
                  <span class="flex h-full items-center border-r border-ds-border bg-[var(--bg-app)] px-3 text-sm font-semibold text-[var(--text-secondary)]">
                    $
                  </span>
                  <input
                    :value="cashReceived ?? ''"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    class="h-full w-full bg-transparent px-3 text-right font-mono text-sm font-semibold text-ds-text outline-none"
                    @input="
                      emit(
                        'update:cashReceived',
                        ($event.target as HTMLInputElement).value === ''
                          ? null
                          : Number(($event.target as HTMLInputElement).value),
                      )
                    "
                  />
                </div>

                <div
                  class="flex items-center justify-between gap-3 rounded-xl border p-3.5"
                  :class="
                    cashMissing > 0
                      ? 'border-ds-danger/30 bg-ds-danger-soft text-ds-danger'
                      : 'border-ds-success/30 bg-ds-success-soft text-ds-success'
                  "
                >
                  <div class="space-y-1">
                    <div class="text-xs font-semibold">
                      {{ cashMissing > 0 ? 'Falta por cobrar' : 'Cambio / Vuelto a entregar' }}
                    </div>
                    <span
                      v-if="cashMissing <= 0 && (cashReceived != null || calculatedTotals.total === 0)"
                      class="inline-flex items-center gap-1 rounded-md bg-ds-success/15 px-2 py-0.5 text-[11px] font-semibold text-ds-success"
                    >
                      <Check class="h-3 w-3" />
                      Pago Completo
                    </span>
                  </div>
                  <span class="font-mono text-lg font-bold">
                    {{ cashMissing > 0 ? formatMoney(cashMissing) : formatMoney(cashChange) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        submit-label="Emitir Factura"
        @cancel="emit('close')"
      >
        <template v-if="isReadOnly && viewingInvoice" #extra>
          <Button type="button" variant="outline" @click="emit('print-a4', viewingInvoice)">
            <Printer class="h-4 w-4" />
            Imprimir RIDE (A4)
          </Button>
        </template>
      </FormActions>
    </form>

    <Teleport to="body">
      <div
        v-if="activeMenuRow"
        data-tax-menu-popover
        role="menu"
        aria-label="Impuestos adicionales disponibles"
        class="fixed z-50 w-64 rounded-lg border border-ds-border bg-ds-surface p-2 shadow-xl"
        :style="{ top: `${taxMenuPos.top}px`, left: `${taxMenuPos.left}px` }"
      >
        <div class="mb-1.5 border-b border-ds-border px-2 pb-1 text-[11px] font-semibold text-ds-text-secondary">
          Impuestos adicionales
        </div>
        <div class="max-h-56 space-y-1 overflow-y-auto">
          <label
            v-for="et in extraTaxOptions"
            :key="et.id"
            role="menuitemcheckbox"
            :aria-checked="(activeMenuRow.extra_tax_ids || []).includes(et.id)"
            class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-ds-text hover:bg-ds-surface-hover"
          >
            <span class="flex items-center gap-2">
              <input
                type="checkbox"
                :checked="(activeMenuRow.extra_tax_ids || []).includes(et.id)"
                class="h-3.5 w-3.5 rounded border-ds-border text-primary"
                @change="toggleExtraTax(activeMenuRow, et.id)"
              />
              <span>{{ et.description }}</span>
            </span>
            <Badge v-if="et.verified === false" variant="warning">Sin verificar</Badge>
          </label>
        </div>
      </div>
    </Teleport>
  </Card>
</template>
