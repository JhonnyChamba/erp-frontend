<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createModule,
  createSubModule,
  getModules,
  getSubModules,
  reorderModules,
  reorderSubModules,
  updateModule,
  updateSubModule,
  type ModuleItem,
  type SubModuleItem,
} from '@/services/config.service'
import { createTax, updateTax, type TaxItem } from '@/services/taxes.service'
import {
  createDocumentType,
  updateDocumentType,
  type DocumentTypeItem,
} from '@/services/document-types.service'
import { toastService as toast } from '@/lib/services/toast'
import { SUGGESTED_MODULE_ICONS } from './global-settings.types'

export type GlobalCatalogFormKind =
  | 'module'
  | 'submodule'
  | 'reorder-modules'
  | 'reorder-submodules'
  | 'tax'
  | 'document-type'

const props = defineProps<{
  kind: GlobalCatalogFormKind
  isEditing: boolean
  isReadOnly: boolean
  moduleItem?: ModuleItem | null
  subModuleItem?: SubModuleItem | null
  taxItem?: TaxItem | null
  docTypeItem?: DocumentTypeItem | null
  modules: ModuleItem[]
  subModules: SubModuleItem[]
  defaultModuleId?: number
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const loading = ref(false)

// Module form
const formModule = ref({
  code: '',
  desc_icon: 'solar:widget-4-line-duotone',
  description: '',
  order_index: 0,
  enabled: true,
})

// SubModule form
const formSubModule = ref({
  moduleId: 0,
  code: '',
  desc_icon: 'solar:round-alt-arrow-right-line-duotone',
  description: '',
  url_desc: '/',
  order_index: 0,
  enabled: true,
})

// Reorder modules / submodules
const reorderList = ref<Array<{ id: number; description: string; code?: string; url_desc?: string }>>([])
const reorderInitialIds = ref<number[]>([])
const loadingReorder = ref(false)
const draggedIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

function onDragStart(idx: number, event: DragEvent) {
  draggedIndex.value = idx
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(idx))
  }
}

function onDragOver(idx: number) {
  if (draggedIndex.value !== null && draggedIndex.value !== idx) {
    dragOverIndex.value = idx
  }
}

function onDragLeave(idx: number) {
  if (dragOverIndex.value === idx) {
    dragOverIndex.value = null
  }
}

function onDrop(targetIdx: number) {
  const fromIdx = draggedIndex.value
  draggedIndex.value = null
  dragOverIndex.value = null
  if (fromIdx === null || fromIdx === targetIdx) return
  const next = [...reorderList.value]
  const [moved] = next.splice(fromIdx, 1)
  if (!moved) return
  next.splice(targetIdx, 0, moved)
  reorderList.value = next
}

function onDragEnd() {
  draggedIndex.value = null
  dragOverIndex.value = null
}

// Tax form
const formTax = ref({
  code: '',
  type: 'IVA',
  sri_tax_code: '2',
  sri_percentage_code: '',
  description: '',
  percentage: 15,
  calculation_method: 'PERCENTAGE' as 'PERCENTAGE' | 'SPECIFIC_PER_UNIT',
  base_type: 'MONETARY' as 'MONETARY' | 'UNITS',
  unit_amount: 0,
  applies_to_vat_base: false,
  receives_prior_tax_base: true,
  calculation_order: 20,
  status: 'ACTIVO',
  is_default: false,
  verified: true,
})

const taxCalculationMethodOptions = [
  { value: 'PERCENTAGE', label: 'Porcentaje sobre base (%)' },
  { value: 'SPECIFIC_PER_UNIT', label: 'Específico por unidad ($/u)' },
]

const taxBaseTypeOptions = [
  { value: 'MONETARY', label: 'Monetaria ($)' },
  { value: 'UNITS', label: 'Unidades (unid.)' },
]

// Document type form
const formDocType = ref({
  name: '',
  type: 'TODOS',
  code: '',
  status: 'ACTIVO',
})

const statusOptions = [
  { value: 'ACTIVO', label: 'Activo' },
  { value: 'INACTIVO', label: 'Inactivo' },
]

