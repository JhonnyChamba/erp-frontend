<script setup lang="ts">
import { computed } from 'vue'
import { Info } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Checkbox from '@/components/ui/Checkbox.vue'
import type {
  InventoryCategoryForm,
  InventoryItemForm,
  InventoryServiceForm,
  InventorySubcontractForm,
  InventoryWarehouseForm,
  SelectOptionItem,
  TaxOption,
} from '../inventory.types'

const props = defineProps<{
  showItemModal: boolean
  showServiceModal: boolean
  showSubcontractModal: boolean
  showCategoryModal: boolean
  showWarehouseModal: boolean
  isReadOnly: boolean
  saving: boolean
  editingItemId: number | null
  editingServiceId: number | null
  editingSubcontractId: number | null
  editingCategoryId: number | null
  editingWarehouseId: number | null
  itemForm: InventoryItemForm
  serviceForm: InventoryServiceForm
  subcontractForm: InventorySubcontractForm
  categoryForm: InventoryCategoryForm
  warehouseForm: InventoryWarehouseForm
  productCategoryOptions: SelectOptionItem[]
  serviceCategoryOptions: SelectOptionItem[]
  laborCategoryOptions: SelectOptionItem[]
  taxSelectOptions: TaxOption[]
  extraTaxOptions: TaxOption[]
}>()

const hasSpecificExtraTax = (ids: number[]) =>
  props.extraTaxOptions.some(
    (opt) => ids.includes(opt.value) && opt.calculation_method === 'SPECIFIC_PER_UNIT',
  )

const itemUnitOptions: SearchableSelectOption[] = [
  { value: 'UND', label: 'Unidad (UND)' },
  { value: 'CAJA', label: 'Caja (CAJA)' },
  { value: 'KG', label: 'Kilogramo (KG)' },
  { value: 'LT', label: 'Litro (LT)' },
  { value: 'MT', label: 'Metro (MT)' },
  { value: 'M2', label: 'Metro Cuadrado (M2)' },
  { value: 'KIT', label: 'Kit / Paquete (KIT)' },
]

const serviceUnitOptions: SearchableSelectOption[] = [
  { value: 'SERV', label: 'Por Servicio (SERV)' },
  { value: 'HORA', label: 'Por Hora (HORA)' },
  { value: 'MENSUAL', label: 'Mensualidad (MENSUAL)' },
  { value: 'ANUAL', label: 'Suscripción Anual (ANUAL)' },
  { value: 'PROYECTO', label: 'Por Proyecto (PROYECTO)' },
]

const subcontractUnitOptions: SearchableSelectOption[] = [
  { value: 'HORA_HOMBRE', label: 'Hora Hombre (HORA_HOMBRE)' },
  { value: 'JORNAL', label: 'Jornal / Día (JORNAL)' },
  { value: 'PUNTO', label: 'Por Punto Instalado (PUNTO)' },
  { value: 'M2', label: 'Metro Cuadrado (M2)' },
  { value: 'ML', label: 'Metro Lineal (ML)' },
  { value: 'OBRA', label: 'Por Obra / Contrato Cerrado (OBRA)' },
]

const categoryTypeOptions: SearchableSelectOption[] = [
  { value: 'PRODUCT', label: 'PRODUCT · Artículos y Productos Físicos (Control de Inventario)' },
  { value: 'SERVICE', label: 'SERVICE · Servicios Profesionales y Comerciales' },
  { value: 'LABOR', label: 'LABOR · Mano de Obra y Subcontratación' },
  { value: 'ALL', label: 'ALL · Universal (Aplica a cualquier concepto)' },
]

const warehouseStatusOptions: SearchableSelectOption[] = [
  { value: 'true', label: 'Habilitada' },
  { value: 'false', label: 'Inactiva / Bloqueada' },
]

const vatSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.taxSelectOptions.map((o) => ({ value: o.value, label: o.label })),
)

const laborCatOptionsWithEmpty = computed<SearchableSelectOption[]>(() => [
  { value: '', label: '-- Seleccionar categoría (opcional) --' },
  ...props.laborCategoryOptions.map((o) => ({ value: o.value, label: o.label })),
])

