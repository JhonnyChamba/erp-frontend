<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Info, Shield } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import {
  createRole,
  updateRole,
  type ModuleItem,
  type RoleAccessDetail,
  type RoleItem,
  type SubModuleItem,
} from '@/services/config.service'
import { toastService as toast } from '@/lib/services/toast'
import { initialRoleForm, type RoleFormState } from './settings.types'

const props = defineProps<{
  role: RoleItem | null
  isEditing: boolean
  isReadOnly: boolean
  currentCompanyId: number
  companyName: string
  roles: RoleItem[]
  accessibleModules: ModuleItem[]
  getAccessibleSubModules: (modId: number) => SubModuleItem[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const form = ref<RoleFormState>(initialRoleForm(props.currentCompanyId))
const loading = ref(false)
const errorMsg = ref('')

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Rol'
  return props.isEditing
    ? 'Editar Rol (Cabecera y Detalle de Accesos)'
    : 'Registrar Nuevo Rol (Cabecera y Detalle)'
})

function computeNextSequentialCode(items: { id: number; code: string }[], prefix: string): string {
  if (!items || items.length === 0) return `${prefix}001`
  const sorted = [...items].sort((a, b) => (b.id || 0) - (a.id || 0))
  const last = sorted[0]
  const match = String(last?.code || '')
    .trim()
    .match(/^(.*?)(\d+)$/)
  let resolvedPrefix = prefix
  let padLen = 3
  let nextNum = (last?.id || items.length) + 1
  if (match && match[2]) {
    resolvedPrefix = match[1] ?? prefix
    padLen = match[2].length
    nextNum = parseInt(match[2], 10) + 1
  }
  const existingCodes = new Set(items.map((i) => String(i.code || '').toUpperCase()))
  let candidate = `${resolvedPrefix}${String(nextNum).padStart(padLen, '0')}`
  while (existingCodes.has(candidate.toUpperCase())) {
    nextNum++
    candidate = `${resolvedPrefix}${String(nextNum).padStart(padLen, '0')}`
  }
  return candidate
}

watch(
  () => [props.role, props.isEditing, props.isReadOnly, props.currentCompanyId],
  () => {
    errorMsg.value = ''
    const moduleAccess: Record<number, boolean> = {}
    const subModuleAccess: Record<number, boolean> = {}

    if (!props.role) {
      for (const m of props.accessibleModules) {
        moduleAccess[m.id] = false
        for (const sm of props.getAccessibleSubModules(m.id)) {
          subModuleAccess[sm.id] = false
        }
      }
      form.value = {
        ...initialRoleForm(props.currentCompanyId),
        code: computeNextSequentialCode(props.roles, 'ROL-'),
        moduleAccess,
        subModuleAccess,
      }
      return
    }

    const activeModIds = new Set((props.role.moduleIds || []).map(Number))
    const activeSubIds = new Set((props.role.subModuleIds || []).map(Number))

    for (const m of props.accessibleModules) {
      moduleAccess[m.id] = activeModIds.has(Number(m.id))
      for (const sm of props.getAccessibleSubModules(m.id)) {
        subModuleAccess[sm.id] = activeSubIds.has(Number(sm.id))
      }
    }

    form.value = {
      companyId: props.currentCompanyId,
      code: props.role.code || '',
      description: props.role.description || '',
      enabled: props.role.enabled !== false,
      moduleAccess,
      subModuleAccess,
    }
  },
  { immediate: true },
)

function toggleModuleAccess(modId: number, val: boolean) {
  form.value.moduleAccess[modId] = val
  for (const sm of props.getAccessibleSubModules(modId)) {
    form.value.subModuleAccess[sm.id] = val
  }
}

function toggleSubModuleAccess(subMod: SubModuleItem, val: boolean) {
  form.value.subModuleAccess[subMod.id] = val
  if (val && subMod.moduleId) {
    form.value.moduleAccess[subMod.moduleId] = true
  }
}