const docTypeTargetOptions = [
  { value: 'TODOS', label: 'Todos (General)' },
  { value: 'CLIENTE', label: 'Clientes' },
  { value: 'PROVEEDOR', label: 'Proveedores' },
  { value: 'VENDEDOR', label: 'Vendedores' },
]

const moduleOptions = computed(() =>
  props.modules.map((m) => ({ value: String(m.id), label: `${m.code} - ${m.description}` })),
)

const selectedSubModuleParentValue = computed({
  get: () => String(formSubModule.value.moduleId),
  set: (val: string | number | null | undefined) => {
    const n = Number(val)
    if (!Number.isNaN(n) && n > 0) formSubModule.value.moduleId = n
  },
})

function nextSequentialCode(items: { id: number; code: string }[], prefix: string): string {
  if (!items || items.length === 0) return `${prefix}001`
  const sorted = [...items].sort((a, b) => (b.id || 0) - (a.id || 0))
  const last = sorted[0]
  const match = String(last?.code || '').trim().match(/^(.*?)(\d+)$/)
  let resolvedPrefix = prefix
  let padLen = 3
  let nextNum = (last?.id || items.length) + 1
  if (match && match[2]) {
    resolvedPrefix = match[1] ?? prefix
    padLen = match[2].length
    nextNum = parseInt(match[2], 10) + 1
  }
  const existing = new Set(items.map((i) => String(i.code || '').toUpperCase()))
  let candidate = `${resolvedPrefix}${String(nextNum).padStart(padLen, '0')}`
  while (existing.has(candidate.toUpperCase())) {
    nextNum++
    candidate = `${resolvedPrefix}${String(nextNum).padStart(padLen, '0')}`
  }
  return candidate
}

const headerMeta = computed(() => {
  switch (props.kind) {
    case 'module':
      return {
        badge: 'MOD-004 • MÓDULOS',
        title: props.isReadOnly
          ? 'Detalle de Módulo'
          : props.isEditing
            ? 'Editar Módulo Principal'
            : 'Crear Nuevo Módulo',
      }
    case 'submodule':
      return {
        badge: 'MOD-005 • SUBMÓDULOS',
        title: props.isReadOnly
          ? 'Detalle de Submódulo'
          : props.isEditing
            ? 'Editar Submódulo'
            : 'Crear Nuevo Submódulo',
      }
    case 'reorder-modules':
      return {
        badge: 'MOD-004 • ORDEN DE MENÚ',
        title: 'Actualizar Orden de Módulos',
      }
    case 'reorder-submodules':
      return {
        badge: 'MOD-005 • ORDEN DE MENÚ',
        title: `Ordenar Submódulos — ${props.moduleItem?.description || ''}`,
      }
    case 'tax':
      return {
        badge: 'MOD-007 • IMPUESTOS SRI',
        title: props.isReadOnly
          ? 'Detalle de Impuesto'
          : props.isEditing
            ? 'Editar Impuesto'
            : 'Registrar Nuevo Impuesto',
      }
    case 'document-type':
      return {
        badge: 'MOD-008 • TIPOS DE DOCUMENTO',
        title: props.isReadOnly
          ? 'Detalle de Tipo de Documento'
          : props.isEditing
            ? 'Editar Tipo de Documento'
            : 'Registrar Tipo de Documento',
      }
  }
})

