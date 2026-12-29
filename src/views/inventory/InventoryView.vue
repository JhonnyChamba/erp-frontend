<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftRight, Plus, Search, SlidersHorizontal, Upload } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Pagination from '@/components/ui/Pagination.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import InventoryTables from './components/InventoryTables.vue'
import InventoryCatalogForms from './components/InventoryCatalogForms.vue'
import InventoryMovementForms from './components/InventoryMovementForms.vue'
import CategoryBulkUploadModal from './components/CategoryBulkUploadModal.vue'
import WarehouseBulkUploadModal from './components/WarehouseBulkUploadModal.vue'
import ItemBulkUploadModal from './components/ItemBulkUploadModal.vue'
import ServiceBulkUploadModal from './components/ServiceBulkUploadModal.vue'
import SubcontractBulkUploadModal from './components/SubcontractBulkUploadModal.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import {
  createInventoryAdjustment,
  createInventoryCategory,
  createInventoryItem,
  createInventoryService,
  createInventorySubcontract,
  createInventoryTransfer,
  createInventoryWarehouse,
  deleteInventoryCategory,
  deleteInventoryItem,
  deleteInventoryService,
  deleteInventorySubcontract,
  deleteInventoryWarehouse,
  getInventoryCategories,
  getInventoryItems,
  getInventoryKardex,
  getInventoryServices,
  getInventorySubcontracts,
  getInventoryWarehouses,
  getWarehouseStock,
  updateInventoryCategory,
  updateInventoryItem,
  updateInventoryService,
  updateInventorySubcontract,
  updateInventoryWarehouse,
  type InventoryArticle,
  type InventoryCategory,
  type InventoryKardexMovement,
  type InventoryServiceItem,
  type InventorySubcontractItem,
  type InventoryWarehouse,
} from '@/services/inventory.service'
import { getTaxes, resolveDefaultVatTax, type TaxItem } from '@/services/taxes.service'
import type {
  InventoryAdjustmentForm,
  InventoryCategoryForm,
  InventoryItemForm,
  InventoryServiceForm,
  InventorySubcontractForm,
  InventoryTab,
  InventoryTransferForm,
  InventoryWarehouseForm,
} from './inventory.types'

const route = useRoute()
const router = useRouter()

const activeTab = ref<InventoryTab>('articulos')
const loading = ref(false)
const saving = ref(false)
const searchQuery = ref('')
const statusFilter = ref<'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOW_STOCK'>('ALL')

const itemsList = ref<InventoryArticle[]>([])
const servicesList = ref<InventoryServiceItem[]>([])
const subcontractsList = ref<InventorySubcontractItem[]>([])
const categoriesList = ref<InventoryCategory[]>([])
const warehousesList = ref<InventoryWarehouse[]>([])
const taxesList = ref<TaxItem[]>([])
const kardexMovements = ref<InventoryKardexMovement[]>([])
const kardexProductFilter = ref<number>(0)
const kardexWarehouseFilter = ref<number>(0)
const loadingKardex = ref(false)

const showItemModal = ref(false)
const showServiceModal = ref(false)
const showSubcontractModal = ref(false)
const showCategoryModal = ref(false)
const showWarehouseModal = ref(false)
const showTransferModal = ref(false)
const showAdjustmentModal = ref(false)
const isReadOnly = ref(false)

const deleteDialogOpen = ref(false)
const showCategoryBulkModal = ref(false)
const showWarehouseBulkModal = ref(false)
const showItemBulkModal = ref(false)
const showServiceBulkModal = ref(false)
const showSubcontractBulkModal = ref(false)

const openBulkUploadModal = () => {
  if (activeTab.value === 'categorias') showCategoryBulkModal.value = true
  else if (activeTab.value === 'bodegas') showWarehouseBulkModal.value = true
  else if (activeTab.value === 'articulos') showItemBulkModal.value = true
  else if (activeTab.value === 'servicios') showServiceBulkModal.value = true
  else if (activeTab.value === 'subcontratacion') showSubcontractBulkModal.value = true
}
const pendingDelete = ref<{ tab: InventoryTab; id: number; name: string; code: string } | null>(null)
const deleting = ref(false)

const showFeedback = (
  text: string,
  type: 'success' | 'error' | 'warning' | 'info' = 'success',
  title?: string,
) => {
  if (type === 'success') toastService.success(text, title || 'Inventario')
  else if (type === 'error') toastService.error(text, title || 'Error en Inventario')
  else if (type === 'warning') toastService.warning(text, title || 'Atención')
  else toastService.info(text, title || 'Información')
}

const getApiMessage = (err: unknown, fallback: string): string => {
  const apiErr = err as { response?: { data?: { message?: string | string[] } } }
  const msg = apiErr?.response?.data?.message
  if (Array.isArray(msg)) return msg.join(', ')
  return msg || fallback
}

const closeAllInventoryModals = () => {
  isReadOnly.value = false
  showItemModal.value = false
  showServiceModal.value = false
  showSubcontractModal.value = false
  showCategoryModal.value = false
  showWarehouseModal.value = false
  showTransferModal.value = false
  showAdjustmentModal.value = false
  showCategoryBulkModal.value = false
  showWarehouseBulkModal.value = false
  showItemBulkModal.value = false
  showServiceBulkModal.value = false
  showSubcontractBulkModal.value = false
}

const isFormOpen = computed(
  () =>
    showItemModal.value ||
    showServiceModal.value ||
    showSubcontractModal.value ||
    showCategoryModal.value ||
    showWarehouseModal.value ||
    showTransferModal.value ||
    showAdjustmentModal.value ||
    showCategoryBulkModal.value ||
    showWarehouseBulkModal.value ||
    showItemBulkModal.value ||
    showServiceBulkModal.value ||
    showSubcontractBulkModal.value,
)

