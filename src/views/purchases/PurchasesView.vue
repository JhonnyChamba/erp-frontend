<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Eye, FileCheck, Plus, Search, XCircle } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Badge from '@/components/ui/Badge.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import PurchaseForm, { type PurchaseFormState } from './components/PurchaseForm.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { matchesPeriodFilter, PERIOD_FILTER_OPTIONS } from '@/lib/services/list-filters'
import { usePagination } from '@/composables/usePagination'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { getTaxes, resolveDefaultVatTax } from '@/services/taxes.service'
import { toastService } from '@/lib/services/toast'
import { todayLocalISO } from '@/utils/local-date'
import {
  cancelPurchase,
  createPurchase,
  getPurchaseById,
  getPurchases,
  type PurchaseItem,
} from '@/services/purchases.service'
import { getProviders, type ProviderItem } from '@/services/contacts.service'
import {
  getInventoryItems,
  getInventoryWarehouses,
  type InventoryArticle,
  type InventoryWarehouse,
} from '@/services/inventory.service'
import { getDocumentTypes, type DocumentTypeItem } from '@/services/document-types.service'

const router = useRouter()

const loading = ref(false)
const saving = ref(false)
const isFormOpen = ref(false)
const isViewMode = ref(false)

const purchasesList = ref<PurchaseItem[]>([])
const providersList = ref<ProviderItem[]>([])
const warehousesList = ref<InventoryWarehouse[]>([])
const articlesList = ref<InventoryArticle[]>([])
const docTypes = ref<DocumentTypeItem[]>([])

const searchTerm = ref('')
const filterWarehouseId = ref<string>('')
const filterStatus = ref<string>('TODOS')
const periodFilter = ref<string>('ALL')

const cancelDialogOpen = ref(false)
const purchaseToCancel = ref<PurchaseItem | null>(null)
const canceling = ref(false)

const activeWarehouses = computed(() => warehousesList.value.filter((w) => w.status !== false))
const activeProviders = computed(() => providersList.value.filter((p) => p.estado === 'activo'))
const activeArticles = computed(() => articlesList.value.filter((a) => a.status !== false))

const purchaseStatusOptions = [
  { value: 'TODOS', label: 'Estado: Todas' },
  { value: 'COMPLETED', label: 'Ingresadas' },
  { value: 'CANCELED', label: 'Anuladas' },
]

const purchasePeriodOptions = PERIOD_FILTER_OPTIONS

const warehouseFilterOptions = computed(() => [
  { value: '', label: 'Bodega: Todas' },
  ...activeWarehouses.value.map((wh) => ({ value: String(wh.id), label: wh.name })),
])

const filteredPurchases = computed(() => {
  const q = searchTerm.value.trim().toLowerCase()
  return purchasesList.value.filter((p) => {
    if (filterStatus.value !== 'TODOS' && p.status !== filterStatus.value) return false
    if (filterWarehouseId.value && p.warehouse_id !== Number(filterWarehouseId.value)) return false
    if (!matchesPeriodFilter(p.issue_date, periodFilter.value)) return false
    if (!q) return true
    return (
      (p.invoice_number || '').toLowerCase().includes(q) ||
      (p.provider_name || '').toLowerCase().includes(q) ||
      (p.provider_id_number || '').toLowerCase().includes(q)
    )
  })
})

const { currentPage, pageSize, paginatedItems: paginatedPurchases } = usePagination(
  filteredPurchases,
  10,
)

const providerDocTypeOptions = computed(() => {
  const filtered = docTypes.value.filter(
    (dt) => dt.status === 'ACTIVO' && (dt.type === 'TODOS' || dt.type === 'PROVEEDOR'),
  )
  if (filtered.length === 0) {
    return [
      { value: '04', label: 'RUC (04)' },
      { value: '05', label: 'Cédula (05)' },
      { value: '06', label: 'Pasaporte (06)' },
    ]
  }
  return filtered.map((dt) => ({ value: dt.code, label: `${dt.name} (${dt.code})` }))
})

const purchaseForm = ref<PurchaseFormState>({
  provider_id: null,
  provider_name: '',
  provider_id_type: '04',
  provider_id_number: '',
  provider_email: '',
  provider_phone: '',
  provider_address: '',
  establishment: '001',
  emission_point: '001',
  sequential: '',
  authorization_number: '',
  issue_date: todayLocalISO(),
  warehouse_id: null,
  payment_method: 'contado',
  notes: '',
  items: [],
})

