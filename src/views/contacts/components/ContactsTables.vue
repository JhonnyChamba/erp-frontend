<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Eye, Mail, MapPin, Pencil, Phone, Search, Trash2 } from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Badge from '@/components/ui/Badge.vue'
import Switch from '@/components/ui/Switch.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import { getEcuadorDocTypeLabel } from '@/lib/services/ecuador-id'
import type { ContactCategoryItem, CustomerItem, ProviderItem, SellerItem } from '@/services/contacts.service'
import {
  formatPaymentTermLabel,
  type ContactFilterState,
  type ContactTab,
  type DocTypeOption,
} from '../contacts.types'

const props = defineProps<{
  activeTab: ContactTab
  loading: boolean
  filters: ContactFilterState
  docTypeOptions: DocTypeOption[]
  customers: CustomerItem[]
  providers: ProviderItem[]
  sellers: SellerItem[]
  categories: ContactCategoryItem[]
  allCategories: ContactCategoryItem[]
}>()

const emit = defineEmits<{
  (e: 'apply-filters'): void
  (e: 'clear-filters'): void
  (e: 'view-customer', item: CustomerItem): void
  (e: 'edit-customer', item: CustomerItem): void
  (e: 'toggle-customer', item: CustomerItem): void
  (e: 'view-provider', item: ProviderItem): void
  (e: 'edit-provider', item: ProviderItem): void
  (e: 'toggle-provider', item: ProviderItem): void
  (e: 'view-seller', item: SellerItem): void
  (e: 'edit-seller', item: SellerItem): void
  (e: 'toggle-seller', item: SellerItem): void
  (e: 'view-category', item: ContactCategoryItem): void
  (e: 'edit-category', item: ContactCategoryItem): void
  (e: 'toggle-category', item: ContactCategoryItem): void
  (e: 'delete-category', item: ContactCategoryItem): void
}>()

const getCustomerMenu = (item: CustomerItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-customer', item) },
  { label: 'Editar Cliente', icon: Pencil, onClick: () => emit('edit-customer', item) },
]

const getProviderMenu = (item: ProviderItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-provider', item) },
  { label: 'Editar Proveedor', icon: Pencil, onClick: () => emit('edit-provider', item) },
]

const getSellerMenu = (item: SellerItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-seller', item) },
  { label: 'Editar Vendedor', icon: Pencil, onClick: () => emit('edit-seller', item) },
]

const getCategoryMenu = (item: ContactCategoryItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => emit('view-category', item) },
  { label: 'Editar Categoría', icon: Pencil, onClick: () => emit('edit-category', item) },
  { label: 'Eliminar', icon: Trash2, danger: true, onClick: () => emit('delete-category', item) },
]

const getCategory = (categoryId?: number | null): ContactCategoryItem | undefined => {
  if (!categoryId) return undefined
  return props.allCategories.find((c) => c.id === categoryId)
}

const getCategoryName = (categoryId?: number | null): string => {
  const cat = getCategory(categoryId)
  if (!cat) return ''
  return cat.status ? cat.name : `${cat.name} (Inactiva)`
}

const isCategoryInactive = (categoryId?: number | null): boolean => {
  const cat = getCategory(categoryId)
  return Boolean(cat && !cat.status)
}

const getCategoryTypeLabel = (type: ContactCategoryItem['category_type']): string => {
  if (type === 'CLIENTE') return 'Cliente'
  if (type === 'PROVEEDOR') return 'Proveedor'
  return 'Vendedor'
}

