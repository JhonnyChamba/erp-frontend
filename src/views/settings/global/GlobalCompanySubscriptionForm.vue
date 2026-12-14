<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Info, ShieldCheck } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createSubscription,
  getSubscriptions,
  type CompanyItem,
  type ModuleItem,
  type PlanItem,
  type SubModuleItem,
  type SubscriptionItem,
} from '@/services/config.service'
import { toastService as toast } from '@/lib/services/toast'

const props = defineProps<{
  company: CompanyItem
  plans: PlanItem[]
  modules: ModuleItem[]
  subModules: SubModuleItem[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved', companyId: number): void
}>()

const activeTab = ref<'change' | 'history'>('change')
const loadingHistory = ref(false)
const saving = ref(false)
const history = ref<SubscriptionItem[]>([])

const todayStr = new Date().toISOString().slice(0, 10)
const nextYearDate = new Date()
nextYearDate.setFullYear(nextYearDate.getFullYear() + 1)
const nextYearStr = nextYearDate.toISOString().slice(0, 10)

const form = ref({
  planId: props.plans[0]?.id || 1,
  begin_date: todayStr,
  end_date: nextYearStr,
  moduleIds: [] as number[],
  subModuleIds: [] as number[],
})

const planOptions = computed(() =>
  props.plans
    .filter((p) => p.enabled !== false)
    .map((p) => ({
      value: String(p.id),
      label: `${p.description} ($${p.price} / ${p.billing_cycle})`,
    })),
)

const selectedPlanValue = computed({
  get: () => String(form.value.planId),
  set: (val: string | number | null | undefined) => {
    const n = Number(val)
    if (!Number.isNaN(n) && n > 0) {
      form.value.planId = n
      syncPlanModules(n)
    }
  },
})

const selectedPlan = computed(
  () => props.plans.find((p) => Number(p.id) === Number(form.value.planId)) || null,
)

function syncPlanModules(planId: number) {
  const plan = props.plans.find((p) => Number(p.id) === Number(planId))
  if (!plan) return
  form.value.moduleIds = Array.isArray(plan.moduleIds) ? plan.moduleIds.map(Number) : []
  form.value.subModuleIds = Array.isArray(plan.subModuleIds) ? plan.subModuleIds.map(Number) : []
}

function getModuleName(modId: number): string {
  return props.modules.find((m) => Number(m.id) === Number(modId))?.description || `Módulo #${modId}`
}

function getSubModuleName(subId: number): string {
  return (
    props.subModules.find((sm) => Number(sm.id) === Number(subId))?.description ||
    `Submódulo #${subId}`
  )
}

function getPlanSubModulesForModule(plan: PlanItem, modId: number): number[] {
  const planSubIds = new Set((plan.subModuleIds || []).map(Number))
  return props.subModules
    .filter((sm) => Number(sm.moduleId) === Number(modId) && planSubIds.has(Number(sm.id)))
    .map((sm) => sm.id)
}

function getPlanLabel(planId?: number): string {
  if (!planId) return 'Sin Plan'
  const found = props.plans.find((p) => Number(p.id) === Number(planId))
  return found ? `${found.description} ($${found.price})` : `Plan #${planId}`
}

async function loadHistory() {
  loadingHistory.value = true
  try {
    const res = await getSubscriptions(props.company.id, { page: 1, limit: 50 })
    history.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
    const activeSub = history.value.find((s) => s.enabled !== false) || history.value[0]
    const targetPlanId =
      activeSub?.planId ||
      activeSub?.plan?.id ||
      props.plans.find((p) => p.enabled !== false)?.id ||
      props.plans[0]?.id ||
      1
    form.value = {
      planId: targetPlanId,
      begin_date: activeSub?.begin_date ? String(activeSub.begin_date).slice(0, 10) : todayStr,
      end_date: activeSub?.end_date ? String(activeSub.end_date).slice(0, 10) : nextYearStr,
      moduleIds:
        Array.isArray(activeSub?.moduleIds) && activeSub.moduleIds.length > 0
          ? activeSub.moduleIds.map(Number)
          : [],
      subModuleIds:
        Array.isArray(activeSub?.subModuleIds) && activeSub.subModuleIds.length > 0
          ? activeSub.subModuleIds.map(Number)
          : [],
    }
    if (form.value.moduleIds.length === 0) {
      syncPlanModules(targetPlanId)
    }
  } catch {
    history.value = []
  } finally {
    loadingHistory.value = false
  }
}

watch(() => props.company.id, () => {
  activeTab.value = 'change'
  loadHistory()
}, { immediate: true })

async function handleSubmit() {
  if (!form.value.planId) {
    toast.warning('Selecciona un plan de suscripción.')
    return
  }
  saving.value = true
  try {
    await createSubscription({
      companyId: props.company.id,
      planId: Number(form.value.planId),
      begin_date: form.value.begin_date,
      end_date: form.value.end_date,
      moduleIds: form.value.moduleIds.map(Number),
      subModuleIds: form.value.subModuleIds.map(Number),
    })
    toast.success('Suscripción actualizada y sincronizada exitosamente.')
    await loadHistory()
    activeTab.value = 'history'
    emit('saved', props.company.id)
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al cambiar la suscripción.'
    toast.error(msg)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div id="form-page" class="space-y-6">
    <div class="rounded-xl border border-border-subtle bg-surface p-6">
      <FormHeader
        badge="EMPRESAS • SUSCRIPCIÓN"
        title="Gestión de Suscripción de Empresa"
        :subtitle="`${company.business_name || company.trade_name} · RUC: ${company.ruc}`"
        @back="emit('back')"
      />

      <!-- Rectangular Tabs -->
      <div class="mb-6 flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        <button
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
          :class="
            activeTab === 'change'
              ? 'bg-primary text-white'
              : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
          "
          @click="activeTab = 'change'"
        >
          Cambiar / Renovar Suscripción
        </button>
        <button
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
          :class="
            activeTab === 'history'
              ? 'bg-primary text-white'
              : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
          "
          @click="activeTab = 'history'"
        >
          <span>Historial de Suscripciones</span>
          <span
            class="rounded px-1.5 py-0.5 text-xs"
            :class="activeTab === 'history' ? 'bg-white/20 text-white' : 'bg-surface text-text-secondary'"
          >
            {{ history.length }}
          </span>
        </button>
      </div>

      <!-- TAB: CHANGE -->
      <form v-if="activeTab === 'change'" @submit.prevent="handleSubmit" class="space-y-6">
        <div class="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-app px-4 py-3 text-xs text-text-secondary">
          <Info class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Al cambiar o renovar la suscripción, la suscripción anterior se archivará en el histórico
            y los roles de la empresa se sincronizarán con los módulos del plan seleccionado.
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
          <FormField label="Plan SaaS a Asignar" required class="md:col-span-2">
            <SearchableSelect v-model="selectedPlanValue" :options="planOptions" :searchable="false" required />
          </FormField>
          <FormField label="Fecha de Inicio" required>
            <Input v-model="form.begin_date" type="date" required />
          </FormField>
          <FormField label="Fecha de Fin" required>
            <Input v-model="form.end_date" type="date" required />
          </FormField>
        </div>

        <div class="space-y-3 border-t border-border-subtle pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <ShieldCheck class="h-4 w-4 text-primary" />
              <span>Módulos incluidos en {{ selectedPlan?.description || 'Plan SaaS' }}</span>
            </div>
            <Badge v-if="selectedPlan" variant="info">
              {{ (selectedPlan.moduleIds || []).length }} módulo(s) ·
              {{ (selectedPlan.subModuleIds || []).length }} submódulo(s)
            </Badge>
          </div>

          <div
            v-if="selectedPlan && (selectedPlan.moduleIds || []).length > 0"
            class="grid max-h-72 grid-cols-1 gap-3 overflow-y-auto md:grid-cols-2"
          >
            <div
              v-for="mId in selectedPlan.moduleIds || []"
              :key="mId"
              class="rounded-lg border border-border-subtle bg-app p-3.5"
            >
              <div class="mb-2 text-xs font-semibold text-text-primary">{{ getModuleName(mId) }}</div>
              <div class="flex flex-wrap gap-1.5">
                <Badge
                  v-for="smId in getPlanSubModulesForModule(selectedPlan, mId)"
                  :key="smId"
                  variant="neutral"
                >
                  {{ getSubModuleName(smId) }}
                </Badge>
              </div>
            </div>
          </div>
          <p v-else class="text-xs italic text-text-secondary">
            El plan seleccionado no tiene módulos asignados.
          </p>
        </div>

        <FormActions
          :is-read-only="false"
          :loading="saving"
          submit-label="Asignar / Renovar Suscripción"
          @cancel="emit('back')"
        />
      </form>

      <!-- TAB: HISTORY -->
      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
              <th class="px-3 py-3">#</th>
              <th class="px-3 py-3">Plan</th>
              <th class="px-3 py-3">Inicio</th>
              <th class="px-3 py-3">Fin</th>
              <th class="px-3 py-3">Módulos</th>
              <th class="px-3 py-3">Estado</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border-subtle">
            <tr v-for="sub in history" :key="sub.id" class="hover:bg-app/60">
              <td class="px-3 py-3 text-text-secondary">{{ sub.id }}</td>
              <td class="px-3 py-3 font-medium text-text-primary">{{ getPlanLabel(sub.planId) }}</td>
              <td class="px-3 py-3 text-text-secondary">{{ String(sub.begin_date || '').slice(0, 10) }}</td>
              <td class="px-3 py-3 text-text-secondary">{{ String(sub.end_date || '').slice(0, 10) }}</td>
              <td class="px-3 py-3 text-xs text-text-secondary">
                {{ (sub.moduleIds || []).length }} módulos · {{ (sub.subModuleIds || []).length }} submódulos
              </td>
              <td class="px-3 py-3">
                <Badge :variant="sub.enabled !== false ? 'success' : 'neutral'">
                  {{ sub.enabled !== false ? 'Vigente' : 'Histórica' }}
                </Badge>
              </td>
            </tr>
            <tr v-if="!loadingHistory && history.length === 0">
              <td colspan="6" class="px-3 py-10 text-center text-sm text-text-secondary">
                No hay historial de suscripciones para esta empresa.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
