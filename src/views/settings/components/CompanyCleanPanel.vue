<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { AlertTriangle, Eye, ShieldAlert, Trash2 } from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Switch from '@/components/ui/Switch.vue'
import type { CompanyItem } from '@/services/config.service'
import {
  executeCompanyClean,
  getCompanyCleanPlan,
  type CleanPlanResponse,
  type CleanPlanTableItem,
} from '@/services/company-clean.service'
import { toastService as toast } from '@/lib/services/toast'
import CompanyCleanHistoryTab from './CompanyCleanHistoryTab.vue'

const props = defineProps<{
  companies: CompanyItem[]
  fixedCompanyId?: number | null
}>()

const activeSubTab = ref<'config' | 'history'>('config')
const selectedCompanyId = ref<string>(props.fixedCompanyId ? String(props.fixedCompanyId) : '')
const loadingPlan = ref(false)
const executing = ref(false)
const plan = ref<CleanPlanResponse | null>(null)
const keepMap = ref<Record<string, boolean>>({})
const confirmationRuc = ref('')
const confirmSriProduction = ref(false)
const resetSequences = ref(false)
const historyRefreshKey = ref(0)

const effectiveCompanyId = computed(() =>
  props.fixedCompanyId ? props.fixedCompanyId : selectedCompanyId.value ? Number(selectedCompanyId.value) : null,
)

const companyOptions = computed(() => [
  { value: '', label: 'Seleccione una empresa...' },
  ...props.companies.map((c) => ({
    value: String(c.id),
    label: `${c.business_name} (${c.ruc})`,
  })),
])

const groupedTables = computed(() => {
  if (!plan.value) return []
  const map = new Map<string, CleanPlanTableItem[]>()
  for (const t of plan.value.tables) {
    const list = map.get(t.module) || []
    list.push(t)
    map.set(t.module, list)
  }
  return [...map.entries()].map(([module, rows]) => ({
    module,
    rows,
  }))
})

const cleanSummary = computed(() => {
  if (!plan.value) return { tablesToClean: 0, tablesToKeep: 0, rowsToDelete: 0 }
  let tablesToClean = 0
  let tablesToKeep = 0
  let rowsToDelete = 0
  for (const t of plan.value.tables) {
    if (keepMap.value[t.table]) {
      tablesToKeep += 1
    } else {
      tablesToClean += 1
      rowsToDelete += Number(t.rows_before || 0)
    }
  }
  return { tablesToClean, tablesToKeep, rowsToDelete }
})

const requiresSriProdConfirm = computed(
  () =>
    Boolean(plan.value?.company.sri_environment === '2') &&
    Number(plan.value?.authorized_sri_docs_count || 0) > 0,
)

const canExecuteClean = computed(() => {
  if (!plan.value || executing.value || plan.value.has_in_progress) return false
  if (plan.value.cycles.length > 0) return false
  if (confirmationRuc.value.trim() !== plan.value.company.ruc.trim()) return false
  if (requiresSriProdConfirm.value && !confirmSriProduction.value) return false
  if (cleanSummary.value.tablesToClean === 0 && !resetSequences.value) return false
  return true
})

async function loadPlan() {
  if (!effectiveCompanyId.value) {
    toast.warning('Seleccione una empresa para consultar el plan.')
    return
  }
  loadingPlan.value = true
  plan.value = null
  confirmationRuc.value = ''
  confirmSriProduction.value = false
  resetSequences.value = false
  try {
    const res = await getCompanyCleanPlan(effectiveCompanyId.value)
    plan.value = res
    const nextKeep: Record<string, boolean> = {}
    for (const t of res.tables) {
      nextKeep[t.table] = t.keep_by_default
    }
    keepMap.value = nextKeep
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo obtener el plan de limpieza.'
    toast.error(msg)
  } finally {
    loadingPlan.value = false
  }
}

async function handleExecute() {
  if (!plan.value || !canExecuteClean.value) return
  executing.value = true
  try {
    const keepTables = Object.entries(keepMap.value)
      .filter(([, keep]) => keep)
      .map(([table]) => table)

    const result = await executeCompanyClean({
      company_id: plan.value.company.id,
      keep_tables: keepTables,
      confirmation: confirmationRuc.value.trim(),
      confirm_sri_production: requiresSriProdConfirm.value ? confirmSriProduction.value : undefined,
      reset_sequences: resetSequences.value || undefined,
    })

    toast.success(
      `Limpieza ${result.code} completada: ${result.total_rows_deleted} fila(s) eliminada(s) en ${result.total_tables} tabla(s).`,
    )
    historyRefreshKey.value += 1
    activeSubTab.value = 'history'
    await loadPlan()
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al ejecutar la limpieza de empresa.'
    if (status === 409) {
      toast.warning(msg)
      await loadPlan()
    } else {
      toast.error(msg)
    }
    historyRefreshKey.value += 1
  } finally {
    executing.value = false
  }
}

watch(
  () => props.fixedCompanyId,
  (val) => {
    if (val) {
      selectedCompanyId.value = String(val)
      void loadPlan()
    }
  },
)

onMounted(() => {
  if (props.fixedCompanyId) {
    void loadPlan()
  }
})
</script>