const onProviderSelect = () => {
  if (!purchaseForm.value.provider_id) {
    purchaseForm.value.provider_name = ''
    purchaseForm.value.provider_id_type = '04'
    purchaseForm.value.provider_id_number = ''
    purchaseForm.value.provider_email = ''
    purchaseForm.value.provider_phone = ''
    purchaseForm.value.provider_address = ''
    return
  }
  const prov = providersList.value.find(
    (p) => Number(p.id) === Number(purchaseForm.value.provider_id),
  )
  if (prov) {
    purchaseForm.value.provider_name = prov.razon_social || prov.nombre_comercial || ''
    purchaseForm.value.provider_id_type = prov.tipo_documento || '04'
    purchaseForm.value.provider_id_number = prov.num_document || ''
    purchaseForm.value.provider_email = prov.email || ''
    purchaseForm.value.provider_phone = prov.telefono || ''
    purchaseForm.value.provider_address = prov.direccion || ''
    if (prov.forma_pago) purchaseForm.value.payment_method = prov.forma_pago
  }
}

const defaultVatRate = ref<number>(15)

const addItemRow = () => {
  purchaseForm.value.items.push({
    item_type: 'PRODUCT',
    item_id: undefined,
    code: '',
    description: '',
    unit: 'UND',
    quantity: 1,
    unit_cost: 0,
    tax_rate: defaultVatRate.value,
  })
}

const removeItemRow = (index: number) => {
  if (purchaseForm.value.items.length <= 1) {
    toastService.error('La compra debe contener al menos un producto', 'Error en Compra')
    return
  }
  purchaseForm.value.items.splice(index, 1)
}

const onArticleSelect = (index: number) => {
  const row = purchaseForm.value.items[index]
  if (!row || !row.item_id) return
  const art = articlesList.value.find((a) => Number(a.id) === Number(row.item_id))
  if (art) {
    row.code = art.code || ''
    row.description = art.name || ''
    row.unit = art.unit || 'UND'
    row.unit_cost = Number(art.costPrice || 0)
    row.tax_rate = Number(art.taxRate ?? defaultVatRate.value)
  }
}

const openCreatePurchase = () => {
  const defWh =
    warehousesList.value.find((w) => w.isDefault && w.status) || activeWarehouses.value[0] || null
  purchaseForm.value = {
    provider_id: null,
    provider_name: '',
    provider_id_type: '04',
    provider_id_number: '',
    provider_email: '',
    provider_phone: '',
    provider_address: '',
    establishment: '001',
    emission_point: '001',
    sequential: '',
    authorization_number: '',
    issue_date: todayLocalISO(),
    warehouse_id: defWh ? defWh.id : null,
    payment_method: 'contado',
    notes: '',
    items: [
      {
        item_type: 'PRODUCT',
        item_id: undefined,
        code: '',
        description: '',
        unit: 'UND',
        quantity: 1,
        unit_cost: 0,
        tax_rate: defaultVatRate.value,
      },
    ],
  }
  isViewMode.value = false
  isFormOpen.value = true
}

const openViewDetail = async (purchase: PurchaseItem) => {
  let detail: PurchaseItem = purchase
  try {
    detail = await getPurchaseById(purchase.id, getActiveCompanyId())
  } catch {
    detail = purchase
  }
  const [est = '001', pto = '001', seq = ''] = String(detail.invoice_number || '').split('-')
  const detailWithItems = detail as PurchaseItem & {
    details?: Array<Record<string, unknown>>
    items?: Array<Record<string, unknown>>
  }
  const rawDetails = detailWithItems.details || detailWithItems.items || []
  purchaseForm.value = {
    provider_id: detail.provider_id || null,
    provider_name: detail.provider_name || '',
    provider_id_type: detail.provider_id_type || '04',
    provider_id_number: detail.provider_id_number || '',
    provider_email: detail.provider_email || '',
    provider_phone: detail.provider_phone || '',
    provider_address: detail.provider_address || '',
    establishment: est,
    emission_point: pto,
    sequential: seq,
    authorization_number: detail.authorization_number || '',
    issue_date: detail.issue_date || '',
    payment_method: detail.payment_method || 'contado',
    warehouse_id: detail.warehouse_id || null,
    notes: detail.notes || '',
    items: rawDetails.map((it) => ({
      item_type: String(it.item_type || 'PRODUCT'),
      item_id: it.item_id ? Number(it.item_id) : undefined,
      code: String(it.code || ''),
      description: String(it.description || ''),
      unit: String(it.unit || 'UND'),
      quantity: Number(it.quantity || 0),
      unit_cost: Number(it.unit_cost || 0),
      tax_rate: Number(it.tax_rate ?? defaultVatRate.value),
    })),
  }
  isViewMode.value = true
  isFormOpen.value = true
}