watch(isFormOpen, async (open) => {
  if (open) {
    await nextTick()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
})

const loadKardex = async () => {
  loadingKardex.value = true
  try {
    const companyId = getActiveCompanyId()
    kardexMovements.value = await getInventoryKardex(
      kardexProductFilter.value || undefined,
      companyId,
      kardexWarehouseFilter.value || undefined,
    )
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al consultar movimientos del Kardex'), 'error')
  } finally {
    loadingKardex.value = false
  }
}

const syncTabFromRoute = () => {
  closeAllInventoryModals()
  const qTab = String(route.query.tab || route.params.sub || '').toLowerCase()
  if (qTab.includes('cat')) activeTab.value = 'categorias'
  else if (qTab.includes('bod') || qTab.includes('ware') || qTab.includes('almacen'))
    activeTab.value = 'bodegas'
  else if (qTab.includes('serv')) activeTab.value = 'servicios'
  else if (qTab.includes('sub') || qTab.includes('mano') || qTab.includes('obra'))
    activeTab.value = 'subcontratacion'
  else if (qTab.includes('kardex') || qTab.includes('mov')) {
    activeTab.value = 'kardex'
    void loadKardex()
  } else {
    activeTab.value = 'articulos'
  }
}

const switchTab = (tab: InventoryTab) => {
  activeTab.value = tab
  statusFilter.value = 'ALL'
  void router.replace({ path: '/inventario', query: { tab } })
  if (tab === 'kardex') void loadKardex()
}

watch(
  () => [route.query.tab, route.params.sub],
  () => syncTabFromRoute(),
)

const activeTabMeta = computed(() => {
  if (activeTab.value === 'categorias')
    return { badge: 'CONFIG • CATEGORÍAS', title: 'Categorías de Inventario' }
  if (activeTab.value === 'bodegas')
    return { badge: 'CONFIG • BODEGAS', title: 'Bodegas y Almacenes' }
  if (activeTab.value === 'servicios')
    return { badge: 'SUB-009 • SERVICIOS', title: 'Catálogo de Servicios' }
  if (activeTab.value === 'subcontratacion')
    return { badge: 'SUB-010 • MANO DE OBRA', title: 'Subcontratación y Mano de Obra' }
  if (activeTab.value === 'kardex')
    return { badge: 'SUB-022 • KARDEX', title: 'Kardex y Movimientos' }
  return { badge: 'SUB-008 • ARTÍCULOS', title: 'Artículos y Productos' }
})

const createButtonLabel = computed(() => {
  if (activeTab.value === 'servicios') return 'Nuevo Servicio'
  if (activeTab.value === 'subcontratacion') return 'Nueva Mano de Obra / Subcontrato'
  if (activeTab.value === 'categorias') return 'Nueva Categoría'
  if (activeTab.value === 'bodegas') return 'Nueva Bodega'
  if (activeTab.value === 'kardex') return 'Ajuste de Stock'
  return 'Nuevo Artículo'
})

const searchPlaceholder = computed(() => {
  if (activeTab.value === 'servicios') return 'Buscar por código SRV, nombre o categoría...'
  if (activeTab.value === 'subcontratacion') return 'Buscar por código MO, rubro o contratista...'
  if (activeTab.value === 'categorias') return 'Buscar categoría por código, nombre o descripción...'
  if (activeTab.value === 'bodegas') return 'Buscar bodega por código, nombre o responsable...'
  if (activeTab.value === 'kardex') return 'Buscar movimiento por código, producto o doc...'
  return 'Buscar por código ART, SKU, nombre o bodega...'
})

const taxSelectOptions = computed(() =>
  taxesList.value
    .filter((t) => String(t.sri_tax_code) === '2')
    .map((t) => ({
      value: t.id,
      label: t.verified === false ? `${t.description} (Sin verificar)` : t.description,
    })),
)

const extraTaxOptions = computed(() =>
  taxesList.value
    .filter((t) => String(t.sri_tax_code) !== '2')
    .map((t) => ({
      value: t.id,
      label: t.verified === false ? `${t.description} (Sin verificar)` : t.description,
      calculation_method: t.calculation_method,
      verified: t.verified,
    })),
)

const activeCategories = computed(() => categoriesList.value.filter((c) => c.status))
const productCategories = computed(() =>
  activeCategories.value.filter(
    (c) => c.category_type === 'PRODUCT' || c.category_type === 'ALL' || !c.category_type,
  ),
)
const serviceCategories = computed(() =>
  activeCategories.value.filter(
    (c) => c.category_type === 'SERVICE' || c.category_type === 'ALL' || !c.category_type,
  ),
)
const laborCategories = computed(() =>
  activeCategories.value.filter(
    (c) => c.category_type === 'LABOR' || c.category_type === 'ALL' || !c.category_type,
  ),
)
const activeWarehouses = computed(() => warehousesList.value.filter((w) => w.status))

const productCategoryOptions = computed(() =>
  productCategories.value.map((c) => ({
    value: c.id,
    label: `${c.code ? `[${c.code}] ` : ''}${c.name}`,
  })),
)
const serviceCategoryOptions = computed(() =>
  serviceCategories.value.map((c) => ({
    value: c.id,
    label: `${c.code ? `[${c.code}] ` : ''}${c.name}`,
  })),
)
const laborCategoryOptions = computed(() =>
  laborCategories.value.map((c) => ({
    value: c.id,
    label: `${c.code ? `[${c.code}] ` : ''}${c.name}`,
  })),
)
const warehouseSelectOptions = computed(() =>
  activeWarehouses.value.map((w) => ({
    value: w.id,
    label: `${w.name}${w.isDefault ? ' (Predeterminada)' : ''}`,
  })),
)
const itemSelectOptions = computed(() =>
  itemsList.value.map((item) => ({
    value: item.id,
    label: `${item.code ? `[${item.code}] ` : ''}${item.name}`,
    sublabel: `Stock: ${item.stockCurrent ?? 0} ${item.unit || 'UND'} | PVP: ${formatMoney(Number(item.salePrice || 0))}`,
  })),
)

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return itemsList.value.filter((item) => {
    if (statusFilter.value === 'ACTIVE' && !item.status) return false
    if (statusFilter.value === 'INACTIVE' && item.status) return false
    if (statusFilter.value === 'LOW_STOCK' && Number(item.stockCurrent) > Number(item.stockMin))
      return false
    if (!q) return true
    return (
      item.code?.toLowerCase().includes(q) ||
      item.sku?.toLowerCase().includes(q) ||
      item.name?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q) ||
      item.location?.toLowerCase().includes(q)
    )
  })
})

const filteredServices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return servicesList.value.filter((srv) => {
    if (statusFilter.value === 'ACTIVE' && !srv.status) return false
    if (statusFilter.value === 'INACTIVE' && srv.status) return false
    if (!q) return true
    return (
      srv.code?.toLowerCase().includes(q) ||
      srv.name?.toLowerCase().includes(q) ||
      srv.category?.toLowerCase().includes(q) ||
      srv.description?.toLowerCase().includes(q)
    )
  })
})

const filteredSubcontracts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return subcontractsList.value.filter((sub) => {
    if (statusFilter.value === 'ACTIVE' && !sub.status) return false
    if (statusFilter.value === 'INACTIVE' && sub.status) return false
    if (!q) return true
    return (
      sub.code?.toLowerCase().includes(q) ||
      sub.name?.toLowerCase().includes(q) ||
      sub.specialty?.toLowerCase().includes(q) ||
      sub.contractorName?.toLowerCase().includes(q) ||
      sub.contractorTaxId?.toLowerCase().includes(q)
    )
  })
})