watch(
  () => [props.kind, props.moduleItem, props.subModuleItem, props.taxItem, props.docTypeItem],
  async () => {
    if (props.kind === 'module') {
      if (props.moduleItem) {
        formModule.value = {
          code: props.moduleItem.code || '',
          desc_icon: props.moduleItem.desc_icon || 'solar:widget-4-line-duotone',
          description: props.moduleItem.description || '',
          order_index: Number(props.moduleItem.order_index ?? 0),
          enabled: props.moduleItem.enabled !== false,
        }
      } else {
        formModule.value = {
          code: nextSequentialCode(props.modules, 'MOD-'),
          desc_icon: 'solar:widget-4-line-duotone',
          description: '',
          order_index: props.modules.length + 1,
          enabled: true,
        }
      }
    } else if (props.kind === 'submodule') {
      if (props.subModuleItem) {
        formSubModule.value = {
          moduleId: props.subModuleItem.moduleId || props.modules[0]?.id || 0,
          code: props.subModuleItem.code || '',
          desc_icon: props.subModuleItem.desc_icon || 'solar:round-alt-arrow-right-line-duotone',
          description: props.subModuleItem.description || '',
          url_desc: props.subModuleItem.url_desc || '/',
          order_index: Number(props.subModuleItem.order_index ?? 0),
          enabled: props.subModuleItem.enabled !== false,
        }
      } else {
        const defaultModId = props.defaultModuleId || props.modules[0]?.id || 0
        formSubModule.value = {
          moduleId: defaultModId,
          code: nextSequentialCode(props.subModules, 'SUB-'),
          desc_icon: 'solar:round-alt-arrow-right-line-duotone',
          description: '',
          url_desc: '/',
          order_index:
            props.subModules.filter((s) => Number(s.moduleId) === Number(defaultModId)).length + 1,
          enabled: true,
        }
      }
    } else if (props.kind === 'reorder-modules') {
      loadingReorder.value = true
      try {
        const res = await getModules({ page: 1, limit: 500 })
        const list: ModuleItem[] = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        reorderList.value = list
        reorderInitialIds.value = list.map((item) => item.id)
      } catch {
        toast.error('No se pudieron cargar los módulos.')
      } finally {
        loadingReorder.value = false
      }
    } else if (props.kind === 'reorder-submodules' && props.moduleItem) {
      loadingReorder.value = true
      try {
        const res = await getSubModules({ moduleId: props.moduleItem.id, page: 1, limit: 500 })
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        reorderList.value = list
        reorderInitialIds.value = list.map((item: SubModuleItem) => item.id)
      } catch {
        toast.error('No se pudieron cargar los submódulos del módulo.')
      } finally {
        loadingReorder.value = false
      }
    } else if (props.kind === 'tax') {
      if (props.taxItem) {
        formTax.value = {
          code: props.taxItem.code,
          type: props.taxItem.type || 'IVA',
          sri_tax_code: props.taxItem.sri_tax_code || '2',
          sri_percentage_code: props.taxItem.sri_percentage_code || '0',
          description: props.taxItem.description,
          percentage: Number(props.taxItem.percentage ?? 0),
          calculation_method:
            props.taxItem.calculation_method === 'SPECIFIC_PER_UNIT'
              ? 'SPECIFIC_PER_UNIT'
              : 'PERCENTAGE',
          base_type: props.taxItem.base_type === 'UNITS' ? 'UNITS' : 'MONETARY',
          unit_amount: Number(props.taxItem.unit_amount ?? 0),
          applies_to_vat_base: Boolean(props.taxItem.applies_to_vat_base),
          receives_prior_tax_base: Boolean(props.taxItem.receives_prior_tax_base),
          calculation_order: Number(props.taxItem.calculation_order ?? 20),
          status: props.taxItem.status,
          is_default: Boolean(props.taxItem.is_default),
          verified: props.taxItem.verified !== false,
        }
      } else {
        formTax.value = {
          code: '',
          type: 'IVA',
          sri_tax_code: '2',
          sri_percentage_code: '',
          description: '',
          percentage: 0,
          calculation_method: 'PERCENTAGE',
          base_type: 'MONETARY',
          unit_amount: 0,
          applies_to_vat_base: false,
          receives_prior_tax_base: true,
          calculation_order: 20,
          status: 'ACTIVO',
          is_default: false,
          verified: true,
        }
      }
    } else if (props.kind === 'document-type') {
      if (props.docTypeItem) {
        formDocType.value = {
          name: props.docTypeItem.name,
          type: props.docTypeItem.type,
          code: props.docTypeItem.code,
          status: props.docTypeItem.status,
        }
      } else {
        formDocType.value = {
          name: '',
          type: 'TODOS',
          code: '',
          status: 'ACTIVO',
        }
      }
    }
  },
  { immediate: true },
)

