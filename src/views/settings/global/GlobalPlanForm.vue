<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronDown, ChevronRight, Layers, Search } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createPlan,
  updatePlan,
  type ModuleItem,
  type PlanItem,
  type SubModuleItem,
} from '@/services/config.service'
import { toastService as toast } from '@/lib/services/toast'
import { BILLING_CYCLE_OPTIONS } from './global-settings.types'

const props = defineProps<{
  plan: PlanItem | null
  isReadOnly: boolean
  modules: ModuleItem[]
  subModules: SubModuleItem[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const loading = ref(false)
const moduleSearch = ref('')
const expandedModules = ref<Record<number, boolean>>({})

const form = ref({
  description: '',
  price: '29.99',
  billing_cycle: 'monthly',
  max_users: 5,
  max_branches: 2,
  moduleIds: [] as number[],
  subModuleIds: [] as number[],
})

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Plan SaaS'
  return props.plan?.id ? 'Editar Plan SaaS' : 'Crear Plan SaaS'
})

function getSubModulesForModule(modId: number): SubModuleItem[] {
  return props.subModules.filter(
    (sm) =>
      Number(sm.moduleId) === Number(modId) &&
      sm.enabled !== false &&
      !/[?&]tab=(modules|submodules|subscriptions|taxes|document_types)(&|$)/i.test(sm.url_desc || ''),
  )
}

watch(
  () => [props.plan, props.isReadOnly],
  () => {
    moduleSearch.value = ''
    expandedModules.value = {}
    if (!props.plan) {
      form.value = {
        description: '',
        price: '29.99',
        billing_cycle: 'monthly',
        max_users: 5,
        max_branches: 2,
        moduleIds: [],
        subModuleIds: [],
      }
      return
    }
    form.value = {
      description: props.plan.description || '',
      price: String(props.plan.price ?? '0'),
      billing_cycle: props.plan.billing_cycle || 'monthly',
      max_users: Number(props.plan.max_users ?? 5),
      max_branches: Number(props.plan.max_branches ?? 2),
      moduleIds: Array.isArray(props.plan.moduleIds) ? props.plan.moduleIds.map(Number) : [],
      subModuleIds: Array.isArray(props.plan.subModuleIds) ? props.plan.subModuleIds.map(Number) : [],
    }
  },
  { immediate: true },
)

const activeModules = computed(() => props.modules.filter((m) => m.enabled !== false))

const filteredModules = computed(() => {
  const q = moduleSearch.value.trim().toLowerCase()
  if (!q) return activeModules.value
  return activeModules.value.filter((mod) => {
    if (String(mod.description || '').toLowerCase().includes(q)) return true
    return getSubModulesForModule(mod.id).some((sm) =>
      String(sm.description || '').toLowerCase().includes(q),
    )
  })
})

function isModuleExpanded(modId: number): boolean {
  if (moduleSearch.value.trim().length > 0) return true
  return Boolean(expandedModules.value[modId])
}

function toggleAccordion(modId: number) {
  expandedModules.value = {
    ...expandedModules.value,
    [modId]: !expandedModules.value[modId],
  }
}

function getModuleCounts(modId: number): { selected: number; total: number } {
  const subs = getSubModulesForModule(modId)
  const selected = subs.filter((sm) => form.value.subModuleIds.includes(sm.id)).length
  return { selected, total: subs.length }
}

function toggleModule(modId: number) {
  if (props.isReadOnly) return
  const idx = form.value.moduleIds.indexOf(modId)
  const childIds = getSubModulesForModule(modId).map((sm) => sm.id)
  if (idx >= 0) {
    form.value.moduleIds.splice(idx, 1)
    form.value.subModuleIds = form.value.subModuleIds.filter((id) => !childIds.includes(id))
  } else {
    form.value.moduleIds.push(modId)
    for (const id of childIds) {
      if (!form.value.subModuleIds.includes(id)) form.value.subModuleIds.push(id)
    }
  }
}