const filteredCategories = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return categoriesList.value.filter((cat) => {
    if (statusFilter.value === 'ACTIVE' && !cat.status) return false
    if (statusFilter.value === 'INACTIVE' && cat.status) return false
    if (!q) return true
    return (
      cat.code?.toLowerCase().includes(q) ||
      cat.name?.toLowerCase().includes(q) ||
      cat.description?.toLowerCase().includes(q)
    )
  })
})

const filteredWarehouses = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return warehousesList.value.filter((wh) => {
    if (statusFilter.value === 'ACTIVE' && !wh.status) return false
    if (statusFilter.value === 'INACTIVE' && wh.status) return false
    if (!q) return true
    return (
      wh.code?.toLowerCase().includes(q) ||
      wh.name?.toLowerCase().includes(q) ||
      wh.address?.toLowerCase().includes(q) ||
      wh.responsible?.toLowerCase().includes(q) ||
      wh.phone?.toLowerCase().includes(q)
    )
  })
})

const filteredKardexMovements = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return kardexMovements.value.filter((m) => {
    if (kardexProductFilter.value && m.productId !== kardexProductFilter.value) return false
    if (kardexWarehouseFilter.value && m.warehouseId !== kardexWarehouseFilter.value) return false
    if (!q) return true
    return (
      m.productCode?.toLowerCase().includes(q) ||
      m.productName?.toLowerCase().includes(q) ||
      m.warehouseName?.toLowerCase().includes(q) ||
      m.originDocument?.toLowerCase().includes(q) ||
      m.originName?.toLowerCase().includes(q) ||
      m.reason?.toLowerCase().includes(q)
    )
  })
})

const countItemsByCategory = (cat: InventoryCategory) =>
  itemsList.value.filter(
    (item) =>
      (item.categoryId && item.categoryId === cat.id) ||
      (item.category && cat.name && item.category.trim().toLowerCase() === cat.name.trim().toLowerCase()),
  ).length

const countItemsByWarehouse = (wh: InventoryWarehouse) =>
  itemsList.value.filter(
    (item) =>
      (item.warehouseId && item.warehouseId === wh.id) ||
      (item.location && wh.name && item.location.toLowerCase().includes(wh.name.toLowerCase())),
  ).length

const loadAllInventory = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const [items, services, subcontracts, categories, warehouses, taxes] = await Promise.all([
      getInventoryItems(companyId),
      getInventoryServices(companyId),
      getInventorySubcontracts(companyId),
      getInventoryCategories(companyId),
      getInventoryWarehouses(companyId),
      getTaxes({ active: true }).catch(() => []),
    ])
    itemsList.value = Array.isArray(items) ? items : []
    servicesList.value = Array.isArray(services) ? services : []
    subcontractsList.value = Array.isArray(subcontracts) ? subcontracts : []
    categoriesList.value = Array.isArray(categories) ? categories : []
    warehousesList.value = Array.isArray(warehouses) ? warehouses : []
    taxesList.value = Array.isArray(taxes) ? taxes : []
    void loadKardex()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al cargar los catálogos de inventario'), 'error')
  } finally {
    loading.value = false
  }
}

// 1. Items
const editingItemId = ref<number | null>(null)
const itemForm = ref<InventoryItemForm>({
  code: '',
  sku: '',
  name: '',
  categoryId: null,
  category: '',
  warehouseId: null,
  unit: 'UND',
  costPrice: 0,
  salePrice: 0,
  vat_tax_id: null,
  extra_tax_ids: [],
  tax_units_per_unit: 1,
  stockCurrent: 0,
  stockMin: 5,
  location: '',
  description: '',
  status: true,
})

const onCategorySelect = () => {
  const found = categoriesList.value.find((c) => c.id === itemForm.value.categoryId)
  if (found) itemForm.value.category = found.name
}

const openCreateItem = () => {
  isReadOnly.value = false
  editingItemId.value = null
  const firstCat = productCategories.value[0] || null
  itemForm.value = {
    code: '',
    sku: '',
    name: '',
    categoryId: firstCat ? firstCat.id : null,
    category: firstCat ? firstCat.name : '',
    warehouseId: null,
    unit: 'UND',
    costPrice: 0,
    salePrice: 0,
    vat_tax_id: resolveDefaultVatTax(taxesList.value)?.id ?? null,
    extra_tax_ids: [],
    tax_units_per_unit: 1,
    stockCurrent: 0,
    stockMin: 0,
    location: '',
    description: '',
    status: true,
  }
  showItemModal.value = true
}

const openEditItem = (item: InventoryArticle) => {
  isReadOnly.value = false
  editingItemId.value = item.id
  const catMatch = categoriesList.value.find(
    (c) =>
      (item.categoryId && c.id === item.categoryId) ||
      (item.category && c.name.toLowerCase() === item.category.toLowerCase()),
  )
  itemForm.value = {
    code: item.code || '',
    sku: item.sku || '',
    name: item.name || '',
    categoryId: catMatch ? catMatch.id : item.categoryId || null,
    category: item.category || catMatch?.name || '',
    warehouseId: null,
    unit: item.unit || 'UND',
    costPrice: Number(item.costPrice || 0),
    salePrice: Number(item.salePrice || 0),
    vat_tax_id: item.vat_tax_id ?? item.vatTaxId ?? null,
    extra_tax_ids: Array.isArray(item.extra_tax_ids ?? item.extraTaxIds)
      ? [...(item.extra_tax_ids ?? item.extraTaxIds ?? [])]
      : [],
    tax_units_per_unit: Number(item.tax_units_per_unit ?? item.taxUnitsPerUnit ?? 1),
    stockCurrent: Number(item.stockCurrent || 0),
    stockMin: Number(item.stockMin || 0),
    location: '',
    description: item.description || '',
    status: Boolean(item.status),
  }
  showItemModal.value = true
}

const openViewItem = (item: InventoryArticle) => {
  openEditItem(item)
  isReadOnly.value = true
}

