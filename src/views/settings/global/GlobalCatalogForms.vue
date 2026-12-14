<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import {
  createModule,
  createSubModule,
  getSubModules,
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

// Reorder submodules
const reorderList = ref<SubModuleItem[]>([])
const reorderInitialIds = ref<number[]>([])
const loadingReorder = ref(false)

// Tax form
const formTax = ref({
  code: '',
  percentage: 15,
  description: '',
  status: 'ACTIVO',
  is_default: false,
})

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
          percentage: Number(props.taxItem.percentage),
          description: props.taxItem.description,
          status: props.taxItem.status,
          is_default: Boolean(props.taxItem.is_default),
        }
      } else {
        formTax.value = {
          code: '',
          percentage: 15,
          description: '',
          status: 'ACTIVO',
          is_default: false,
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
    } else if (props.kind === 'reorder-submodules' && props.moduleItem) {
      await reorderSubModules(
        props.moduleItem.id,
        reorderList.value.map((i) => i.id),
      )
      toast.success('Orden de submódulos actualizado.')
    } else if (props.kind === 'tax') {
      if (props.isEditing && props.taxItem?.id) {
        await updateTax(props.taxItem.id, {
          ...formTax.value,
          percentage: Number(formTax.value.percentage),
        })
        toast.success('Impuesto actualizado con éxito.')
      } else {
        await createTax({
          ...formTax.value,
          percentage: Number(formTax.value.percentage),
        })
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
                <Select v-model="formModule.desc_icon" :options="SUGGESTED_MODULE_ICONS" />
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
                <Select v-model="selectedSubModuleParentValue" :options="moduleOptions" />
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
                <Select v-model="formSubModule.desc_icon" :options="SUGGESTED_MODULE_ICONS" />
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

          <!-- REORDER SUBMODULES -->
          <template v-else-if="kind === 'reorder-submodules'">
            <p class="text-xs text-text-secondary">
              Usa los botones para ajustar el orden en el que aparecerán los submódulos en el menú.
            </p>
            <div v-if="loadingReorder" class="py-6 text-center text-sm text-text-secondary">
              Cargando submódulos...
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="(item, idx) in reorderList"
                :key="item.id"
                class="flex items-center justify-between rounded-lg border border-border-subtle bg-app px-3.5 py-2.5"
              >
                <div class="flex items-center gap-3">
                  <GripVertical class="h-4 w-4 text-text-secondary" />
                  <span class="font-mono text-xs text-text-secondary">{{ idx + 1 }}.</span>
                  <span class="text-sm font-medium text-text-primary">{{ item.description }}</span>
                  <span class="font-mono text-xs text-text-secondary">{{ item.url_desc }}</span>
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
            <div class="grid grid-cols-1 gap-4" :class="isEditing ? 'md:grid-cols-3' : 'md:grid-cols-2'">
              <FormField label="Código SRI" required>
                <Input v-model="formTax.code" placeholder="Ej. 4" required />
              </FormField>
              <FormField label="Porcentaje (%)" required>
                <Input v-model.number="formTax.percentage" type="number" step="0.01" required />
              </FormField>
              <FormField v-if="isEditing" label="Estado">
                <Select v-model="formTax.status" :options="statusOptions" />
              </FormField>
            </div>
            <FormField label="Descripción" required>
              <Input v-model="formTax.description" placeholder="Ej. IVA 15%" required />
            </FormField>
            <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
              <input
                v-model="formTax.is_default"
                type="checkbox"
                class="h-4 w-4 rounded border-border-subtle text-primary"
              />
              <span>Impuesto por defecto en facturación</span>
            </label>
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
                <Select v-model="formDocType.type" :options="docTypeTargetOptions" />
              </FormField>
              <FormField v-if="isEditing" label="Estado">
                <Select v-model="formDocType.status" :options="statusOptions" />
              </FormField>
            </div>
          </template>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="loading"
          :disabled="kind === 'reorder-submodules' && !reorderHasChanges"
          :submit-label="
            kind === 'reorder-submodules'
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