function toggleSubModule(subMod: SubModuleItem) {
  if (props.isReadOnly) return
  const idx = form.value.subModuleIds.indexOf(subMod.id)
  if (idx >= 0) {
    form.value.subModuleIds.splice(idx, 1)
  } else {
    form.value.subModuleIds.push(subMod.id)
    if (subMod.moduleId && !form.value.moduleIds.includes(subMod.moduleId)) {
      form.value.moduleIds.push(subMod.moduleId)
    }
  }
}

function toggleAll(checked: boolean) {
  if (props.isReadOnly) return
  if (checked) {
    form.value.moduleIds = activeModules.value.map((m) => m.id)
    const subIds: number[] = []
    for (const m of activeModules.value) {
      for (const sm of getSubModulesForModule(m.id)) {
        subIds.push(sm.id)
      }
    }
    form.value.subModuleIds = subIds
  } else {
    form.value.moduleIds = []
    form.value.subModuleIds = []
  }
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  try {
    const payload = {
      description: form.value.description.trim(),
      price: String(form.value.price),
      billing_cycle: form.value.billing_cycle,
      max_users: Number(form.value.max_users),
      max_branches: Number(form.value.max_branches),
      moduleIds: form.value.moduleIds.map(Number),
      subModuleIds: form.value.subModuleIds.map(Number),
    }
    if (props.plan?.id) {
      await updatePlan(props.plan.id, payload)
      toast.success('Plan SaaS actualizado y sincronizado exitosamente.')
    } else {
      await createPlan(payload)
      toast.success('Plan SaaS registrado exitosamente.')
    }
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el plan SaaS.'
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div id="form-page" class="mx-auto w-full max-w-7xl space-y-6">
    <FormHeader
      badge="MOD-006 • PLANES SAAS"
      :title="headerTitle"
      subtitle="Define los límites operativos y los módulos incluidos en el paquete de suscripción."
      :is-read-only="isReadOnly"
      back-label="Volver al Listado"
      @back="emit('back')"
    />

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0">
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
          <!-- Left Sticky Card: Datos del Plan -->
          <div class="h-fit rounded-xl border border-border-subtle bg-surface p-6 lg:sticky lg:top-6 space-y-4">
            <div>
              <h3 class="text-base font-semibold text-text-primary">Datos del Plan</h3>
              <p class="text-xs text-text-secondary">Configuración básica y límites operativos</p>
            </div>

            <FormField label="Nombre del Plan" required>
              <Input v-model="form.description" placeholder="Ej. Plan Emprendedor" required />
            </FormField>

            <div class="grid grid-cols-2 gap-3">
              <FormField label="Precio ($)" required>
                <Input v-model="form.price" type="number" step="0.01" required />
              </FormField>
              <FormField label="Ciclo de Facturación">
                <SearchableSelect v-model="form.billing_cycle" :options="BILLING_CYCLE_OPTIONS" :searchable="false" />
              </FormField>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <FormField label="Máx. Usuarios" required>
                <Input v-model.number="form.max_users" type="number" min="1" required />
              </FormField>
              <FormField label="Máx. Sucursales" required>
                <Input v-model.number="form.max_branches" type="number" min="1" required />
              </FormField>
            </div>

            <div class="rounded-lg border border-border-subtle bg-app p-3.5">
              <div class="text-xs font-semibold text-text-primary">Resumen de Selección</div>
              <div class="mt-1 text-xs text-text-secondary">
                {{ form.moduleIds.length }} módulos • {{ form.subModuleIds.length }} submódulos activos
              </div>
            </div>
          </div>

          <!-- Right Card: Módulos y Submódulos -->
          <div class="rounded-xl border border-border-subtle bg-surface p-6 space-y-4">
            <div>
              <h3 class="text-base font-semibold text-text-primary">Módulos y Submódulos</h3>
              <p class="text-xs text-text-secondary">
                Selecciona los módulos y submódulos autorizados para este plan
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="relative min-w-56 flex-1">
                <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                <input
                  v-model="moduleSearch"
                  type="text"
                  :disabled="false"
                  placeholder="Filtrar módulos..."
                  class="h-9.5 w-full rounded-lg border border-border-subtle bg-input pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
                />
              </div>

              <div v-if="!isReadOnly" class="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" @click="toggleAll(true)">
                  Marcar todo
                </Button>
                <Button type="button" variant="outline" size="sm" @click="toggleAll(false)">
                  Limpiar
                </Button>
              </div>
            </div>

            <div v-if="filteredModules.length > 0" class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div
                v-for="mod in filteredModules"
                :key="mod.id"
                class="rounded-xl border border-border-subtle bg-app p-4"
              >
                <div
                  class="flex cursor-pointer items-center justify-between gap-2"
                  @click="toggleAccordion(mod.id)"
                >
                  <div class="flex min-w-0 items-center gap-2">
                    <Layers class="h-4 w-4 shrink-0 text-text-secondary" />
                    <span class="truncate text-sm font-semibold text-text-primary">
                      {{ mod.description }}
                    </span>
                  </div>

                  <div class="flex shrink-0 items-center gap-2">
                    <span class="rounded-md bg-surface px-2 py-0.5 text-xs text-text-secondary">
                      {{ getModuleCounts(mod.id).selected }}/{{ getModuleCounts(mod.id).total }}
                    </span>

                    <button
                      type="button"
                      role="switch"
                      :aria-checked="form.moduleIds.includes(mod.id)"
                      :disabled="isReadOnly"
                      class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                      :class="form.moduleIds.includes(mod.id) ? 'bg-primary' : 'bg-border-subtle'"
                      @click.stop="toggleModule(mod.id)"
                    >
                      <span
                        class="inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform"
                        :class="form.moduleIds.includes(mod.id) ? 'translate-x-4.5' : 'translate-x-1'"
                      />
                    </button>

                    <button
                      type="button"
                      class="rounded p-0.5 text-text-secondary hover:text-text-primary"
                      @click.stop="toggleAccordion(mod.id)"
                    >
                      <ChevronDown v-if="isModuleExpanded(mod.id)" class="h-4 w-4" />
                      <ChevronRight v-else class="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div v-if="isModuleExpanded(mod.id)" class="mt-3 border-t border-border-subtle pt-2.5">
                  <div v-if="getSubModulesForModule(mod.id).length > 0" class="space-y-1">
                    <label
                      v-for="sm in getSubModulesForModule(mod.id)"
                      :key="sm.id"
                      class="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-xs hover:bg-surface"
                    >
                      <input
                        type="checkbox"
                        class="sr-only"
                        :checked="form.subModuleIds.includes(sm.id)"
                        :disabled="isReadOnly"
                        @change="toggleSubModule(sm)"
                      />
                      <span
                        class="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
                        :class="
                          form.subModuleIds.includes(sm.id)
                            ? 'border-primary bg-primary text-white'
                            : 'border-border-subtle bg-surface'
                        "
                      >
                        <Check v-if="form.subModuleIds.includes(sm.id)" class="h-3 w-3" />
                      </span>
                      <span class="text-text-primary">{{ sm.description }}</span>
                    </label>
                  </div>
                  <p v-else class="text-xs italic text-text-secondary">
                    Sin submódulos asociados.
                  </p>
                </div>
              </div>
            </div>

            <p v-else class="py-8 text-center text-sm text-text-secondary">
              No se encontraron módulos que coincidan con la búsqueda.
            </p>
          </div>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :loading="loading"
        :submit-label="plan?.id ? 'Guardar Cambios' : 'Crear Plan SaaS'"
        @cancel="emit('back')"
      />
    </form>
  </div>
</template>