const saveItemForm = async () => {
  if (isReadOnly.value) return
  if (!itemForm.value.categoryId) {
    showFeedback('Debe seleccionar obligatoriamente una categoría para el producto', 'error')
    return
  }
  if (!itemForm.value.vat_tax_id) {
    showFeedback('Debe seleccionar un impuesto IVA para el producto', 'error')
    return
  }
  const matchedCat = categoriesList.value.find((c) => c.id === itemForm.value.categoryId)
  if (matchedCat) itemForm.value.category = matchedCat.name

  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      name: itemForm.value.name.trim(),
      code: itemForm.value.code?.trim() || undefined,
      sku: itemForm.value.sku?.trim() || '',
      companyId,
      categoryId: itemForm.value.categoryId,
      category_id: itemForm.value.categoryId,
      category: itemForm.value.category,
      unit: itemForm.value.unit || 'UND',
      unit_measure: itemForm.value.unit || 'UND',
      costPrice: Number(itemForm.value.costPrice || 0),
      cost_price: Number(itemForm.value.costPrice || 0),
      salePrice: Number(itemForm.value.salePrice || 0),
      sale_price: Number(itemForm.value.salePrice || 0),
      vat_tax_id: itemForm.value.vat_tax_id,
      extra_tax_ids: itemForm.value.extra_tax_ids,
      tax_units_per_unit: Number(itemForm.value.tax_units_per_unit || 1),
      stockMin: Number(itemForm.value.stockMin || 0),
      stock_min: Number(itemForm.value.stockMin || 0),
      description: itemForm.value.description?.trim() || '',
      status: Boolean(itemForm.value.status),
      enabled: Boolean(itemForm.value.status),
    }
    if (editingItemId.value) {
      await updateInventoryItem(editingItemId.value, payload)
      showFeedback('Artículo actualizado correctamente')
    } else {
      await createInventoryItem(payload)
      showFeedback(
        'Artículo registrado con éxito. Recuerde ingresar existencias mediante Compra, Transferencia o Ajuste',
      )
    }
    showItemModal.value = false
    await loadAllInventory()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al guardar el artículo'), 'error')
  } finally {
    saving.value = false
  }
}

const toggleItemStatus = async (item: InventoryArticle) => {
  try {
    await updateInventoryItem(item.id, { companyId: getActiveCompanyId(), status: !item.status })
    item.status = !item.status
  } catch {
    showFeedback('No se pudo cambiar el estado del artículo', 'error')
  }
}

// 2. Services
const editingServiceId = ref<number | null>(null)
const serviceForm = ref<InventoryServiceForm>({
  code: '',
  name: '',
  categoryId: null,
  category: '',
  unit: 'SERV',
  costPrice: 0,
  salePrice: 0,
  vat_tax_id: null,
  extra_tax_ids: [],
  tax_units_per_unit: 1,
  estimatedDuration: 'Según alcance',
  description: '',
  status: true,
})

const onServiceCategorySelect = () => {
  const found = categoriesList.value.find((c) => c.id === serviceForm.value.categoryId)
  if (found) serviceForm.value.category = found.name
}

const openCreateService = () => {
  isReadOnly.value = false
  editingServiceId.value = null
  const firstCat = serviceCategories.value[0] || null
  serviceForm.value = {
    code: '',
    name: '',
    categoryId: firstCat ? firstCat.id : null,
    category: firstCat ? firstCat.name : '',
    unit: 'SERV',
    costPrice: 0,
    salePrice: 0,
    vat_tax_id: resolveDefaultVatTax(taxesList.value)?.id ?? null,
    extra_tax_ids: [],
    tax_units_per_unit: 1,
    estimatedDuration: 'Según alcance',
    description: '',
    status: true,
  }
  showServiceModal.value = true
}

const openEditService = (srv: InventoryServiceItem) => {
  isReadOnly.value = false
  editingServiceId.value = srv.id
  const srvWithCat = srv as InventoryServiceItem & { categoryId?: number }
  const catMatch = categoriesList.value.find(
    (c) =>
      c.id === srvWithCat.categoryId ||
      (srv.category && c.name.toLowerCase() === srv.category.toLowerCase()),
  )
  serviceForm.value = {
    code: srv.code || '',
    name: srv.name || '',
    categoryId: catMatch ? catMatch.id : srvWithCat.categoryId || null,
    category: srv.category || catMatch?.name || '',
    unit: srv.unit || 'SERV',
    costPrice: Number(srv.costPrice || 0),
    salePrice: Number(srv.salePrice || 0),
    vat_tax_id: srv.vat_tax_id ?? srv.vatTaxId ?? null,
    extra_tax_ids: Array.isArray(srv.extra_tax_ids ?? srv.extraTaxIds)
      ? [...(srv.extra_tax_ids ?? srv.extraTaxIds ?? [])]
      : [],
    tax_units_per_unit: Number(srv.tax_units_per_unit ?? srv.taxUnitsPerUnit ?? 1),
    estimatedDuration: srv.estimatedDuration || '',
    description: srv.description || '',
    status: Boolean(srv.status),
  }
  showServiceModal.value = true
}

const openViewService = (srv: InventoryServiceItem) => {
  openEditService(srv)
  isReadOnly.value = true
}

const saveServiceForm = async () => {
  if (isReadOnly.value) return
  if (!serviceForm.value.categoryId) {
    showFeedback('Debe seleccionar obligatoriamente una categoría para el servicio', 'error')
    return
  }
  if (!serviceForm.value.vat_tax_id) {
    showFeedback('Debe seleccionar un impuesto IVA para el servicio', 'error')
    return
  }
  const matched = categoriesList.value.find((c) => c.id === serviceForm.value.categoryId)
  if (matched) serviceForm.value.category = matched.name

  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const { categoryId: _categoryId, ...serviceFields } = serviceForm.value
    const payload = {
      ...serviceFields,
      companyId,
      category: serviceForm.value.category,
    }
    if (editingServiceId.value) {
      await updateInventoryService(editingServiceId.value, payload)
      showFeedback('Servicio actualizado correctamente')
    } else {
      await createInventoryService(payload)
      showFeedback('Servicio registrado con éxito')
    }
    showServiceModal.value = false
    await loadAllInventory()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al guardar el servicio'), 'error')
  } finally {
    saving.value = false
  }
}

const toggleServiceStatus = async (srv: InventoryServiceItem) => {
  try {
    await updateInventoryService(srv.id, { companyId: getActiveCompanyId(), status: !srv.status })
    srv.status = !srv.status
  } catch {
    showFeedback('No se pudo cambiar el estado del servicio', 'error')
  }
}

// 3. Subcontracts
const editingSubcontractId = ref<number | null>(null)
const subcontractForm = ref<InventorySubcontractForm>({
  code: '',
  name: '',
  categoryId: null,
  specialty: 'Ingeniería / Técnico',
  contractorName: '',
  contractorTaxId: '',
  unit: 'HORA_HOMBRE',
  unitCost: 0,
  suggestedPrice: 0,
  includesMaterials: false,
  vat_tax_id: null,
  extra_tax_ids: [],
  tax_units_per_unit: 1,
  description: '',
  status: true,
})

const onSubcontractCategorySelect = () => {
  const found = categoriesList.value.find((c) => c.id === subcontractForm.value.categoryId)
  if (found) subcontractForm.value.specialty = found.name
}