const closeForm = () => {
  isFormOpen.value = false
  isViewMode.value = false
}

const savePurchase = async () => {
  if (!purchaseForm.value.provider_name.trim()) {
    toastService.error('Debe ingresar el nombre o razón social del proveedor', 'Error en Compra')
    return
  }
  if (!purchaseForm.value.provider_id_number.trim()) {
    toastService.error('Debe ingresar el RUC o Cédula del proveedor', 'Error en Compra')
    return
  }
  if (!purchaseForm.value.warehouse_id) {
    toastService.error(
      'Debe seleccionar obligatoriamente la bodega de destino de la mercadería',
      'Error en Compra',
    )
    return
  }
  if (!purchaseForm.value.sequential.trim()) {
    toastService.error(
      'Debe ingresar el secuencial del comprobante del proveedor',
      'Error en Compra',
    )
    return
  }
  if (purchaseForm.value.items.length === 0) {
    toastService.error('Debe agregar al menos un producto a la compra', 'Error en Compra')
    return
  }
  for (let i = 0; i < purchaseForm.value.items.length; i++) {
    const item = purchaseForm.value.items[i]
    if (!item) continue
    if (!item.description.trim()) {
      toastService.error(`La fila #${i + 1} no tiene descripción de producto`, 'Error en Compra')
      return
    }
    if (Number(item.quantity) <= 0) {
      toastService.error(`La fila #${i + 1} debe tener una cantidad mayor a 0`, 'Error en Compra')
      return
    }
    if (Number(item.unit_cost) < 0) {
      toastService.error(`La fila #${i + 1} tiene un costo negativo`, 'Error en Compra')
      return
    }
  }

  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      companyId,
      company_id: companyId,
      provider_id: purchaseForm.value.provider_id
        ? Number(purchaseForm.value.provider_id)
        : undefined,
      provider_name: purchaseForm.value.provider_name.trim(),
      provider_id_type: purchaseForm.value.provider_id_type,
      provider_id_number: purchaseForm.value.provider_id_number.trim(),
      provider_email: purchaseForm.value.provider_email.trim() || undefined,
      provider_phone: purchaseForm.value.provider_phone.trim() || undefined,
      provider_address: purchaseForm.value.provider_address.trim() || undefined,
      establishment: purchaseForm.value.establishment.trim(),
      emission_point: purchaseForm.value.emission_point.trim(),
      sequential: purchaseForm.value.sequential.trim(),
      authorization_number: purchaseForm.value.authorization_number.trim() || undefined,
      issue_date: purchaseForm.value.issue_date,
      warehouse_id: Number(purchaseForm.value.warehouse_id),
      payment_method: purchaseForm.value.payment_method,
      notes: purchaseForm.value.notes.trim() || undefined,
      items: purchaseForm.value.items.map((row) => ({
        item_type: row.item_type || 'PRODUCT',
        item_id: row.item_id ? Number(row.item_id) : undefined,
        code: row.code?.trim() || undefined,
        description: row.description.trim(),
        unit: row.unit?.trim() || 'UND',
        quantity: Number(row.quantity),
        unit_cost: Number(row.unit_cost),
        tax_rate: Number(row.tax_rate ?? defaultVatRate.value),
      })),
    }

    await createPurchase(payload, companyId)
    const totalRows = payload.items.length
    const stockRows = payload.items.filter(
      (row) => row.item_id && (row.item_type === 'PRODUCT' || row.item_type === 'ITEM'),
    ).length
    if (stockRows === totalRows) {
      toastService.success(
        '¡Compra e ingreso de inventario registrados con éxito en la bodega seleccionada!',
      )
    } else if (stockRows > 0) {
      toastService.warning(
        `Compra registrada. Ingresaron a inventario ${stockRows} de ${totalRows} filas; las demás no están vinculadas a un artículo del catálogo.`,
      )
    } else {
      toastService.warning(
        'Compra registrada. No se ingresó inventario: ninguna fila está vinculada a un artículo del catálogo.',
      )
    }
    isFormOpen.value = false
    await loadPurchasesData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
    const rawMsg = apiErr?.response?.data?.message
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || apiErr?.message || 'Error al registrar la compra'
    toastService.error(msg, 'Error en Compra')
  } finally {
    saving.value = false
  }
}

