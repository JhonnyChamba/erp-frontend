<script setup lang="ts">
import { Eye, History, Pencil, Trash2 } from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import Switch from '@/components/ui/Switch.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import { formatMoney } from '@/lib/services/formatters'
import { formatMovementReason, type InventoryTab } from '../inventory.types'
import type {
  InventoryArticle,
  InventoryCategory,
  InventoryKardexMovement,
  InventoryServiceItem,
  InventorySubcontractItem,
  InventoryWarehouse,
} from '@/services/inventory.service'

defineProps<{
  activeTab: InventoryTab
  loading: boolean
  loadingKardex: boolean
  items: InventoryArticle[]
  services: InventoryServiceItem[]
  subcontracts: InventorySubcontractItem[]
  categories: InventoryCategory[]
  warehouses: InventoryWarehouse[]
  kardexMovements: InventoryKardexMovement[]
  countItemsByCategory: (cat: InventoryCategory) => number
  countItemsByWarehouse: (wh: InventoryWarehouse) => number
}>()

const emit = defineEmits<{
  (e: 'view-item', item: InventoryArticle): void
  (e: 'edit-item', item: InventoryArticle): void
  (e: 'kardex-item', item: InventoryArticle): void
  (e: 'toggle-item', item: InventoryArticle): void
  (e: 'delete-item', item: InventoryArticle): void
  (e: 'view-service', srv: InventoryServiceItem): void
  (e: 'edit-service', srv: InventoryServiceItem): void
  (e: 'toggle-service', srv: InventoryServiceItem): void
  (e: 'delete-service', srv: InventoryServiceItem): void
  (e: 'view-subcontract', sub: InventorySubcontractItem): void
  (e: 'edit-subcontract', sub: InventorySubcontractItem): void
  (e: 'toggle-subcontract', sub: InventorySubcontractItem): void
  (e: 'delete-subcontract', sub: InventorySubcontractItem): void
  (e: 'view-category', cat: InventoryCategory): void
  (e: 'edit-category', cat: InventoryCategory): void
  (e: 'toggle-category', cat: InventoryCategory): void
  (e: 'delete-category', cat: InventoryCategory): void
  (e: 'view-warehouse', wh: InventoryWarehouse): void
  (e: 'edit-warehouse', wh: InventoryWarehouse): void
  (e: 'toggle-warehouse', wh: InventoryWarehouse): void
  (e: 'delete-warehouse', wh: InventoryWarehouse): void
}>()

const formatDateTime = (val?: string) => {
  if (!val) return '—'
  try {
    const d = new Date(val)
    return isNaN(d.getTime()) ? val : d.toLocaleString()
  } catch {
    return val
  }
}

const getItemMenu = (item: InventoryArticle): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-item', item) },
  { label: 'Editar Artículo', icon: Pencil, onClick: () => emit('edit-item', item) },
  { label: 'Ver Kardex', icon: History, onClick: () => emit('kardex-item', item) },
  { divider: true },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-item', item) },
]

const getServiceMenu = (srv: InventoryServiceItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-service', srv) },
  { label: 'Editar Servicio', icon: Pencil, onClick: () => emit('edit-service', srv) },
  { divider: true },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-service', srv) },
]

const getSubcontractMenu = (sub: InventorySubcontractItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-subcontract', sub) },
  { label: 'Editar Rubro', icon: Pencil, onClick: () => emit('edit-subcontract', sub) },
  { divider: true },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-subcontract', sub) },
]

const getCategoryMenu = (cat: InventoryCategory): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-category', cat) },
  { label: 'Editar Categoría', icon: Pencil, onClick: () => emit('edit-category', cat) },
  { divider: true },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-category', cat) },
]

const getWarehouseMenu = (wh: InventoryWarehouse): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-warehouse', wh) },
  { label: 'Editar Bodega', icon: Pencil, onClick: () => emit('edit-warehouse', wh) },
  { divider: true },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-warehouse', wh) },
]

const articleColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código / SKU' },
  { key: 'name', label: 'Artículo / Ítem' },
  { key: 'category', label: 'Categoría' },
  { key: 'unit', label: 'Unidad' },
  { key: 'costPrice', label: 'Costo Ref.', align: 'right' },
  { key: 'salePrice', label: 'Precio Venta', align: 'right' },
  { key: 'taxRate', label: 'IVA', align: 'center' },
  { key: 'stockCurrent', label: 'Stock Actual', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const serviceColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Servicio' },
  { key: 'category', label: 'Categoría' },
  { key: 'unit', label: 'Unidad de Cobro' },
  { key: 'estimatedDuration', label: 'Duración Est.' },
  { key: 'costPrice', label: 'Costo Base', align: 'right' },
  { key: 'salePrice', label: 'Tarifa Venta', align: 'right' },
  { key: 'taxRate', label: 'IVA', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const subcontractColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Rubro / Mano de Obra' },
  { key: 'specialty', label: 'Especialidad' },
  { key: 'contractorName', label: 'Contratista / Proveedor' },
  { key: 'unit', label: 'Unidad' },
  { key: 'unitCost', label: 'Costo Unit.', align: 'right' },
  { key: 'suggestedPrice', label: 'Precio Sugerido', align: 'right' },
  { key: 'includesMaterials', label: 'Materiales', align: 'center' },
  { key: 'taxRate', label: 'IVA', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const categoryColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nombre de la Categoría' },
  { key: 'category_type', label: 'Tipo de Concepto' },
  { key: 'description', label: 'Descripción' },
  { key: 'itemsCount', label: 'Artículos Asociados', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const warehouseColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nombre de Bodega' },
  { key: 'address', label: 'Dirección / Ubicación' },
  { key: 'responsible', label: 'Responsable' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'itemsCount', label: 'Artículos Alojados', align: 'center' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const kardexColumns: DataTableColumn[] = [
  { key: 'date', label: 'Fecha / Hora' },
  { key: 'type', label: 'Tipo' },
  { key: 'reason', label: 'Motivo' },
  { key: 'productName', label: 'Artículo / Producto' },
  { key: 'warehouseName', label: 'Bodega' },
  { key: 'quantity', label: 'Cantidad', align: 'right' },
  { key: 'unitCost', label: 'Costo Unit.', align: 'right' },
  { key: 'totalCost', label: 'Costo Total', align: 'right' },
  { key: 'stockAfter', label: 'Saldo Físico', align: 'right' },
  { key: 'originDocument', label: 'Doc. Origen / Referencia' },
]
</script>

<template>
  <!-- ARTÍCULOS -->
  <DataTable
    v-if="activeTab === 'articulos'"
    :columns="articleColumns"
    :items="items"
    :loading="loading"
    empty-title="No hay artículos registrados"
    empty-description="Registra el primer artículo con el botón superior."
  >
    <template #cell-code="{ item }">
      <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ item.code }}</div>
      <div v-if="item.sku" class="font-mono text-[11px] text-[var(--text-secondary)]">SKU: {{ item.sku }}</div>
    </template>
    <template #cell-name="{ item }">
      <div class="flex flex-wrap items-center gap-2 font-medium text-[var(--text-primary)]">
        <span>{{ item.name }}</span>
        <Badge v-if="item.is_bulk_import" variant="info">Carga masiva</Badge>
      </div>
      <div v-if="item.location" class="text-[11px] text-[var(--text-secondary)]">{{ item.location }}</div>
    </template>
    <template #cell-category="{ item }">
      <span class="text-xs text-[var(--text-secondary)]">{{ item.category || 'Sin categoría' }}</span>
    </template>
    <template #cell-unit="{ item }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ item.unit || 'UND' }}</span>
    </template>
    <template #cell-costPrice="{ item }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatMoney(Number(item.costPrice || 0)) }}</span>
    </template>
    <template #cell-salePrice="{ item }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ formatMoney(Number(item.salePrice || 0)) }}</span>
    </template>
    <template #cell-taxRate="{ item }">
      <div class="flex flex-wrap justify-center gap-1">
        <Badge variant="neutral">
          {{ item.vat_tax?.description || (item.taxRate != null ? `${Number(item.taxRate)}%` : '—') }}
        </Badge>
        <Badge v-for="et in (item.extra_taxes || [])" :key="et.id" variant="info">
          {{ et.description }}
        </Badge>
      </div>
    </template>
    <template #cell-stockCurrent="{ item }">
      <Badge :variant="Number(item.stockCurrent || 0) <= Number(item.stockMin || 0) ? 'danger' : 'success'">
        {{ Number(item.stockCurrent || 0) }}
      </Badge>
    </template>
    <template #cell-status="{ item }">
      <Switch :model-value="Boolean(item.status)" @update:model-value="emit('toggle-item', item)" />
    </template>
    <template #cell-actions="{ item }">
      <ActionMenu :items="getItemMenu(item)" />
    </template>
  </DataTable>

  <!-- SERVICIOS -->
  <DataTable
    v-else-if="activeTab === 'servicios'"
    :columns="serviceColumns"
    :items="services"
    :loading="loading"
    empty-title="No hay servicios registrados"
    empty-description="Registra el primer servicio con el botón superior."
  >
    <template #cell-code="{ item: srv }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ srv.code }}</span>
    </template>
    <template #cell-name="{ item: srv }">
      <span class="font-medium text-[var(--text-primary)]">{{ srv.name }}</span>
    </template>
    <template #cell-category="{ item: srv }">
      <span class="text-xs text-[var(--text-secondary)]">{{ srv.category || 'General' }}</span>
    </template>
    <template #cell-unit="{ item: srv }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ srv.unit || 'SERV' }}</span>
    </template>
    <template #cell-estimatedDuration="{ item: srv }">
      <span class="text-xs text-[var(--text-secondary)]">{{ srv.estimatedDuration || '—' }}</span>
    </template>
    <template #cell-costPrice="{ item: srv }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatMoney(Number(srv.costPrice || 0)) }}</span>
    </template>
    <template #cell-salePrice="{ item: srv }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ formatMoney(Number(srv.salePrice || 0)) }}</span>
    </template>
    <template #cell-taxRate="{ item: srv }">
      <div class="flex flex-wrap justify-center gap-1">
        <Badge variant="neutral">
          {{ srv.vat_tax?.description || (srv.taxRate != null ? `${Number(srv.taxRate)}%` : '—') }}
        </Badge>
        <Badge v-for="et in (srv.extra_taxes || [])" :key="et.id" variant="info">
          {{ et.description }}
        </Badge>
      </div>
    </template>
    <template #cell-status="{ item: srv }">
      <Switch :model-value="Boolean(srv.status)" @update:model-value="emit('toggle-service', srv)" />
    </template>
    <template #cell-actions="{ item: srv }">
      <ActionMenu :items="getServiceMenu(srv)" />
    </template>
  </DataTable>

  <!-- SUBCONTRATACIÓN -->
  <DataTable
    v-else-if="activeTab === 'subcontratacion'"
    :columns="subcontractColumns"
    :items="subcontracts"
    :loading="loading"
    empty-title="No hay rubros de mano de obra"
    empty-description="Registra el primer rubro de subcontratación con el botón superior."
  >
    <template #cell-code="{ item: sub }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ sub.code }}</span>
    </template>
    <template #cell-name="{ item: sub }">
      <span class="font-medium text-[var(--text-primary)]">{{ sub.name }}</span>
    </template>
    <template #cell-specialty="{ item: sub }">
      <span class="text-xs text-[var(--text-secondary)]">{{ sub.specialty || '—' }}</span>
    </template>
    <template #cell-contractorName="{ item: sub }">
      <div class="text-xs text-[var(--text-secondary)]">
        <div>{{ sub.contractorName || '—' }}</div>
        <div v-if="sub.contractorTaxId" class="font-mono text-[11px]">{{ sub.contractorTaxId }}</div>
      </div>
    </template>
    <template #cell-unit="{ item: sub }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ sub.unit }}</span>
    </template>
    <template #cell-unitCost="{ item: sub }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatMoney(Number(sub.unitCost || 0)) }}</span>
    </template>
    <template #cell-suggestedPrice="{ item: sub }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ formatMoney(Number(sub.suggestedPrice || 0)) }}</span>
    </template>
    <template #cell-includesMaterials="{ item: sub }">
      <Badge :variant="sub.includesMaterials ? 'info' : 'neutral'">
        {{ sub.includesMaterials ? 'Sí' : 'No' }}
      </Badge>
    </template>
    <template #cell-taxRate="{ item: sub }">
      <div class="flex flex-wrap justify-center gap-1">
        <Badge variant="neutral">
          {{ sub.vat_tax?.description || (sub.taxRate != null ? `${Number(sub.taxRate)}%` : '—') }}
        </Badge>
        <Badge v-for="et in (sub.extra_taxes || [])" :key="et.id" variant="info">
          {{ et.description }}
        </Badge>
      </div>
    </template>
    <template #cell-status="{ item: sub }">
      <Switch :model-value="Boolean(sub.status)" @update:model-value="emit('toggle-subcontract', sub)" />
    </template>
    <template #cell-actions="{ item: sub }">
      <ActionMenu :items="getSubcontractMenu(sub)" />
    </template>
  </DataTable>

  <!-- CATEGORÍAS -->
  <DataTable
    v-else-if="activeTab === 'categorias'"
    :columns="categoryColumns"
    :items="categories"
    :loading="loading"
    empty-title="No hay categorías registradas"
    empty-description="Registra una categoría para clasificar artículos, servicios o mano de obra."
  >
    <template #cell-code="{ item: cat }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ cat.code }}</span>
    </template>
    <template #cell-name="{ item: cat }">
      <span class="font-medium text-[var(--text-primary)]">{{ cat.name }}</span>
    </template>
    <template #cell-category_type="{ item: cat }">
      <div class="flex flex-wrap items-center gap-1.5">
        <Badge variant="neutral">{{ cat.category_type || 'PRODUCT' }}</Badge>
        <Badge v-if="cat.is_bulk_import" variant="info">Carga masiva</Badge>
      </div>
    </template>
    <template #cell-description="{ item: cat }">
      <span class="text-xs text-[var(--text-secondary)]">{{ cat.description || '—' }}</span>
    </template>
    <template #cell-itemsCount="{ item: cat }">
      <span class="font-mono text-xs">{{ countItemsByCategory(cat) }}</span>
    </template>
    <template #cell-status="{ item: cat }">
      <Switch :model-value="Boolean(cat.status)" @update:model-value="emit('toggle-category', cat)" />
    </template>
    <template #cell-actions="{ item: cat }">
      <ActionMenu :items="getCategoryMenu(cat)" />
    </template>
  </DataTable>

  <!-- BODEGAS -->
  <DataTable
    v-else-if="activeTab === 'bodegas'"
    :columns="warehouseColumns"
    :items="warehouses"
    :loading="loading"
    empty-title="No hay bodegas registradas"
    empty-description="Registra tu primera bodega o almacén para controlar existencias."
  >
    <template #cell-code="{ item: wh }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ wh.code }}</span>
    </template>
    <template #cell-name="{ item: wh }">
      <div class="flex flex-wrap items-center gap-2 font-medium text-[var(--text-primary)]">
        <span>{{ wh.name }}</span>
        <Badge v-if="wh.isDefault" variant="primary">Principal</Badge>
        <Badge v-if="wh.is_bulk_import" variant="info">Carga masiva</Badge>
      </div>
    </template>
    <template #cell-address="{ item: wh }">
      <span class="text-xs text-[var(--text-secondary)]">{{ wh.address || '—' }}</span>
    </template>
    <template #cell-responsible="{ item: wh }">
      <span class="text-xs text-[var(--text-secondary)]">{{ wh.responsible || '—' }}</span>
    </template>
    <template #cell-phone="{ item: wh }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ wh.phone || '—' }}</span>
    </template>
    <template #cell-itemsCount="{ item: wh }">
      <span class="font-mono text-xs">{{ countItemsByWarehouse(wh) }}</span>
    </template>
    <template #cell-status="{ item: wh }">
      <Switch :model-value="Boolean(wh.status)" @update:model-value="emit('toggle-warehouse', wh)" />
    </template>
    <template #cell-actions="{ item: wh }">
      <ActionMenu :items="getWarehouseMenu(wh)" />
    </template>
  </DataTable>

  <!-- KARDEX -->
  <DataTable
    v-else-if="activeTab === 'kardex'"
    :columns="kardexColumns"
    :items="kardexMovements"
    :loading="loading || loadingKardex"
    empty-title="Sin movimientos registrados"
    empty-description="Los movimientos de compras, ventas, transferencias y ajustes aparecerán aquí."
  >
    <template #cell-date="{ item: m }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatDateTime(m.date) }}</span>
    </template>
    <template #cell-type="{ item: m }">
      <Badge :variant="m.type === 'IN' ? 'success' : 'danger'">
        {{ m.type === 'IN' ? 'ENTRADA' : 'SALIDA' }}
      </Badge>
    </template>
    <template #cell-reason="{ item: m }">
      <span class="text-xs text-[var(--text-secondary)]">{{ formatMovementReason(m.reason) }}</span>
    </template>
    <template #cell-productName="{ item: m }">
      <div class="font-medium text-[var(--text-primary)]">{{ m.productName }}</div>
      <div v-if="m.productCode" class="font-mono text-[11px] text-[var(--text-secondary)]">{{ m.productCode }}</div>
    </template>
    <template #cell-warehouseName="{ item: m }">
      <span class="text-xs text-[var(--text-secondary)]">{{ m.warehouseName || '—' }}</span>
    </template>
    <template #cell-quantity="{ item: m }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ Number(m.quantity || 0) }}</span>
    </template>
    <template #cell-unitCost="{ item: m }">
      <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatMoney(Number(m.unitCost || 0)) }}</span>
    </template>
    <template #cell-totalCost="{ item: m }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ formatMoney(Number(m.totalCost || 0)) }}</span>
    </template>
    <template #cell-stockAfter="{ item: m }">
      <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">{{ Number(m.stockAfter || 0) }}</span>
    </template>
    <template #cell-originDocument="{ item: m }">
      <span class="text-xs text-[var(--text-secondary)]">{{ m.originDocument || m.originName || '—' }}</span>
    </template>
  </DataTable>
</template>