const openCreateSubcontract = () => {
  isReadOnly.value = false
  editingSubcontractId.value = null
  const firstCat = laborCategories.value[0] || null
  subcontractForm.value = {
    code: '',
    name: '',
    categoryId: firstCat ? firstCat.id : null,
    specialty: firstCat ? firstCat.name : 'Ingeniería / Técnico',
    contractorName: '',
    contractorTaxId: '',
    unit: 'HORA_HOMBRE',
    unitCost: 0,
    suggestedPrice: 0,
    includesMaterials: false,
    vat_tax_id: resolveDefaultVatTax(taxesList.value)?.id ?? null,
    extra_tax_ids: [],
    tax_units_per_unit: 1,
    description: '',
    status: true,
  }
  showSubcontractModal.value = true
}

const openEditSubcontract = (sub: InventorySubcontractItem) => {
  isReadOnly.value = false
  editingSubcontractId.value = sub.id
  subcontractForm.value = {
    code: sub.code || '',
    name: sub.name || '',
    categoryId:
      laborCategories.value.find(
        (c) => sub.specialty && c.name.toLowerCase() === sub.specialty.toLowerCase(),
      )?.id ?? null,
    specialty: sub.specialty || 'General',
    contractorName: sub.contractorName || '',
    contractorTaxId: sub.contractorTaxId || '',
    unit: sub.unit || 'HORA_HOMBRE',
    unitCost: Number(sub.unitCost || 0),
    suggestedPrice: Number(sub.suggestedPrice || 0),
    includesMaterials: Boolean(sub.includesMaterials),
    vat_tax_id: sub.vat_tax_id ?? sub.vatTaxId ?? null,
    extra_tax_ids: Array.isArray(sub.extra_tax_ids ?? sub.extraTaxIds)
      ? [...(sub.extra_tax_ids ?? sub.extraTaxIds ?? [])]
      : [],
    tax_units_per_unit: Number(sub.tax_units_per_unit ?? sub.taxUnitsPerUnit ?? 1),
    description: sub.description || '',
    status: Boolean(sub.status),
  }
  showSubcontractModal.value = true
}

const openViewSubcontract = (sub: InventorySubcontractItem) => {
  openEditSubcontract(sub)
  isReadOnly.value = true
}

const saveSubcontractForm = async () => {
  if (isReadOnly.value) return
  if (!subcontractForm.value.vat_tax_id) {
    showFeedback('Debe seleccionar un impuesto IVA para el rubro', 'error')
    return
  }
  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const { categoryId: _categoryId, ...subcontractFields } = subcontractForm.value
    if (editingSubcontractId.value) {
      await updateInventorySubcontract(editingSubcontractId.value, {
        ...subcontractFields,
        companyId,
      })
      showFeedback('Rubro de subcontratación / mano de obra actualizado')
    } else {
      await createInventorySubcontract({ ...subcontractFields, companyId })
      showFeedback('Rubro de subcontratación / mano de obra registrado con éxito')
    }
    showSubcontractModal.value = false
    await loadAllInventory()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al guardar el rubro de mano de obra'), 'error')
  } finally {
    saving.value = false
  }
}

const toggleSubcontractStatus = async (sub: InventorySubcontractItem) => {
  try {
    await updateInventorySubcontract(sub.id, {
      companyId: getActiveCompanyId(),
      status: !sub.status,
    })
    sub.status = !sub.status
  } catch {
    showFeedback('No se pudo cambiar el estado del rubro', 'error')
  }
}

// 4. Categories
const editingCategoryId = ref<number | null>(null)
const categoryForm = ref<InventoryCategoryForm>({
  code: '',
  name: '',
  description: '',
  category_type: 'PRODUCT',
  status: true,
})

const openCreateCategory = () => {
  isReadOnly.value = false
  editingCategoryId.value = null
  let defaultType: 'PRODUCT' | 'SERVICE' | 'LABOR' | 'ALL' = 'PRODUCT'
  if (activeTab.value === 'servicios') defaultType = 'SERVICE'
  else if (activeTab.value === 'subcontratacion') defaultType = 'LABOR'
  categoryForm.value = {
    code: '',
    name: '',
    description: '',
    category_type: defaultType,
    status: true,
  }
  showCategoryModal.value = true
}

const openEditCategory = (cat: InventoryCategory) => {
  isReadOnly.value = false
  editingCategoryId.value = cat.id
  categoryForm.value = {
    code: cat.code || '',
    name: cat.name || '',
    description: cat.description || '',
    category_type: (cat.category_type as InventoryCategoryForm['category_type']) || 'PRODUCT',
    status: Boolean(cat.status),
  }
  showCategoryModal.value = true
}

const openViewCategory = (cat: InventoryCategory) => {
  openEditCategory(cat)
  isReadOnly.value = true
}

const saveCategoryForm = async () => {
  if (isReadOnly.value) return
  if (!categoryForm.value.name.trim()) {
    showFeedback('El nombre de la categoría es obligatorio', 'error')
    return
  }
  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const isActive = editingCategoryId.value ? Boolean(categoryForm.value.status) : true
    const payload = {
      name: categoryForm.value.name.trim(),
      description: categoryForm.value.description?.trim() || '',
      category_type: categoryForm.value.category_type || 'PRODUCT',
      enabled: isActive,
      status: isActive,
      ind_active: isActive,
      companyId,
    }
    if (editingCategoryId.value) {
      await updateInventoryCategory(editingCategoryId.value, payload)
      showFeedback('Categoría actualizada con éxito')
    } else {
      await createInventoryCategory(payload)
      showFeedback('Categoría registrada con éxito')
    }
    showCategoryModal.value = false
    await loadAllInventory()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al guardar la categoría'), 'error')
  } finally {
    saving.value = false
  }
}

const toggleCategoryStatus = async (cat: InventoryCategory) => {
  try {
    const newStatus = !cat.status
    await updateInventoryCategory(cat.id, {
      companyId: getActiveCompanyId(),
      enabled: newStatus,
      status: newStatus,
      ind_active: newStatus,
    })
    cat.status = newStatus
    showFeedback(`Categoría "${cat.name}" ahora está ${cat.status ? 'activa' : 'inactiva'}`)
  } catch {
    showFeedback('No se pudo cambiar el estado de la categoría', 'error')
  }
}

// 5. Warehouses
const editingWarehouseId = ref<number | null>(null)
const warehouseForm = ref<InventoryWarehouseForm>({
  code: '',
  name: '',
  address: '',
  responsible: '',
  phone: '',
  isDefault: false,
  status: true,
})

const openCreateWarehouse = () => {
  isReadOnly.value = false
  editingWarehouseId.value = null
  warehouseForm.value = {
    code: '',
    name: '',
    address: '',
    responsible: '',
    phone: '',
    isDefault: warehousesList.value.length === 0,
    status: true,
  }
  showWarehouseModal.value = true
}