const customerColumns: DataTableColumn[] = [
  { key: 'num_document', label: 'Documento' },
  { key: 'razon_social', label: 'Razón Social / Cliente' },
  { key: 'contacto', label: 'Contacto' },
  { key: 'direccion', label: 'Dirección' },
  { key: 'estado', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const providerColumns: DataTableColumn[] = [
  { key: 'num_document', label: 'Documento' },
  { key: 'razon_social', label: 'Razón Social / Empresa' },
  { key: 'contacto', label: 'Contacto' },
  { key: 'forma_pago', label: 'Condición Pago / Cuenta' },
  { key: 'estado', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const sellerColumns: DataTableColumn[] = [
  { key: 'num_document', label: 'Documento' },
  { key: 'nombres', label: 'Vendedor / Asesor' },
  { key: 'contacto', label: 'Contacto' },
  { key: 'direccion', label: 'Dirección' },
  { key: 'comision_pct', label: 'Comisión', align: 'center' },
  { key: 'estado', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const categoryColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nombre' },
  { key: 'category_type', label: 'Tipo' },
  { key: 'description', label: 'Descripción' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const currentPage = ref(1)
const pageSize = 10

const statusFilterOptions = [
  { value: 'todos', label: 'Estado: Todos' },
  { value: 'activo', label: 'Activos' },
  { value: 'inactivo', label: 'Inactivos' },
]

const docTypeFilterOptions = computed(() => [
  { value: 'todos', label: 'Documento: Todos' },
  ...props.docTypeOptions.map((opt) => ({ value: opt.value, label: opt.label })),
])

const categoryTypeFilterOptions = [
  { value: 'todos', label: 'Tipo: Todos' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'PROVEEDOR', label: 'Proveedor' },
  { value: 'VENDEDOR', label: 'Vendedor' },
]

const activeTotalItems = computed(() => {
  if (props.activeTab === 'clientes') return props.customers.length
  if (props.activeTab === 'proveedores') return props.providers.length
  if (props.activeTab === 'categorias') return props.categories.length
  return props.sellers.length
})

const paginatedCustomers = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return props.customers.slice(start, start + pageSize)
})

const paginatedProviders = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return props.providers.slice(start, start + pageSize)
})

const paginatedSellers = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return props.sellers.slice(start, start + pageSize)
})

const paginatedCategories = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return props.categories.slice(start, start + pageSize)
})

watch(
  () => [
    props.activeTab,
    props.customers.length,
    props.providers.length,
    props.sellers.length,
    props.categories.length,
  ],
  () => {
    currentPage.value = 1
  },
)
</script>