<template>
  <div class="space-y-5">
    <!-- Sub-pestañas -->
    <div class="flex flex-wrap items-center gap-2 border-b border-ds-border pb-3">
      <button
        type="button"
        class="rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
        :class="
          activeSubTab === 'config'
            ? 'bg-primary-soft text-primary'
            : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text'
        "
        @click="activeSubTab = 'config'"
      >
        Configuración
      </button>
      <button
        type="button"
        class="rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
        :class="
          activeSubTab === 'history'
            ? 'bg-primary-soft text-primary'
            : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text'
        "
        @click="activeSubTab = 'history'"
      >
        Historial
      </button>
    </div>

    <!-- PESTAÑA CONFIGURACIÓN -->
    <div v-if="activeSubTab === 'config'" class="space-y-5">
      <div class="flex flex-wrap items-end gap-3 rounded-xl border border-ds-border bg-ds-surface p-4">
        <FormField v-if="!fixedCompanyId" label="Empresa a limpiar" class="min-w-[260px] flex-1">
          <Select v-model="selectedCompanyId" :options="companyOptions" />
        </FormField>
        <div v-else class="flex-1 text-sm text-ds-text-secondary">
          Empresa seleccionada:
          <span class="font-semibold text-ds-text">{{ plan?.company.business_name || `#${fixedCompanyId}` }}</span>
        </div>
        <Button :loading="loadingPlan" :disabled="!effectiveCompanyId" @click="loadPlan">
          <Eye class="h-4 w-4" />
          <span>Ver plan</span>
        </Button>
      </div>

      <div v-if="plan" class="space-y-5">
        <!-- Aviso 409 en curso -->
        <div
          v-if="plan.has_in_progress"
          class="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning"
        >
          <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p class="font-semibold">Limpieza en curso</p>
            <p class="text-xs opacity-90">
              Ya existe una ejecución en estado IN_PROGRESS para esta empresa. Espera a que finalice antes de iniciar otra.
            </p>
          </div>
        </div>

        <!-- Aviso de ciclos FK -->
        <div
          v-if="plan.cycles.length > 0"
          class="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger"
        >
          <ShieldAlert class="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p class="font-semibold">Ciclos de claves foráneas detectados</p>
            <p class="text-xs">
              {{ plan.cycles.map((c) => c.join(' → ')).join(' | ') }}
            </p>
          </div>
        </div>

        <!-- Aviso SRI Producción -->
        <div
          v-if="plan.sri_production_warning"
          class="space-y-2 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger"
        >
          <div class="flex items-start gap-2.5">
            <ShieldAlert class="mt-0.5 h-5 w-5 shrink-0" />
            <p class="font-medium">{{ plan.sri_production_warning }}</p>
          </div>
          <label class="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input v-model="confirmSriProduction" type="checkbox" class="h-4 w-4 rounded border-ds-border" />
            <span>Confirmo que comprendo el riesgo de desalinear la numeración autorizada con el SRI en producción.</span>
          </label>
        </div>

        <!-- Resumen -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
            <p class="text-xs text-ds-text-secondary">Tablas que se limpiarán</p>
            <p class="mt-1 text-2xl font-bold text-danger">{{ cleanSummary.tablesToClean }}</p>
          </div>
          <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
            <p class="text-xs text-ds-text-secondary">Tablas conservadas</p>
            <p class="mt-1 text-2xl font-bold text-success">{{ cleanSummary.tablesToKeep }}</p>
          </div>
          <div class="rounded-xl border border-ds-border bg-ds-surface p-4">
            <p class="text-xs text-ds-text-secondary">Filas estimadas a eliminar</p>
            <p class="mt-1 text-2xl font-bold text-ds-text">{{ cleanSummary.rowsToDelete }}</p>
          </div>
        </div>

        <!-- Tablas agrupadas por módulo -->
        <div class="space-y-4">
          <div
            v-for="group in groupedTables"
            :key="group.module"
            class="overflow-hidden rounded-xl border border-ds-border bg-ds-surface"
          >
            <div class="border-b border-ds-border bg-ds-bg px-4 py-2.5">
              <h3 class="text-xs font-bold uppercase tracking-wider text-ds-text">{{ group.module }}</h3>
            </div>
            <div class="divide-y divide-ds-border">
              <div
                v-for="row in group.rows"
                :key="row.table"
                class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-xs font-semibold text-ds-text">{{ row.table }}</span>
                  <Badge v-if="row.keep_by_default" variant="info">Por defecto</Badge>
                  <Badge v-if="!row.has_company_id" variant="neutral">Dependencia FK</Badge>
                </div>
                <div class="flex items-center gap-4">
                  <span class="font-mono text-xs text-ds-text-secondary">
                    {{ row.rows_before }} fila(s)
                  </span>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-ds-text-secondary">Se conserva</span>
                    <Switch v-model="keepMap[row.table]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Opciones adicionales y confirmación por RUC -->
        <div class="space-y-4 rounded-xl border border-danger/30 bg-ds-surface p-5">
          <label
            v-if="plan.company.sri_environment === '1'"
            class="flex cursor-pointer items-center gap-2.5 text-sm text-ds-text"
          >
            <input v-model="resetSequences" type="checkbox" class="h-4 w-4 rounded border-ds-border" />
            <span>Reiniciar correlativos de puntos de emisión a 0 (solo disponible en ambiente de pruebas SRI)</span>
          </label>

          <div class="flex flex-wrap items-end gap-4">
            <FormField
              :label="`Confirmación: escribe exactamente el RUC (${plan.company.ruc})`"
              class="min-w-[260px] flex-1"
              required
            >
              <Input
                v-model="confirmationRuc"
                class="font-mono"
                :placeholder="plan.company.ruc"
                :disabled="executing || plan.has_in_progress"
              />
            </FormField>
            <Button
              variant="danger"
              :loading="executing"
              :disabled="!canExecuteClean"
              @click="handleExecute"
            >
              <Trash2 class="h-4 w-4" />
              <span>Limpiar</span>
            </Button>
          </div>
        </div>
      </div>
    </div>

    <!-- PESTAÑA HISTORIAL -->
    <CompanyCleanHistoryTab
      v-else
      :companies="companies"
      :fixed-company-id="fixedCompanyId"
      :refresh-key="historyRefreshKey"
    />
  </div>
</template>