const openEditWarehouse = (wh: InventoryWarehouse) => {
  isReadOnly.value = false
  editingWarehouseId.value = wh.id
  warehouseForm.value = {
    code: wh.code || '',
    name: wh.name || '',
    address: wh.address || '',
    responsible: wh.responsible || '',
    phone: wh.phone || '',
    isDefault: Boolean(wh.isDefault),
    status: Boolean(wh.status),
  }
  showWarehouseModal.value = true
}

const openViewWarehouse = (wh: InventoryWarehouse) => {
  openEditWarehouse(wh)
  isReadOnly.value = true
}

const saveWarehouseForm = async () => {
  if (isReadOnly.value) return
  if (!warehouseForm.value.name.trim()) {
    showFeedback('El nombre de la bodega es obligatorio', 'error')
    return
  }
  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      code: warehouseForm.value.code?.trim() || undefined,
      name: warehouseForm.value.name.trim(),
      address: warehouseForm.value.address?.trim() || '',
      responsible: warehouseForm.value.responsible?.trim() || '',
      phone: warehouseForm.value.phone?.trim() || '',
      isDefault: Boolean(warehouseForm.value.isDefault),
      is_default: Boolean(warehouseForm.value.isDefault),
      enabled: Boolean(warehouseForm.value.status),
      status: Boolean(warehouseForm.value.status),
      ind_active: Boolean(warehouseForm.value.status),
      companyId,
    }
    if (editingWarehouseId.value) {
      await updateInventoryWarehouse(editingWarehouseId.value, payload)
      showFeedback('Bodega actualizada con éxito')
    } else {
      await createInventoryWarehouse(payload)
      showFeedback('Bodega registrada con éxito')
    }
    showWarehouseModal.value = false
    await loadAllInventory()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al guardar la bodega'), 'error')
  } finally {
    saving.value = false
  }
}

const toggleWarehouseStatus = async (wh: InventoryWarehouse) => {
  try {
    const newStatus = !wh.status
    await updateInventoryWarehouse(wh.id, {
      companyId: getActiveCompanyId(),
      enabled: newStatus,
      status: newStatus,
      ind_active: newStatus,
    })
    wh.status = newStatus
    showFeedback(`Bodega "${wh.name}" ahora está ${wh.status ? 'habilitada' : 'inactiva'}`)
  } catch {
    showFeedback('No se pudo cambiar el estado de la bodega', 'error')
  }
}

// 6. Kardex, Transfers & Adjustments
const viewItemKardex = (item: InventoryArticle) => {
  kardexProductFilter.value = item.id
  kardexWarehouseFilter.value = 0
  switchTab('kardex')
  void loadKardex()
}

const transferForm = ref<InventoryTransferForm>({
  product_id: null,
  from_warehouse_id: null,
  to_warehouse_id: null,
  quantity: 1,
  notes: '',
})

const openCreateTransfer = () => {
  const p = itemsList.value[0] || null
  const wh1 = activeWarehouses.value[0] || null
  const wh2 = activeWarehouses.value[1] || activeWarehouses.value[0] || null
  transferForm.value = {
    product_id: p ? p.id : null,
    from_warehouse_id: wh1 ? wh1.id : null,
    to_warehouse_id: wh2 ? wh2.id : null,
    quantity: 1,
    notes: '',
  }
  showTransferModal.value = true
}

const saveTransferForm = async () => {
  if (!transferForm.value.product_id) {
    showFeedback('Debe seleccionar un producto para transferir', 'error')
    return
  }
  if (!transferForm.value.from_warehouse_id || !transferForm.value.to_warehouse_id) {
    showFeedback('Debe seleccionar bodega de origen y de destino', 'error')
    return
  }
  if (transferForm.value.from_warehouse_id === transferForm.value.to_warehouse_id) {
    showFeedback('La bodega de origen y destino no pueden ser la misma', 'error')
    return
  }
  if (Number(transferForm.value.quantity) <= 0) {
    showFeedback('La cantidad a transferir debe ser mayor a cero', 'error')
    return
  }

  saving.value = true
  try {
    await createInventoryTransfer({
      companyId: getActiveCompanyId(),
      product_id: transferForm.value.product_id,
      from_warehouse_id: transferForm.value.from_warehouse_id,
      to_warehouse_id: transferForm.value.to_warehouse_id,
      quantity: Number(transferForm.value.quantity),
      notes: transferForm.value.notes,
    })
    showFeedback('Transferencia registrada exitosamente')
    showTransferModal.value = false
    await loadAllInventory()
    await loadKardex()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al procesar la transferencia'), 'error')
  } finally {
    saving.value = false
  }
}

const adjustmentForm = ref<InventoryAdjustmentForm>({
  product_id: null,
  warehouse_id: null,
  new_stock: 0,
  unit_cost: null,
  reason: 'COUNT_CORRECTION',
})

const adjustmentStockKey = ref('')
const currentAdjustmentKey = () =>
  `${adjustmentForm.value.product_id ?? ''}:${adjustmentForm.value.warehouse_id ?? ''}`

const loadAdjustmentWarehouseStock = async () => {
  const { product_id, warehouse_id } = adjustmentForm.value
  const key = currentAdjustmentKey()
  adjustmentStockKey.value = ''
  if (!product_id || !warehouse_id) return
  try {
    const rows = await getWarehouseStock(warehouse_id, getActiveCompanyId(), product_id)
    if (key !== currentAdjustmentKey()) return
    const row = Array.isArray(rows)
      ? rows.find((r: { productId?: number; stock?: number }) => Number(r.productId) === Number(product_id))
      : null
    adjustmentForm.value.new_stock = Number(row?.stock || 0)
    adjustmentStockKey.value = key
  } catch {
    if (key !== currentAdjustmentKey()) return
    showFeedback('No se pudo consultar el stock de la bodega seleccionada', 'error')
  }
}

watch(
  () => [adjustmentForm.value.product_id, adjustmentForm.value.warehouse_id],
  () => {
    if (showAdjustmentModal.value) void loadAdjustmentWarehouseStock()
  },
)

const openCreateAdjustment = () => {
  const p = itemsList.value[0] || null
  const wh = activeWarehouses.value.find((w) => w.isDefault) || activeWarehouses.value[0] || null
  adjustmentForm.value = {
    product_id: p ? p.id : null,
    warehouse_id: wh ? wh.id : null,
    new_stock: 0,
    unit_cost: p && Number(p.costPrice) > 0 ? Number(p.costPrice) : null,
    reason: 'COUNT_CORRECTION',
  }
  showAdjustmentModal.value = true
  void loadAdjustmentWarehouseStock()
}

const onAdjustmentProductChange = () => {
  const p = itemsList.value.find((i) => i.id === adjustmentForm.value.product_id)
  if (p) {
    adjustmentForm.value.unit_cost = Number(p.costPrice) > 0 ? Number(p.costPrice) : null
  }
}