const askCancelPurchase = (purchase: PurchaseItem) => {
  if (purchase.status === 'CANCELED') return
  purchaseToCancel.value = purchase
  cancelDialogOpen.value = true
}

const confirmCancelPurchase = async () => {
  if (!purchaseToCancel.value) return
  canceling.value = true
  try {
    await cancelPurchase(purchaseToCancel.value.id, getActiveCompanyId())
    toastService.success(
      `Compra "${purchaseToCancel.value.invoice_number}" anulada y existencias revertidas en inventario.`,
    )
    cancelDialogOpen.value = false
    purchaseToCancel.value = null
    await loadPurchasesData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
    const rawMsg = apiErr?.response?.data?.message
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || apiErr?.message || 'Error al anular la compra'
    toastService.error(msg, 'Error en Compra')
  } finally {
    canceling.value = false
  }
}

const goToCreateRetention = (pur: PurchaseItem) => {
  void router.push({ path: '/compras/retenciones', query: { purchaseId: String(pur.id) } })
}

const getMenuItems = (pur: PurchaseItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => void openViewDetail(pur) },
  {
    label: 'Emitir Retención',
    icon: FileCheck,
    visible: pur.status !== 'CANCELED',
    onClick: () => goToCreateRetention(pur),
  },
  { divider: true, visible: pur.status !== 'CANCELED' },
  {
    label: 'Anular Compra',
    icon: XCircle,
    danger: true,
    visible: pur.status !== 'CANCELED',
    onClick: () => askCancelPurchase(pur),
  },
]