<template>
  <div class="flex flex-1 flex-col justify-between">
    <div class="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-6">
      <div class="relative min-w-[200px] flex-1">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <Input
          v-model="filters.name"
          :placeholder="
            activeTab === 'categorias'
              ? 'Buscar por código o nombre...'
              : 'Buscar por nombre o razón social...'
          "
          class="pl-9"
          @keyup.enter="emit('apply-filters')"
        />
      </div>

      <div v-if="activeTab !== 'categorias'" class="w-full sm:w-44">
        <Input
          v-model="filters.doc"
          placeholder="N° Documento / RUC..."
          class="font-mono"
          @keyup.enter="emit('apply-filters')"
        />
      </div>

      <div class="w-full sm:w-44">
        <SearchableSelect
          v-model="filters.status"
          :options="statusFilterOptions"
          placeholder="Estado..."
          search-placeholder="Buscar estado..."
          @update:model-value="emit('apply-filters')"
        />
      </div>

      <div v-if="activeTab !== 'categorias'" class="w-full sm:w-48">
        <SearchableSelect
          v-model="filters.docType"
          :options="docTypeFilterOptions"
          placeholder="Documento..."
          search-placeholder="Buscar tipo..."
          @update:model-value="emit('apply-filters')"
        />
      </div>

      <div v-else class="w-full sm:w-48">
        <SearchableSelect
          v-model="filters.categoryType"
          :options="categoryTypeFilterOptions"
          placeholder="Tipo..."
          search-placeholder="Buscar tipo..."
          @update:model-value="emit('apply-filters')"
        />
      </div>

      <div class="flex items-center gap-2">
        <Button type="button" variant="primary" @click="emit('apply-filters')">
          <Search class="h-4 w-4" />
          Buscar
        </Button>
      </div>
    </div>

    <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
      <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
        <!-- CLIENTES -->
        <DataTable
          v-if="activeTab === 'clientes'"
          :columns="customerColumns"
          :items="paginatedCustomers"
          :loading="loading"
          empty-title="No hay clientes registrados"
          empty-description="Registra tu primer cliente con el botón superior."
        >
      <template #cell-num_document="{ item: c }">
        <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {{ c.num_document }}
        </div>
        <div class="text-[11px] text-[var(--text-secondary)]">
          {{ getEcuadorDocTypeLabel(c.tipo_documento) }}
        </div>
      </template>
      <template #cell-razon_social="{ item: c }">
        <div class="font-medium text-[var(--text-primary)]">{{ c.razon_social }}</div>
        <div v-if="c.nombre_comercial" class="text-xs text-[var(--text-secondary)]">
          {{ c.nombre_comercial }}
        </div>
        <div v-if="getCategoryName(c.category_id)" class="mt-1">
          <Badge :variant="isCategoryInactive(c.category_id) ? 'warning' : 'neutral'">
            {{ getCategoryName(c.category_id) }}
          </Badge>
        </div>
      </template>
      <template #cell-contacto="{ item: c }">
        <div class="text-xs text-[var(--text-secondary)]">
          <div v-if="c.telefono" class="flex items-center gap-1 font-mono md:justify-start justify-end">
            <Phone class="h-3 w-3" />
            <span>{{ c.telefono }}</span>
          </div>
          <div v-if="c.email" class="flex items-center gap-1 md:justify-start justify-end">
            <Mail class="h-3 w-3" />
            <span>{{ c.email }}</span>
          </div>
          <span v-if="!c.telefono && !c.email">—</span>
        </div>
      </template>
      <template #cell-direccion="{ item: c }">
        <div class="text-xs text-[var(--text-secondary)]">
          <div v-if="c.direccion || c.ciudad" class="flex items-center gap-1 md:justify-start justify-end">
            <MapPin class="h-3 w-3 shrink-0" />
            <span>{{ [c.direccion, c.ciudad].filter(Boolean).join(', ') }}</span>
          </div>
          <span v-else>—</span>
        </div>
      </template>
      <template #cell-estado="{ item: c }">
        <Switch
          :model-value="c.estado === 'activo'"
          @update:model-value="emit('toggle-customer', c)"
        />
      </template>
      <template #cell-actions="{ item: c }">
        <ActionMenu :items="getCustomerMenu(c)" />
      </template>
    </DataTable>

    <!-- PROVEEDORES -->
    <DataTable
      v-else-if="activeTab === 'proveedores'"
      :columns="providerColumns"
      :items="paginatedProviders"
      :loading="loading"
      empty-title="No hay proveedores registrados"
      empty-description="Registra tu primer proveedor con el botón superior."
    >
      <template #cell-num_document="{ item: p }">
        <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {{ p.num_document }}
        </div>
        <div class="text-[11px] text-[var(--text-secondary)]">
          {{ getEcuadorDocTypeLabel(p.tipo_documento) }}
        </div>
      </template>
      <template #cell-razon_social="{ item: p }">
        <div class="font-medium text-[var(--text-primary)]">{{ p.razon_social }}</div>
        <div v-if="p.nombre_comercial" class="text-xs text-[var(--text-secondary)]">
          {{ p.nombre_comercial }}
        </div>
        <div v-if="getCategoryName(p.category_id)" class="mt-1">
          <Badge :variant="isCategoryInactive(p.category_id) ? 'warning' : 'neutral'">
            {{ getCategoryName(p.category_id) }}
          </Badge>
        </div>
      </template>
      <template #cell-contacto="{ item: p }">
        <div class="text-xs text-[var(--text-secondary)]">
          <div v-if="p.telefono" class="flex items-center gap-1 font-mono md:justify-start justify-end">
            <Phone class="h-3 w-3" />
            <span>{{ p.telefono }}</span>
          </div>
          <div v-if="p.email" class="flex items-center gap-1 md:justify-start justify-end">
            <Mail class="h-3 w-3" />
            <span>{{ p.email }}</span>
          </div>
          <span v-if="!p.telefono && !p.email">—</span>
        </div>
      </template>
      <template #cell-forma_pago="{ item: p }">
        <div class="text-xs">
          <Badge variant="neutral">{{ formatPaymentTermLabel(p.forma_pago) }}</Badge>
          <div v-if="p.banco || p.num_cuenta" class="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
            {{ [p.banco, p.num_cuenta].filter(Boolean).join(' • ') }}
          </div>
        </div>
      </template>
      <template #cell-estado="{ item: p }">
        <Switch
          :model-value="p.estado === 'activo'"
          @update:model-value="emit('toggle-provider', p)"
        />
      </template>
      <template #cell-actions="{ item: p }">
        <ActionMenu :items="getProviderMenu(p)" />
      </template>
    </DataTable>

    <!-- VENDEDORES -->
    <DataTable
      v-else-if="activeTab === 'vendedores'"
      :columns="sellerColumns"
      :items="paginatedSellers"
      :loading="loading"
      empty-title="No hay vendedores registrados"
      empty-description="Registra tu primer vendedor con el botón superior."
    >
      <template #cell-num_document="{ item: s }">
        <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {{ s.num_document }}
        </div>
        <div class="text-[11px] text-[var(--text-secondary)]">
          {{ getEcuadorDocTypeLabel(s.tipo_documento) }}
        </div>
      </template>
      <template #cell-nombres="{ item: s }">
        <div class="font-medium text-[var(--text-primary)]">{{ s.nombres }} {{ s.apellidos }}</div>
        <div v-if="getCategoryName(s.category_id)" class="mt-1">
          <Badge :variant="isCategoryInactive(s.category_id) ? 'warning' : 'neutral'">
            {{ getCategoryName(s.category_id) }}
          </Badge>
        </div>
      </template>
      <template #cell-contacto="{ item: s }">
        <div class="text-xs text-[var(--text-secondary)]">
          <div v-if="s.telefono" class="flex items-center gap-1 font-mono md:justify-start justify-end">
            <Phone class="h-3 w-3" />
            <span>{{ s.telefono }}</span>
          </div>
          <div v-if="s.email" class="flex items-center gap-1 md:justify-start justify-end">
            <Mail class="h-3 w-3" />
            <span>{{ s.email }}</span>
          </div>
          <span v-if="!s.telefono && !s.email">—</span>
        </div>
      </template>
      <template #cell-direccion="{ item: s }">
        <span class="text-xs text-[var(--text-secondary)]">{{ s.direccion || '—' }}</span>
      </template>
      <template #cell-comision_pct="{ item: s }">
        <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {{ Number(s.comision_pct || 0).toFixed(1) }}%
        </span>
      </template>
      <template #cell-estado="{ item: s }">
        <Switch
          :model-value="s.estado === 'activo'"
          @update:model-value="emit('toggle-seller', s)"
        />
      </template>
      <template #cell-actions="{ item: s }">
        <ActionMenu :items="getSellerMenu(s)" />
      </template>
    </DataTable>

    <!-- CATEGORÍAS -->
    <DataTable
      v-else
      :columns="categoryColumns"
      :items="paginatedCategories"
      :loading="loading"
      empty-title="No hay categorías registradas"
      empty-description="Registra tu primera categoría de contactos con el botón superior."
    >
      <template #cell-code="{ item: cat }">
        <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {{ cat.code }}
        </span>
      </template>
      <template #cell-name="{ item: cat }">
        <span class="font-medium text-[var(--text-primary)]">{{ cat.name }}</span>
      </template>
      <template #cell-category_type="{ item: cat }">
        <Badge variant="neutral">{{ getCategoryTypeLabel(cat.category_type) }}</Badge>
      </template>
      <template #cell-description="{ item: cat }">
        <span class="text-xs text-[var(--text-secondary)]">{{ cat.description || '—' }}</span>
      </template>
      <template #cell-status="{ item: cat }">
        <Switch
          :model-value="cat.status"
          @update:model-value="emit('toggle-category', cat)"
        />
      </template>
      <template #cell-actions="{ item: cat }">
        <ActionMenu :items="getCategoryMenu(cat)" />
      </template>
    </DataTable>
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
  </div>
</template>