const saveAdjustmentForm = async () => {
  if (!adjustmentForm.value.product_id) {
    showFeedback('Debe seleccionar un producto para el ajuste', 'error')
    return
  }
  if (!adjustmentForm.value.warehouse_id) {
    showFeedback('Debe seleccionar una bodega para el ajuste', 'error')
    return
  }
  if (Number(adjustmentForm.value.new_stock) < 0) {
    showFeedback('El nuevo stock físico no puede ser negativo', 'error')
    return
  }
  if (adjustmentStockKey.value !== currentAdjustmentKey()) {
    showFeedback(
      'Aún no se cargó el stock de la bodega seleccionada. Vuelva a elegir la bodega e intente de nuevo.',
      'error',
    )
    return
  }

  saving.value = true
  try {
    await createInventoryAdjustment({
      companyId: getActiveCompanyId(),
      product_id: adjustmentForm.value.product_id,
      warehouse_id: adjustmentForm.value.warehouse_id,
      new_stock: Number(adjustmentForm.value.new_stock),
      ...(adjustmentForm.value.unit_cost === '' || adjustmentForm.value.unit_cost === null
        ? {}
        : { unit_cost: Number(adjustmentForm.value.unit_cost) }),
      reason: adjustmentForm.value.reason,
    })
    showFeedback('Ajuste de inventario registrado con éxito')
    showAdjustmentModal.value = false
    await loadAllInventory()
    await loadKardex()
  } catch (err) {
    showFeedback(getApiMessage(err, 'Error al registrar el ajuste de stock'), 'error')
  } finally {
    saving.value = false
  }
}

const openCreateModal = () => {
  if (activeTab.value === 'servicios') openCreateService()
  else if (activeTab.value === 'subcontratacion') openCreateSubcontract()
  else if (activeTab.value === 'categorias') openCreateCategory()
  else if (activeTab.value === 'bodegas') openCreateWarehouse()
  else if (activeTab.value === 'kardex') openCreateAdjustment()
  else openCreateItem()
}

const askDelete = (tab: InventoryTab, record: { id: number; name: string; code: string }) => {
  pendingDelete.value = { tab, id: record.id, name: record.name, code: record.code }
  deleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!pendingDelete.value) return
  deleting.value = true
  const companyId = getActiveCompanyId()
  const { tab, id, code } = pendingDelete.value
  try {
    if (tab === 'articulos') await deleteInventoryItem(id, companyId)
    else if (tab === 'servicios') await deleteInventoryService(id, companyId)
    else if (tab === 'subcontratacion') await deleteInventorySubcontract(id, companyId)
    else if (tab === 'categorias') await deleteInventoryCategory(id, companyId)
    else if (tab === 'bodegas') await deleteInventoryWarehouse(id, companyId)
    showFeedback(`Registro ${code} eliminado correctamente`)
    deleteDialogOpen.value = false
    pendingDelete.value = null
    await loadAllInventory()
    if (activeTab.value === 'kardex') await loadKardex()
  } catch (err) {
    showFeedback(getApiMessage(err, 'No se pudo eliminar el registro'), 'error')
  } finally {
    deleting.value = false
  }
}

const hasActiveFilters = computed(
  () =>
    Boolean(searchQuery.value) ||
    (activeTab.value !== 'kardex' && statusFilter.value !== 'ALL') ||
    (activeTab.value === 'kardex' && (kardexProductFilter.value > 0 || kardexWarehouseFilter.value > 0)),
)

const clearFilters = () => {
  searchQuery.value = ''
  statusFilter.value = 'ALL'
  kardexProductFilter.value = 0
  kardexWarehouseFilter.value = 0
  void loadAllInventory()
}

const currentPage = ref(1)
const pageSize = 10

const statusFilterOptions = computed(() => {
  const opts = [
    { value: 'ALL', label: 'Estado: Todos' },
    { value: 'ACTIVE', label: 'Activo' },
    { value: 'INACTIVE', label: 'Inactivo' },
  ]
  if (activeTab.value === 'articulos') {
    opts.push({ value: 'LOW_STOCK', label: 'Stock Bajo' })
  }
  return opts
})

const kardexProductOptions = computed(() => [
  { value: 0, label: 'Producto: Todos' },
  ...itemsList.value.map((it) => ({
    value: it.id,
    label: `${it.code ? `[${it.code}] ` : ''}${it.name}`,
  })),
])

const kardexWarehouseOptions = computed(() => [
  { value: 0, label: 'Bodega: Todas' },
  ...activeWarehouses.value.map((wh) => ({ value: wh.id, label: wh.name })),
])

const activeTotalItems = computed(() => {
  if (activeTab.value === 'articulos') return filteredItems.value.length
  if (activeTab.value === 'servicios') return filteredServices.value.length
  if (activeTab.value === 'subcontratacion') return filteredSubcontracts.value.length
  if (activeTab.value === 'categorias') return filteredCategories.value.length
  if (activeTab.value === 'bodegas') return filteredWarehouses.value.length
  return filteredKardexMovements.value.length
})

const paginateList = <T>(list: T[]): T[] => {
  const start = (currentPage.value - 1) * pageSize
  return list.slice(start, start + pageSize)
}

const paginatedItems = computed(() => paginateList(filteredItems.value))
const paginatedServices = computed(() => paginateList(filteredServices.value))
const paginatedSubcontracts = computed(() => paginateList(filteredSubcontracts.value))
const paginatedCategories = computed(() => paginateList(filteredCategories.value))
const paginatedWarehouses = computed(() => paginateList(filteredWarehouses.value))
const paginatedKardexMovements = computed(() => paginateList(filteredKardexMovements.value))

watch([activeTab, searchQuery, statusFilter, kardexProductFilter, kardexWarehouseFilter], () => {
  currentPage.value = 1
})