const loadPurchasesData = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const [purchases, providers, warehouses, articles, dtList, taxList] = await Promise.all([
      getPurchases(companyId),
      getProviders(companyId).catch(() => []),
      getInventoryWarehouses(companyId).catch(() => []),
      getInventoryItems(companyId).catch(() => []),
      getDocumentTypes({ active: true }).catch(() => []),
      getTaxes({ active: true }).catch(() => []),
    ])
    const defTax = resolveDefaultVatTax(Array.isArray(taxList) ? taxList : [])
    if (defTax) defaultVatRate.value = Number(defTax.percentage ?? 15)
    purchasesList.value = purchases || []
    providersList.value = providers || []
    warehousesList.value = warehouses || []
    articlesList.value = articles || []
    docTypes.value = Array.isArray(dtList) ? dtList : []
  } catch {
    toastService.error('Error al cargar la información del módulo de compras', 'Error en Compra')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadPurchasesData()
  window.addEventListener('deskounta:reset-view', closeForm)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeForm)
})
const purchaseColumns: DataTableColumn[] = [
  { key: 'invoice_number', label: 'No. Factura Proveedor' },
  { key: 'provider_name', label: 'Proveedor' },
  { key: 'issue_date', label: 'Fecha Emisión' },
  { key: 'warehouse_name', label: 'Bodega de Destino' },
  { key: 'payment_method', label: 'Forma Pago' },
  { key: 'subtotal', label: 'Subtotal', align: 'right' },
  { key: 'tax_value', label: 'IVA', align: 'right' },
  { key: 'total', label: 'Total ($)', align: 'right' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="!isFormOpen">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Facturas de Compra"
            subtitle="Registro de compras a proveedores e ingreso automático de inventario a bodega"
          >
            <template #actions>
              <Button type="button" variant="primary" @click="openCreatePurchase">
                <Plus class="h-4 w-4" />
                Nueva Compra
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
              v-model="searchTerm"
              placeholder="Buscar por factura, proveedor o RUC/CI..."
              class="pl-9"
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filterStatus"
              :options="purchaseStatusOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>

          <div class="w-full sm:w-48">
            <SearchableSelect
              v-model="filterWarehouseId"
              :options="warehouseFilterOptions"
              placeholder="Bodega..."
              search-placeholder="Buscar bodega..."
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="periodFilter"
              :options="purchasePeriodOptions"
              placeholder="Período..."
              search-placeholder="Buscar período..."
            />
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="purchaseColumns"
              :items="paginatedPurchases"
              :loading="loading"
              empty-title="No se encontraron compras"
              empty-description="Registra una nueva compra con el botón superior para ingresar inventario."
            >
          <template #mobile-card="{ item: pur }">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div class="min-w-0 flex-1">
                <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {{ pur.invoice_number }}
                </div>
                <div class="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {{ formatDateShort(pur.issue_date) }} • {{ pur.warehouse_name || 'Sin bodega' }}
                </div>
              </div>
              <ActionMenu :items="getMenuItems(pur)" />
            </div>

            <div class="mt-3 space-y-2 text-xs">
              <div>
                <div class="font-medium text-[var(--text-primary)]">{{ pur.provider_name }}</div>
                <div class="font-mono text-[var(--text-secondary)]">{{ pur.provider_id_number }}</div>
              </div>

              <div class="grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-app)] p-2.5 font-mono">
                <div>
                  <div class="text-[11px] text-[var(--text-secondary)]">Subtotal</div>
                  <div class="font-medium text-[var(--text-primary)]">
                    {{
                      formatMoney(
                        Number(pur.subtotal_zero_tax || 0) + Number(pur.subtotal_taxed || 0),
                      )
                    }}
                  </div>
                </div>
                <div>
                  <div class="text-[11px] text-[var(--text-secondary)]">IVA</div>
                  <div class="font-medium text-[var(--text-primary)]">
                    {{ formatMoney(Number(pur.tax_value || 0)) }}
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-[11px] text-[var(--text-secondary)]">Total</div>
                  <div class="font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(Number(pur.total || 0)) }}
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between pt-1">
                <span class="text-[var(--text-secondary)]">
                  Pago: {{ pur.payment_method || 'contado' }}
                </span>
                <Badge :variant="pur.status === 'CANCELED' ? 'danger' : 'success'">
                  {{ pur.status === 'CANCELED' ? 'Anulada' : 'Ingresada' }}
                </Badge>
              </div>
            </div>
          </template>

          <template #cell-invoice_number="{ item: pur }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ pur.invoice_number }}
            </span>
          </template>
          <template #cell-provider_name="{ item: pur }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">{{ pur.provider_name }}</div>
              <div class="font-mono text-xs text-[var(--text-secondary)]">
                {{ pur.provider_id_number }}
              </div>
            </div>
          </template>
          <template #cell-issue_date="{ item: pur }">
            <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
              {{ formatDateShort(pur.issue_date) }}
            </span>
          </template>
          <template #cell-warehouse_name="{ item: pur }">
            <span class="whitespace-nowrap text-xs text-[var(--text-secondary)]">
              {{ pur.warehouse_name || '—' }}
            </span>
          </template>
          <template #cell-payment_method="{ item: pur }">
            <span class="whitespace-nowrap text-xs text-[var(--text-secondary)]">
              {{ pur.payment_method || 'contado' }}
            </span>
          </template>
          <template #cell-subtotal="{ item: pur }">
            <span class="whitespace-nowrap font-mono text-xs">
              {{
                formatMoney(
                  Number(pur.subtotal_zero_tax || 0) + Number(pur.subtotal_taxed || 0),
                )
              }}
            </span>
          </template>
          <template #cell-tax_value="{ item: pur }">
            <span class="whitespace-nowrap font-mono text-xs">
              {{ formatMoney(Number(pur.tax_value || 0)) }}
            </span>
          </template>
          <template #cell-total="{ item: pur }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(pur.total || 0)) }}
            </span>
          </template>
          <template #cell-status="{ item: pur }">
            <Badge :variant="pur.status === 'CANCELED' ? 'danger' : 'success'">
              {{ pur.status === 'CANCELED' ? 'Anulada' : 'Ingresada' }}
            </Badge>
          </template>
          <template #cell-actions="{ item: pur }">
            <ActionMenu :items="getMenuItems(pur)" />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="filteredPurchases.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredPurchases.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <PurchaseForm
      v-else
      :form="purchaseForm"
      :is-read-only="isViewMode"
      :saving="saving"
      :providers="activeProviders"
      :warehouses="activeWarehouses"
      :articles="activeArticles"
      :doc-type-options="providerDocTypeOptions"
      @close="closeForm"
      @submit="savePurchase"
      @provider-change="onProviderSelect"
      @article-change="onArticleSelect"
      @add-row="addItemRow"
      @remove-row="removeItemRow"
    />

    <ConfirmDialog
      :open="cancelDialogOpen"
      title="Anular Compra"
      :message="`¿Está seguro de anular la compra '${purchaseToCancel?.invoice_number || ''}' de ${purchaseToCancel?.provider_name || ''}? Esta acción revertirá automáticamente las existencias ingresadas en la bodega.`"
      confirm-label="Anular Compra"
      variant="danger"
      :loading="canceling"
      @cancel="cancelDialogOpen = false"
      @confirm="confirmCancelPurchase"
    />
  </div>
</template>