const reorderHasChanges = computed(() =>
  reorderList.value.some((item, index) => item.id !== reorderInitialIds.value[index]),
)

function moveReorderItem(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= reorderList.value.length) return
  const list = [...reorderList.value]
  const [item] = list.splice(index, 1)
  if (!item) return
  list.splice(target, 0, item)
  reorderList.value = list
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  try {
    if (props.kind === 'module') {
      if (props.isEditing && props.moduleItem?.id) {
        await updateModule(props.moduleItem.id, { ...formModule.value })
        toast.success('Módulo actualizado exitosamente.')
      } else {
        await createModule({
          code: formModule.value.code,
          desc_icon: formModule.value.desc_icon,
          description: formModule.value.description,
          order_index: formModule.value.order_index,
        })
        toast.success('Módulo creado exitosamente.')
      }
    } else if (props.kind === 'submodule') {
      if (!formSubModule.value.moduleId) {
        toast.warning('Debes seleccionar un módulo principal.')
        loading.value = false
        return
      }
      if (props.isEditing && props.subModuleItem?.id) {
        await updateSubModule(props.subModuleItem.id, {
          ...formSubModule.value,
          moduleId: Number(formSubModule.value.moduleId),
        })
        toast.success('Submódulo actualizado exitosamente.')
      } else {
        await createSubModule({
          moduleId: Number(formSubModule.value.moduleId),
          code: formSubModule.value.code,
          desc_icon: formSubModule.value.desc_icon,
          description: formSubModule.value.description,
          url_desc: formSubModule.value.url_desc,
          order_index: formSubModule.value.order_index,
        })
        toast.success('Submódulo creado exitosamente.')
      }
    } else if (props.kind === 'reorder-modules') {
      await reorderModules(reorderList.value.map((i) => i.id))
      toast.success('Orden de módulos actualizado.')
    } else if (props.kind === 'reorder-submodules' && props.moduleItem) {
      await reorderSubModules(
        props.moduleItem.id,
        reorderList.value.map((i) => i.id),
      )
      toast.success('Orden de submódulos actualizado.')
    } else if (props.kind === 'tax') {
      const taxPayload = {
        code: formTax.value.code.trim(),
        type: formTax.value.type.trim().toUpperCase(),
        sri_tax_code: formTax.value.sri_tax_code.trim(),
        sri_percentage_code: formTax.value.sri_percentage_code.trim(),
        description: formTax.value.description.trim(),
        percentage: Number(formTax.value.percentage || 0),
        calculation_method: formTax.value.calculation_method,
        base_type: formTax.value.base_type,
        unit_amount: Number(formTax.value.unit_amount || 0),
        applies_to_vat_base: Boolean(formTax.value.applies_to_vat_base),
        receives_prior_tax_base: Boolean(formTax.value.receives_prior_tax_base),
        calculation_order: Number(formTax.value.calculation_order || 20),
        status: formTax.value.status,
        is_default: Boolean(formTax.value.is_default),
        verified: Boolean(formTax.value.verified),
      }
      if (props.isEditing && props.taxItem?.id) {
        await updateTax(props.taxItem.id, taxPayload)
        toast.success('Impuesto actualizado con éxito.')
      } else {
        await createTax(taxPayload)
        toast.success('Impuesto creado con éxito.')
      }
    } else if (props.kind === 'document-type') {
      if (props.isEditing && props.docTypeItem?.id) {
        await updateDocumentType(props.docTypeItem.id, { ...formDocType.value })
        toast.success('Tipo de documento actualizado con éxito.')
      } else {
        await createDocumentType({ ...formDocType.value })
        toast.success('Tipo de documento creado con éxito.')
      }
    }
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el registro.'
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div id="form-page" class="space-y-6">
    <div class="rounded-xl border border-border-subtle bg-surface p-6">
      <FormHeader
        :badge="headerMeta.badge"
        :title="headerMeta.title"
        :is-read-only="isReadOnly"
        @back="emit('back')"
      />

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-5">
          <!-- MODULE -->
          <template v-if="kind === 'module'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Código del Módulo">
                <Input v-model="formModule.code" readonly class="font-mono uppercase" />
              </FormField>
              <FormField label="Nombre / Descripción" required class="md:col-span-2">
                <Input v-model="formModule.description" placeholder="Ej. Ventas" required />
              </FormField>
            </div>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Icono (Solar)">
                <SearchableSelect v-model="formModule.desc_icon" :options="SUGGESTED_MODULE_ICONS" />
              </FormField>
              <FormField label="Orden en Menú">
                <Input v-model.number="formModule.order_index" type="number" min="0" />
              </FormField>
              <div v-if="isEditing" class="flex items-end pb-2">
                <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                  <input
                    v-model="formModule.enabled"
                    type="checkbox"
                    class="h-4 w-4 rounded border-border-subtle text-primary"
                  />
                  <span>Módulo activo</span>
                </label>
              </div>
            </div>
          </template>

          <!-- SUBMODULE -->
          <template v-else-if="kind === 'submodule'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Módulo Principal" required>
                <SearchableSelect v-model="selectedSubModuleParentValue" :options="moduleOptions" />
              </FormField>
              <FormField label="Código">
                <Input v-model="formSubModule.code" readonly class="font-mono uppercase" />
              </FormField>
              <FormField label="Nombre del Submódulo" required>
                <Input v-model="formSubModule.description" placeholder="Ej. Facturas" required />
              </FormField>
            </div>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Ruta (URL)" required>
                <Input v-model="formSubModule.url_desc" placeholder="/ventas/facturas" required />
              </FormField>
              <FormField label="Icono">
                <SearchableSelect v-model="formSubModule.desc_icon" :options="SUGGESTED_MODULE_ICONS" />
              </FormField>
              <FormField label="Orden">
                <Input v-model.number="formSubModule.order_index" type="number" min="0" />
              </FormField>
            </div>
            <div v-if="isEditing">
              <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                <input
                  v-model="formSubModule.enabled"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Submódulo activo</span>
              </label>
            </div>
          </template>

          <!-- REORDER MODULES / SUBMODULES -->
          <template v-else-if="kind === 'reorder-modules' || kind === 'reorder-submodules'">
            <p class="text-xs text-text-secondary">
              {{
                kind === 'reorder-modules'
                  ? 'Arrastra los elementos o usa los botones para ajustar el orden en el que aparecerán los módulos en el menú.'
                  : 'Arrastra los elementos o usa los botones para ajustar el orden en el que aparecerán los submódulos en el menú.'
              }}
            </p>
            <div v-if="loadingReorder" class="py-6 text-center text-sm text-text-secondary">
              {{ kind === 'reorder-modules' ? 'Cargando módulos...' : 'Cargando submódulos...' }}
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="(item, idx) in reorderList"
                :key="item.id"
                draggable="true"
                class="flex cursor-grab active:cursor-grabbing items-center justify-between rounded-lg border px-3.5 py-2.5 transition-colors select-none"
                :class="[
                  draggedIndex === idx
                    ? 'opacity-50 border-primary/50 bg-surface'
                    : dragOverIndex === idx
                      ? 'border-primary bg-primary/5'
                      : 'border-border-subtle bg-app',
                ]"
                @dragstart="onDragStart(idx, $event)"
                @dragover.prevent="onDragOver(idx)"
                @dragleave="onDragLeave(idx)"
                @drop.prevent="onDrop(idx)"
                @dragend="onDragEnd"
              >
                <div class="flex items-center gap-3">
                  <GripVertical class="h-4 w-4 text-text-secondary" />
                  <span class="font-mono text-xs text-text-secondary">{{ idx + 1 }}.</span>
                  <span class="text-sm font-medium text-text-primary">{{ item.description }}</span>
                  <span class="font-mono text-xs text-text-secondary">{{ item.url_desc || item.code }}</span>
                </div>
                <div class="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    :disabled="idx === 0"
                    @click="moveReorderItem(idx, -1)"
                  >
                    <ArrowUp class="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    :disabled="idx === reorderList.length - 1"
                    @click="moveReorderItem(idx, 1)"
                  >
                    <ArrowDown class="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </template>

          <!-- TAX -->
          <template v-else-if="kind === 'tax'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
              <FormField label="Código Interno" required>
                <Input v-model="formTax.code" class="font-mono uppercase" placeholder="Ej. IVA-15" required />
              </FormField>
              <FormField label="Tipo (IVA, ICE, IRBPNR...)" required>
                <Input v-model="formTax.type" class="uppercase" placeholder="Ej. IVA" required />
              </FormField>
              <FormField label="Código Impuesto SRI" required>
                <Input v-model="formTax.sri_tax_code" class="font-mono" placeholder="Ej. 2, 3 o 5" required />
              </FormField>
              <FormField label="Código % / ICE SRI" required>
                <Input v-model="formTax.sri_percentage_code" class="font-mono" placeholder="Ej. 4, 3051, 5001" required />
              </FormField>
            </div>
            <FormField label="Descripción (se muestra en RIDE)" required>
              <Input v-model="formTax.description" placeholder="Ej. IVA 15%" required />
            </FormField>
            <div class="grid grid-cols-1 gap-4" :class="isEditing ? 'md:grid-cols-5' : 'md:grid-cols-4'">
              <FormField label="Método de Cálculo" required>
                <SearchableSelect v-model="formTax.calculation_method" :options="taxCalculationMethodOptions" :searchable="false" />
              </FormField>
              <FormField label="Tipo de Base (XML/RIDE)" required>
                <SearchableSelect v-model="formTax.base_type" :options="taxBaseTypeOptions" :searchable="false" />
              </FormField>
              <FormField v-if="formTax.calculation_method === 'PERCENTAGE'" label="Tarifa (%)" required>
                <Input v-model.number="formTax.percentage" type="number" step="0.0001" min="0" required />
              </FormField>
              <FormField v-else label="Valor por Unidad ($)" required>
                <Input v-model.number="formTax.unit_amount" type="number" step="0.0001" min="0" required />
              </FormField>
              <FormField label="Orden de Cálculo" required>
                <Input v-model.number="formTax.calculation_order" type="number" min="1" required />
              </FormField>
              <FormField v-if="isEditing" label="Estado">
                <SearchableSelect v-model="formTax.status" :options="statusOptions" :searchable="false" />
              </FormField>
            </div>
            <div class="flex flex-wrap gap-6 pt-1">
              <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                <input
                  v-model="formTax.applies_to_vat_base"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Su valor entra en la base del IVA (ej. ICE)</span>
              </label>
              <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                <input
                  v-model="formTax.receives_prior_tax_base"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Recibe impuestos previos en su base (ej. IVA)</span>
              </label>
              <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                <input
                  v-model="formTax.is_default"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Impuesto por defecto</span>
              </label>
              <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
                <input
                  v-model="formTax.verified"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Verificado contra ficha SRI</span>
              </label>
            </div>
          </template>

          <!-- DOCUMENT TYPE -->
          <template v-else-if="kind === 'document-type'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Código" required>
                <Input v-model="formDocType.code" placeholder="Ej. 05" required />
              </FormField>
              <FormField label="Nombre" required>
                <Input v-model="formDocType.name" placeholder="Ej. Cédula de Identidad" required />
              </FormField>
            </div>
            <div class="grid grid-cols-1 gap-4" :class="isEditing ? 'md:grid-cols-2' : ''">
              <FormField label="Aplica a">
                <SearchableSelect v-model="formDocType.type" :options="docTypeTargetOptions" :searchable="false" />
              </FormField>
              <FormField v-if="isEditing" label="Estado">
                <SearchableSelect v-model="formDocType.status" :options="statusOptions" :searchable="false" />
              </FormField>
            </div>
          </template>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="loading"
          :disabled="(kind === 'reorder-modules' || kind === 'reorder-submodules') && !reorderHasChanges"
          :submit-label="
            kind === 'reorder-modules' || kind === 'reorder-submodules'
              ? 'Guardar Orden'
              : isEditing
                ? 'Guardar Cambios'
                : 'Registrar'
          "
          @cancel="emit('back')"
        />
      </form>
    </div>
  </div>
</template>