onMounted(() => {
  syncTabFromRoute()
  void loadAllInventory()
  window.addEventListener('deskounta:reset-view', closeAllInventoryModals)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeAllInventoryModals)
})
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="!isFormOpen">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            :title="activeTabMeta.title"
            subtitle="Control de catálogo, existencias y almacenes de la empresa"
          >
            <template #actions>
              <template v-if="activeTab === 'kardex'">
                <Button type="button" variant="outline" @click="openCreateTransfer">
                  <ArrowLeftRight class="h-4 w-4" />
                  Transferencia
                </Button>
                <Button type="button" variant="primary" @click="openCreateAdjustment">
                  <SlidersHorizontal class="h-4 w-4" />
                  Ajuste de Stock
                </Button>
              </template>
              <template v-else>
                <Button
                  type="button"
                  variant="outline"
                  @click="openBulkUploadModal"
                >
                  <Upload class="h-4 w-4" />
                  Carga Masiva
                </Button>
                <Button type="button" variant="primary" @click="openCreateModal">
                  <Plus class="h-4 w-4" />
                  {{ createButtonLabel }}
                </Button>
              </template>
            </template>
          </PageHeader>
        </div>

        <div class="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-6">
          <div class="relative min-w-[220px] flex-1">
            <Search
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              v-model="searchQuery"
              :placeholder="searchPlaceholder"
              class="pl-9"
              @keyup.enter="loadAllInventory"
            />
          </div>

          <div v-if="activeTab !== 'kardex'" class="w-full sm:w-48">
            <SearchableSelect
              v-model="statusFilter"
              :options="statusFilterOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>

          <template v-if="activeTab === 'kardex'">
            <div class="w-full sm:w-56">
              <SearchableSelect
                v-model="kardexProductFilter"
                :options="kardexProductOptions"
                placeholder="Producto..."
                search-placeholder="Buscar producto..."
                @update:model-value="loadKardex"
              />
            </div>
            <div class="w-full sm:w-52">
              <SearchableSelect
                v-model="kardexWarehouseFilter"
                :options="kardexWarehouseOptions"
                placeholder="Bodega..."
                search-placeholder="Buscar bodega..."
                @update:model-value="loadKardex"
              />
            </div>
          </template>

          <div class="flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              :loading="loading"
              :disabled="loading"
              @click="loadAllInventory"
            >
              <Search v-if="!loading" class="h-4 w-4" />
              Buscar
            </Button>
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <InventoryTables
              :active-tab="activeTab"
              :loading="loading"
              :loading-kardex="loadingKardex"
              :items="paginatedItems"
              :services="paginatedServices"
              :subcontracts="paginatedSubcontracts"
              :categories="paginatedCategories"
              :warehouses="paginatedWarehouses"
              :kardex-movements="paginatedKardexMovements"
              :count-items-by-category="countItemsByCategory"
              :count-items-by-warehouse="countItemsByWarehouse"
          @view-item="openViewItem"
          @edit-item="openEditItem"
          @kardex-item="viewItemKardex"
          @toggle-item="toggleItemStatus"
          @delete-item="askDelete('articulos', $event)"
          @view-service="openViewService"
          @edit-service="openEditService"
          @toggle-service="toggleServiceStatus"
          @delete-service="askDelete('servicios', $event)"
          @view-subcontract="openViewSubcontract"
          @edit-subcontract="openEditSubcontract"
          @toggle-subcontract="toggleSubcontractStatus"
          @delete-subcontract="askDelete('subcontratacion', $event)"
          @view-category="openViewCategory"
          @edit-category="openEditCategory"
          @toggle-category="toggleCategoryStatus"
          @delete-category="askDelete('categorias', $event)"
          @view-warehouse="openViewWarehouse"
          @edit-warehouse="openEditWarehouse"
              @toggle-warehouse="toggleWarehouseStatus"
              @delete-warehouse="askDelete('bodegas', $event)"
            />
          </div>

          <Pagination
            v-if="activeTotalItems > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="activeTotalItems"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <InventoryCatalogForms
      v-else-if="showItemModal || showServiceModal || showSubcontractModal || showCategoryModal || showWarehouseModal"
      :show-item-modal="showItemModal"
      :show-service-modal="showServiceModal"
      :show-subcontract-modal="showSubcontractModal"
      :show-category-modal="showCategoryModal"
      :show-warehouse-modal="showWarehouseModal"
      :is-read-only="isReadOnly"
      :saving="saving"
      :editing-item-id="editingItemId"
      :editing-service-id="editingServiceId"
      :editing-subcontract-id="editingSubcontractId"
      :editing-category-id="editingCategoryId"
      :editing-warehouse-id="editingWarehouseId"
      :item-form="itemForm"
      :service-form="serviceForm"
      :subcontract-form="subcontractForm"
      :category-form="categoryForm"
      :warehouse-form="warehouseForm"
      :product-category-options="productCategoryOptions"
      :service-category-options="serviceCategoryOptions"
      :labor-category-options="laborCategoryOptions"
      :tax-select-options="taxSelectOptions"
      :extra-tax-options="extraTaxOptions"
      @close-item="showItemModal = false"
      @save-item="saveItemForm"
      @item-category-change="onCategorySelect"
      @close-service="showServiceModal = false"
      @save-service="saveServiceForm"
      @service-category-change="onServiceCategorySelect"
      @close-subcontract="showSubcontractModal = false"
      @save-subcontract="saveSubcontractForm"
      @subcontract-category-change="onSubcontractCategorySelect"
      @close-category="showCategoryModal = false"
      @save-category="saveCategoryForm"
      @close-warehouse="showWarehouseModal = false"
      @save-warehouse="saveWarehouseForm"
    />

    <InventoryMovementForms
      v-else-if="showTransferModal || showAdjustmentModal"
      :show-transfer-modal="showTransferModal"
      :show-adjustment-modal="showAdjustmentModal"
      :saving="saving"
      :transfer-form="transferForm"
      :adjustment-form="adjustmentForm"
      :item-options="itemSelectOptions"
      :warehouse-options="warehouseSelectOptions"
      @close-transfer="showTransferModal = false"
      @save-transfer="saveTransferForm"
      @close-adjustment="showAdjustmentModal = false"
      @save-adjustment="saveAdjustmentForm"
      @adjustment-product-change="onAdjustmentProductChange"
    />

    <template v-else>
      <CategoryBulkUploadModal
        :open="showCategoryBulkModal"
        :company-id="getActiveCompanyId()"
        @close="showCategoryBulkModal = false"
        @imported="loadAllInventory"
      />

      <WarehouseBulkUploadModal
        :open="showWarehouseBulkModal"
        :company-id="getActiveCompanyId()"
        @close="showWarehouseBulkModal = false"
        @imported="loadAllInventory"
      />

      <ItemBulkUploadModal
        :open="showItemBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="productCategories"
        :taxes="taxesList"
        @close="showItemBulkModal = false"
        @imported="loadAllInventory"
      />

      <ServiceBulkUploadModal
        :open="showServiceBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="serviceCategories"
        :taxes="taxesList"
        @close="showServiceBulkModal = false"
        @imported="loadAllInventory"
      />

      <SubcontractBulkUploadModal
        :open="showSubcontractBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="laborCategories"
        :taxes="taxesList"
        @close="showSubcontractBulkModal = false"
        @imported="loadAllInventory"
      />
    </template>

    <ConfirmDialog
      :open="deleteDialogOpen"
      title="Eliminar Registro"
      :message="`¿Estás seguro de eliminar '${pendingDelete?.name || ''}' (${pendingDelete?.code || ''})?`"
      confirm-label="Eliminar"
      variant="danger"
      :loading="deleting"
      @cancel="deleteDialogOpen = false"
      @confirm="confirmDelete"
    />
  </div>
</template>