function setAllRoleAccess(val: boolean) {
  for (const m of props.accessibleModules) {
    form.value.moduleAccess[m.id] = val
    for (const sm of props.getAccessibleSubModules(m.id)) {
      form.value.subModuleAccess[sm.id] = val
    }
  }
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  errorMsg.value = ''
  try {
    const moduleIds = Object.entries(form.value.moduleAccess)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([id]) => Number(id))

    const subModuleIds = Object.entries(form.value.subModuleAccess)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([id]) => Number(id))

    const details: RoleAccessDetail[] = []
    for (const m of props.accessibleModules) {
      details.push({
        moduleId: m.id,
        hasAccess: Boolean(form.value.moduleAccess[m.id]),
      })
      for (const sm of props.getAccessibleSubModules(m.id)) {
        details.push({
          moduleId: m.id,
          subModuleId: sm.id,
          hasAccess: Boolean(form.value.subModuleAccess[sm.id]),
        })
      }
    }

    if (props.isEditing && props.role?.id) {
      await updateRole(props.role.id, {
        companyId: Number(props.currentCompanyId),
        code: form.value.code.trim(),
        description: form.value.description.trim(),
        enabled: form.value.enabled,
        moduleIds,
        subModuleIds,
        details,
      })
    } else {
      await createRole({
        companyId: Number(props.currentCompanyId),
        code: form.value.code.trim(),
        description: form.value.description.trim(),
        moduleIds,
        subModuleIds,
        details,
      })
    }

    toast.success(
      props.isEditing ? 'Rol actualizado correctamente.' : 'Rol creado correctamente.',
    )
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el rol.'
    errorMsg.value = msg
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
        badge="CONFIGURACIÓN • ROLES Y PERMISOS"
        :title="headerTitle"
        :is-read-only="isReadOnly"
        @back="emit('back')"
      />

      <div
        v-if="errorMsg"
        class="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        {{ errorMsg }}
      </div>

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-6">
          <!-- Cabecera del Rol -->
          <div class="space-y-4 rounded-lg border border-border-subtle bg-app p-4">
            <div class="flex items-center justify-between">
              <h4 class="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Shield class="h-4 w-4 text-primary" />
                <span>1. Cabecera del Rol</span>
              </h4>
              <Badge variant="neutral">Empresa: {{ companyName }}</Badge>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Código del Rol (Auto)">
                <Input v-model="form.code" readonly class="font-mono uppercase" />
              </FormField>

              <FormField label="Nombre / Descripción del Rol" required class="md:col-span-2">
                <Input
                  v-model="form.description"
                  placeholder="Ej. Contador General, Vendedor, Administrador de Bodega"
                  required
                />
              </FormField>
            </div>

            <div v-if="isEditing">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.enabled"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Rol activo</span>
              </label>
            </div>
          </div>

          <!-- Detalle del Rol -->
          <div class="space-y-4 border-t border-border-subtle pt-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 class="text-sm font-semibold text-text-primary">
                  2. Detalle del Rol — Módulos y Submódulos
                </h4>
                <p class="text-xs text-text-secondary">
                  Activa o desactiva los módulos y submódulos a los que tendrá acceso este rol.
                </p>
              </div>
              <div v-if="!isReadOnly" class="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" @click="setAllRoleAccess(true)">
                  Marcar todo
                </Button>
                <Button type="button" variant="outline" size="sm" @click="setAllRoleAccess(false)">
                  Limpiar
                </Button>
              </div>
            </div>

            <div
              v-if="accessibleModules.length > 0"
              class="max-h-96 space-y-3 overflow-y-auto pr-1"
            >
              <div
                v-for="mod in accessibleModules"
                :key="mod.id"
                class="rounded-lg border p-3.5 transition-colors"
                :class="
                  form.moduleAccess[mod.id]
                    ? 'border-primary/40 bg-app'
                    : 'border-border-subtle bg-surface opacity-80'
                "
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-text-primary">
                      {{ mod.description }}
                    </span>
                    <Badge variant="neutral">{{ mod.code }}</Badge>
                  </div>
                  <label class="flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      class="h-4 w-4 rounded border-border-subtle text-primary"
                      :checked="Boolean(form.moduleAccess[mod.id])"
                      @change="toggleModuleAccess(mod.id, ($event.target as HTMLInputElement).checked)"
                    />
                    <span :class="form.moduleAccess[mod.id] ? 'text-primary' : 'text-text-secondary'">
                      {{ form.moduleAccess[mod.id] ? 'Activo' : 'Inactivo' }}
                    </span>
                  </label>
                </div>

                <div
                  v-if="getAccessibleSubModules(mod.id).length > 0"
                  class="mt-3 space-y-1.5 border-t border-border-subtle pt-2.5 pl-4"
                >
                  <label
                    v-for="subMod in getAccessibleSubModules(mod.id)"
                    :key="subMod.id"
                    class="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs hover:bg-surface"
                  >
                    <span class="text-text-primary">
                      {{ subMod.description }}
                      <span class="ml-1.5 font-mono text-text-secondary">({{ subMod.url_desc }})</span>
                    </span>
                    <input
                      type="checkbox"
                      class="h-4 w-4 rounded border-border-subtle text-primary"
                      :checked="Boolean(form.subModuleAccess[subMod.id])"
                      @change="toggleSubModuleAccess(subMod, ($event.target as HTMLInputElement).checked)"
                    />
                  </label>
                </div>
                <p v-else class="mt-2 pl-4 text-xs italic text-text-secondary">
                  Sin submódulos asociados.
                </p>
              </div>
            </div>

            <div
              v-else
              class="flex items-center gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning"
            >
              <Info class="h-4 w-4 shrink-0" />
              <span>
                Esta empresa no cuenta con una suscripción activa o módulos contratados para configurar permisos.
              </span>
            </div>
          </div>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="loading"
          :disabled="accessibleModules.length === 0"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar'"
          @cancel="emit('back')"
        />
      </form>
    </div>
  </div>
</template>