const emit = defineEmits<{
  (e: 'close-item'): void
  (e: 'save-item'): void
  (e: 'item-category-change'): void
  (e: 'close-service'): void
  (e: 'save-service'): void
  (e: 'service-category-change'): void
  (e: 'close-subcontract'): void
  (e: 'save-subcontract'): void
  (e: 'subcontract-category-change'): void
  (e: 'close-category'): void
  (e: 'save-category'): void
  (e: 'close-warehouse'): void
  (e: 'save-warehouse'): void
}>()
</script>

<template>
  <!-- 1. ARTÍCULO -->
  <Card v-if="showItemModal" padding="lg">
    <FormHeader
      badge="INVENTARIO • ARTÍCULOS"
      :title="
        isReadOnly
          ? `Detalle de Artículo (${itemForm.code || ''})`
          : editingItemId
            ? `Editar Artículo (${itemForm.code})`
            : 'Registrar Nuevo Artículo'
      "
      :is-read-only="isReadOnly"
      back-label="Volver"
      @back="emit('close-item')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-item')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Código Interno (Autogenerado si se deja vacío)">
            <Input
              v-model="itemForm.code"
              placeholder="Ej: ART-001"
              :disabled="Boolean(editingItemId)"
            />
          </FormField>

          <FormField label="SKU / Código de Barras">
            <Input v-model="itemForm.sku" placeholder="Ej: 786100012345" />
          </FormField>

          <FormField label="Nombre del Artículo / Producto" required class="md:col-span-2">
            <Input
              v-model="itemForm.name"
              placeholder="Ej: Laptop Dell Latitude 5440 Core i7 16GB"
              required
            />
          </FormField>

          <FormField label="Categoría" required>
            <SearchableSelect
              :model-value="itemForm.categoryId ?? ''"
              :options="productCategoryOptions"
              :searchable="false"
              :disabled="isReadOnly"
              placeholder="-- Seleccionar categoría obligatoria --"
              required
              @update:model-value="itemForm.categoryId = $event ? Number($event) : null; emit('item-category-change')"
            />
          </FormField>

          <FormField label="Unidad de Medida">
            <SearchableSelect
              v-model="itemForm.unit"
              :options="itemUnitOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>

          <FormField label="Costo Referencial ($)" required>
            <Input
              v-model.number="itemForm.costPrice"
              type="number"
              step="0.01"
              min="0"
              required
            />
          </FormField>

          <FormField label="Precio de Venta ($)" required>
            <Input
              v-model.number="itemForm.salePrice"
              type="number"
              step="0.01"
              min="0"
              required
            />
          </FormField>

          <FormField label="Impuesto IVA" required>
            <SearchableSelect
              :model-value="itemForm.vat_tax_id ?? ''"
              :options="vatSelectOptions"
              :searchable="false"
              :disabled="isReadOnly"
              :placeholder="taxSelectOptions.length ? 'Seleccione impuesto IVA...' : 'Sin impuestos IVA cargados'"
              required
              @update:model-value="itemForm.vat_tax_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField
            v-if="extraTaxOptions.length > 0"
            label="Impuestos Adicionales (ICE / IRBPNR)"
            class="md:col-span-2"
          >
            <div class="flex flex-wrap gap-3 pt-1">
              <label
                v-for="opt in extraTaxOptions"
                :key="opt.value"
                class="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]"
              >
                <input
                  v-model="itemForm.extra_tax_ids"
                  type="checkbox"
                  :value="opt.value"
                  :disabled="isReadOnly"
                  class="h-4 w-4 rounded border-[var(--border-subtle)] text-[var(--primary)]"
                />
                <span>{{ opt.label }}</span>
              </label>
            </div>
          </FormField>

          <FormField
            v-if="hasSpecificExtraTax(itemForm.extra_tax_ids)"
            label="Unidades tributables por unidad de venta"
          >
            <Input
              v-model.number="itemForm.tax_units_per_unit"
              type="number"
              step="0.0001"
              min="0.0001"
              placeholder="Ej: 24 (botellas por caja)"
            />
          </FormField>

          <FormField label="Stock Mínimo (Alerta de Reorden)">
            <Input
              v-model.number="itemForm.stockMin"
              type="number"
              step="0.01"
              min="0"
              placeholder="Ej: 5"
            />
          </FormField>

          <FormField label="Descripción / Especificaciones Técnicas" class="md:col-span-2">
            <Textarea
              v-model="itemForm.description"
              :rows="2"
              placeholder="Detalles adicionales del ítem..."
            />
          </FormField>

          <div
            class="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs text-[var(--text-secondary)] md:col-span-2"
          >
            <Info class="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" />
            <span>
              <strong class="text-[var(--text-primary)]">Control de Inventario y Existencias:</strong>
              Al registrar un artículo en el catálogo no se asigna bodega fija. Para ingresar
              existencias y costos a una bodega específica, registre una
              <strong class="text-[var(--text-primary)]">Compra</strong>,
              <strong class="text-[var(--text-primary)]">Transferencia</strong> o un
              <strong class="text-[var(--text-primary)]">Ajuste de Inventario</strong>.
            </span>
          </div>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="editingItemId ? 'Guardar Cambios' : 'Registrar Artículo'"
        @cancel="emit('close-item')"
      />
    </form>
  </Card>

  <!-- 2. SERVICIO -->
  <Card v-else-if="showServiceModal" padding="lg">
    <FormHeader
      badge="INVENTARIO • SERVICIOS"
      :title="
        isReadOnly
          ? `Detalle de Servicio (${serviceForm.code || ''})`
          : editingServiceId
            ? `Editar Servicio (${serviceForm.code})`
            : 'Registrar Nuevo Servicio'
      "
      :is-read-only="isReadOnly"
      back-label="Volver"
      @back="emit('close-service')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-service')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Código Interno (Autogenerado si se deja vacío)">
            <Input
              v-model="serviceForm.code"
              placeholder="Ej: SRV-001"
              :disabled="Boolean(editingServiceId)"
            />
          </FormField>

          <FormField label="Categoría del Servicio" required>
            <SearchableSelect
              :model-value="serviceForm.categoryId ?? ''"
              :options="serviceCategoryOptions"
              :searchable="false"
              :disabled="isReadOnly"
              placeholder="-- Seleccionar categoría obligatoria --"
              required
              @update:model-value="serviceForm.categoryId = $event ? Number($event) : null; emit('service-category-change')"
            />
          </FormField>

          <FormField label="Nombre del Servicio" required class="md:col-span-2">
            <Input
              v-model="serviceForm.name"
              placeholder="Ej: Mantenimiento Preventivo de Servidores"
              required
            />
          </FormField>

          <FormField label="Unidad de Cobro">
            <SearchableSelect
              v-model="serviceForm.unit"
              :options="serviceUnitOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>

          <FormField label="Duración Estimada / SLA">
            <Input
              v-model="serviceForm.estimatedDuration"
              placeholder="Ej: 4 horas / Entrega 48h"
            />
          </FormField>

          <FormField label="Costo Operativo Base ($)">
            <Input v-model.number="serviceForm.costPrice" type="number" step="0.01" min="0" />
          </FormField>

          <FormField label="Tarifa / Precio de Venta ($)" required>
            <Input
              v-model.number="serviceForm.salePrice"
              type="number"
              step="0.01"
              min="0"
              required
            />
          </FormField>

          <FormField label="Impuesto IVA" required>
            <SearchableSelect
              :model-value="serviceForm.vat_tax_id ?? ''"
              :options="vatSelectOptions"
              :searchable="false"
              :disabled="isReadOnly"
              :placeholder="taxSelectOptions.length ? 'Seleccione impuesto IVA...' : 'Sin impuestos IVA cargados'"
              required
              @update:model-value="serviceForm.vat_tax_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField
            v-if="extraTaxOptions.length > 0"
            label="Impuestos Adicionales (ICE / IRBPNR)"
            class="md:col-span-2"
          >
            <div class="flex flex-wrap gap-3 pt-1">
              <label
                v-for="opt in extraTaxOptions"
                :key="opt.value"
                class="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]"
              >
                <input
                  v-model="serviceForm.extra_tax_ids"
                  type="checkbox"
                  :value="opt.value"
                  :disabled="isReadOnly"
                  class="h-4 w-4 rounded border-[var(--border-subtle)] text-[var(--primary)]"
                />
                <span>{{ opt.label }}</span>
              </label>
            </div>
          </FormField>

          <FormField
            v-if="hasSpecificExtraTax(serviceForm.extra_tax_ids)"
            label="Unidades tributables por unidad de venta"
          >
            <Input
              v-model.number="serviceForm.tax_units_per_unit"
              type="number"
              step="0.0001"
              min="0.0001"
              placeholder="Ej: 1"
            />
          </FormField>

          <FormField label="Alcance y Descripción del Servicio" class="md:col-span-2">
            <Textarea
              v-model="serviceForm.description"
              :rows="3"
              placeholder="Incluye revisión técnica, informe y garantía..."
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="editingServiceId ? 'Guardar Cambios' : 'Registrar Servicio'"
        @cancel="emit('close-service')"
      />
    </form>
  </Card>

  <!-- 3. SUBCONTRATACIÓN / MANO DE OBRA -->
  <Card v-else-if="showSubcontractModal" padding="lg">
    <FormHeader
      badge="INVENTARIO • MANO DE OBRA"
      :title="
        isReadOnly
          ? `Detalle de Rubro (${subcontractForm.code || ''})`
          : editingSubcontractId
            ? `Editar Rubro (${subcontractForm.code})`
            : 'Registrar Mano de Obra / Subcontrato'
      "
      :is-read-only="isReadOnly"
      back-label="Volver"
      @back="emit('close-subcontract')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-subcontract')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Código Interno (Autogenerado si se deja vacío)">
            <Input
              v-model="subcontractForm.code"
              placeholder="Ej: MO-001"
              :disabled="Boolean(editingSubcontractId)"
            />
          </FormField>

          <FormField label="Especialidad / Área Técnica">
            <Input
              v-model="subcontractForm.specialty"
              placeholder="Ej: Electricidad, Obra Civil, Soldadura, TI"
            />
          </FormField>

          <FormField label="Categoría de Mano de Obra" class="md:col-span-2">
            <SearchableSelect
              :model-value="subcontractForm.categoryId ?? ''"
              :options="laborCatOptionsWithEmpty"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="subcontractForm.categoryId = $event ? Number($event) : null; emit('subcontract-category-change')"
            />
          </FormField>

          <FormField label="Nombre de la Labor / Servicio Subcontratado" required class="md:col-span-2">
            <Input
              v-model="subcontractForm.name"
              placeholder="Ej: Instalación de Cableado Estructurado Cat 6A por Punto"
              required
            />
          </FormField>

          <FormField label="Contratista / Proveedor Habitual">
            <Input
              v-model="subcontractForm.contractorName"
              placeholder="Ej: Ing. Carlos Méndez / ElectroRedes S.A."
            />
          </FormField>

          <FormField label="RUC / Cédula del Contratista">
            <Input v-model="subcontractForm.contractorTaxId" placeholder="Ej: 1790012345001" />
          </FormField>

          <FormField label="Unidad de Medida / Pago">
            <SearchableSelect
              v-model="subcontractForm.unit"
              :options="subcontractUnitOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>

          <FormField label="Impuesto IVA" required>
            <SearchableSelect
              :model-value="subcontractForm.vat_tax_id ?? ''"
              :options="vatSelectOptions"
              :searchable="false"
              :disabled="isReadOnly"
              :placeholder="taxSelectOptions.length ? 'Seleccione impuesto IVA...' : 'Sin impuestos IVA cargados'"
              required
              @update:model-value="subcontractForm.vat_tax_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField
            v-if="extraTaxOptions.length > 0"
            label="Impuestos Adicionales (ICE / IRBPNR)"
            class="md:col-span-2"
          >
            <div class="flex flex-wrap gap-3 pt-1">
              <label
                v-for="opt in extraTaxOptions"
                :key="opt.value"
                class="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]"
              >
                <input
                  v-model="subcontractForm.extra_tax_ids"
                  type="checkbox"
                  :value="opt.value"
                  :disabled="isReadOnly"
                  class="h-4 w-4 rounded border-[var(--border-subtle)] text-[var(--primary)]"
                />
                <span>{{ opt.label }}</span>
              </label>
            </div>
          </FormField>

          <FormField
            v-if="hasSpecificExtraTax(subcontractForm.extra_tax_ids)"
            label="Unidades tributables por unidad de venta"
          >
            <Input
              v-model.number="subcontractForm.tax_units_per_unit"
              type="number"
              step="0.0001"
              min="0.0001"
              placeholder="Ej: 1"
            />
          </FormField>

          <FormField label="Costo Contratista ($)" required>
            <Input
              v-model.number="subcontractForm.unitCost"
              type="number"
              step="0.01"
              min="0"
              required
            />
          </FormField>

          <FormField label="Precio Sugerido al Cliente ($)" required>
            <Input
              v-model.number="subcontractForm.suggestedPrice"
              type="number"
              step="0.01"
              min="0"
              required
            />
          </FormField>

          <div class="md:col-span-2">
            <Checkbox
              v-model="subcontractForm.includesMaterials"
              label="¿El contratista incluye materiales menores o herramientas propias en esta tarifa?"
            />
          </div>

          <FormField label="Condiciones Técnicas / Entregables" class="md:col-span-2">
            <Textarea
              v-model="subcontractForm.description"
              :rows="2"
              placeholder="Condiciones de entrega, certificaciones o garantías requeridas..."
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="editingSubcontractId ? 'Guardar Cambios' : 'Registrar Mano de Obra'"
        @cancel="emit('close-subcontract')"
      />
    </form>
  </Card>

  <!-- 4. CATEGORÍA -->
  <Card v-else-if="showCategoryModal" padding="lg">
    <FormHeader
      badge="INVENTARIO • CATEGORÍAS"
      :title="
        isReadOnly
          ? `Detalle de Categoría (${categoryForm.code || ''})`
          : editingCategoryId
            ? `Editar Categoría (${categoryForm.code})`
            : 'Registrar Nueva Categoría'
      "
      :is-read-only="isReadOnly"
      back-label="Volver"
      @back="emit('close-category')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-category')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4">
          <FormField v-if="editingCategoryId" label="Código de Categoría">
            <Input v-model="categoryForm.code" disabled />
          </FormField>

          <FormField label="Nombre de la Categoría" required>
            <Input
              v-model="categoryForm.name"
              placeholder="Ej: Equipos Informáticos, Repuestos, Suministros..."
              required
            />
          </FormField>

          <FormField label="Tipo de Catálogo / Concepto que clasifica" required>
            <SearchableSelect
              v-model="categoryForm.category_type"
              :options="categoryTypeOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
            />
          </FormField>

          <FormField label="Descripción / Observaciones">
            <Textarea
              v-model="categoryForm.description"
              :rows="3"
              placeholder="Detalle o alcance de los productos incluidos en esta categoría..."
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="editingCategoryId ? 'Guardar Cambios' : 'Registrar Categoría'"
        @cancel="emit('close-category')"
      />
    </form>
  </Card>

  <!-- 5. BODEGA -->
  <Card v-else-if="showWarehouseModal" padding="lg">
    <FormHeader
      badge="LOGÍSTICA Y BODEGAS"
      :title="
        isReadOnly
          ? `Detalle de Bodega (${warehouseForm.code || ''})`
          : editingWarehouseId
            ? `Editar Bodega (${warehouseForm.code})`
            : 'Registrar Nueva Bodega'
      "
      :is-read-only="isReadOnly"
      back-label="Volver"
      @back="emit('close-warehouse')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-warehouse')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="Código de Bodega (Autogenerado si se deja vacío)"
            :class="editingWarehouseId || isReadOnly ? '' : 'md:col-span-2'"
          >
            <Input
              v-model="warehouseForm.code"
              placeholder="Ej: BOD-001"
              :disabled="Boolean(editingWarehouseId)"
            />
          </FormField>

          <FormField v-if="editingWarehouseId || isReadOnly" label="Estado">
            <SearchableSelect
              :model-value="warehouseForm.status ? 'true' : 'false'"
              :options="warehouseStatusOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="warehouseForm.status = $event === 'true'"
            />
          </FormField>

          <FormField label="Nombre de la Bodega" required class="md:col-span-2">
            <Input
              v-model="warehouseForm.name"
              placeholder="Ej: Bodega Central Quito, Almacén Guayaquil..."
              required
            />
          </FormField>

          <FormField label="Responsable / Custodio">
            <Input v-model="warehouseForm.responsible" placeholder="Ej: Ing. Marco Salgado" />
          </FormField>

          <FormField label="Teléfono de Contacto">
            <Input v-model="warehouseForm.phone" placeholder="Ej: 0991234567" />
          </FormField>

          <FormField label="Dirección / Ubicación Física" class="md:col-span-2">
            <Input
              v-model="warehouseForm.address"
              placeholder="Ej: Av. 10 de Agosto N24-102 y Orellana"
            />
          </FormField>

          <div class="md:col-span-2">
            <Checkbox
              v-model="warehouseForm.isDefault"
              label="Marcar como Bodega Principal / Predeterminada de la empresa"
            />
          </div>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="saving"
        :submit-label="editingWarehouseId ? 'Guardar Cambios' : 'Registrar Bodega'"
        @cancel="emit('close-warehouse')"
      />
    </form>
  </Card>
</template>
