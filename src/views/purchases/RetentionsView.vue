<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, FileCode, Mail, Plus, Printer, RefreshCw, Search, Send, XCircle } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import RetentionForm, { type RetentionFormState } from './components/RetentionForm.vue'
import RetentionDetail from './components/RetentionDetail.vue'
import ResendVoucherEmailModal from '@/views/sales/components/ResendVoucherEmailModal.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { useAuthStore } from '@/stores/auth.store'
import { matchesPeriodFilter, PERIOD_FILTER_OPTIONS } from '@/lib/services/list-filters'
import { usePagination } from '@/composables/usePagination'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { roundMoney } from '@/lib/services/tax-calculation'
import { toastService } from '@/lib/services/toast'
import { todayLocalISO } from '@/utils/local-date'
import { getBranches, type BranchItem } from '@/services/config.service'
import { getEmissionPoints, type EmissionPointItem } from '@/services/emission-points.service'
import { getPurchaseById, getPurchases, type PurchaseItem } from '@/services/purchases.service'
import { fetchRideIssuer, printRetentionRide } from '@/utils/sri-ride'
import {
  cancelRetention,
  checkRetentionSri,
  createRetention,
  resendRetentionEmail,
  downloadRetentionXml,
  getNextRetentionSequential,
  getRetentionById,
  listRetentions,
  sendRetentionSri,
  type RetentionItem,
} from '@/services/retentions.service'

const route = useRoute()
const router = useRouter()

const currentView = ref<'list' | 'form' | 'detail'>('list')
const isReadOnly = ref(false)
const loading = ref(false)
const saving = ref(false)
const busyId = ref<number | null>(null)

const retentionsList = ref<RetentionItem[]>([])
const purchasesList = ref<PurchaseItem[]>([])
const branches = ref<BranchItem[]>([])
const emissionPoints = ref<EmissionPointItem[]>([])
const selectedRetention = ref<RetentionItem | null>(null)

const searchQuery = ref('')
const statusFilter = ref('')
const periodFilter = ref('ALL')

const statusOptions = [
  { value: '', label: 'Estado: Todos' },
  { value: 'AUTHORIZED', label: 'Autorizadas SRI' },
  { value: 'NOT_SENT', label: 'No Enviadas' },
  { value: 'IN_PROCESS', label: 'En Proceso SRI' },
  { value: 'NOT_AUTHORIZED', label: 'No Autorizadas / Error' },
  { value: 'CANCELED', label: 'Anuladas' },
]

const periodOptions = PERIOD_FILTER_OPTIONS
const selectedPurchaseId = ref<string | number>('')
const nextSequentialPreview = ref('')

const getDefaultFiscalPeriod = (isoDate: string) => {
  const parts = (isoDate || todayLocalISO()).split('-')
  return parts.length >= 2 ? `${parts[1]}/${parts[0]}` : ''
}

const createEmptyForm = (): RetentionFormState => {
  const today = todayLocalISO()
  return {
    purchase_id: undefined,
    branch_id: branches.value[0]?.id || undefined,
    emission_point: '001',
    issue_date: today,
    fiscal_period: getDefaultFiscalPeriod(today),
    subject_id_type: '04',
    subject_id_number: '',
    subject_name: '',
    subject_address: '',
    subject_email: '',
    subject_phone: '',
    support_doc_type: '01',
    support_doc_number: '',
    support_doc_date: today,
    notes: '',
    details: [
      {
        tax_code: '1',
        retention_code: '312',
        description: 'Transferencia bienes muebles',
        tax_base: 0,
        retention_percentage: 1.75,
      },
    ],
  }
}

const form = ref<RetentionFormState>(createEmptyForm())

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return retentionsList.value.filter((r) => {
    if (!matchesPeriodFilter(r.issue_date, periodFilter.value)) return false
    if (statusFilter.value === 'CANCELED' && r.status !== 'CANCELED') return false
    if (statusFilter.value && statusFilter.value !== 'CANCELED' && r.sri_status !== statusFilter.value)
      return false
    if (!q) return true
    return (
      r.retention_number.toLowerCase().includes(q) ||
      r.subject_name.toLowerCase().includes(q) ||
      r.subject_id_number.toLowerCase().includes(q) ||
      r.support_doc_number.toLowerCase().includes(q)
    )
  })
})

const { currentPage, pageSize, paginatedItems: paginatedList } = usePagination(filteredList, 10)

const branchEmissionPoints = computed(() => {
  const filtered = emissionPoints.value.filter(
    (ep) => !form.value.branch_id || ep.branch?.id === form.value.branch_id,
  )
  return filtered.length > 0 ? filtered : emissionPoints.value
})

const syncFiscalPeriod = () => {
  form.value.fiscal_period = getDefaultFiscalPeriod(form.value.issue_date)
}

const refreshNextSequential = async () => {
  if (!form.value.branch_id || !form.value.emission_point) return
  try {
    const res = await getNextRetentionSequential(form.value.branch_id, form.value.emission_point)
    nextSequentialPreview.value = res?.next_number || res?.sequential || ''
  } catch {
    nextSequentialPreview.value = ''
  }
}

const onBranchChange = () => {
  const firstEp = branchEmissionPoints.value[0]
  if (firstEp) form.value.emission_point = firstEp.serie
  void refreshNextSequential()
}

const applyPurchaseToForm = (p: PurchaseItem) => {
  form.value.purchase_id = p.id
  form.value.subject_id_type = p.provider_id_type || '04'
  form.value.subject_id_number = p.provider_id_number || ''
  form.value.subject_name = p.provider_name || ''
  form.value.subject_address = p.provider_address || ''
  form.value.subject_email = p.provider_email || ''
  form.value.subject_phone = p.provider_phone || ''
  form.value.support_doc_type = '01'
  form.value.support_doc_number =
    p.invoice_number || `${p.establishment}-${p.emission_point}-${p.sequential}`
  form.value.support_doc_date = (p.issue_date || todayLocalISO()).slice(0, 10)
  if (p.branch_id) form.value.branch_id = p.branch_id

  const baseRenta = roundMoney(Number(p.subtotal_zero_tax || 0) + Number(p.subtotal_taxed || 0))
  const baseIva = roundMoney(Number(p.tax_value || 0))
  const rows: RetentionFormState['details'] = [
    {
      tax_code: '1',
      retention_code: '312',
      description: 'Transferencia bienes muebles',
      tax_base: baseRenta > 0 ? baseRenta : Number(p.total || 0),
      retention_percentage: 1.75,
    },
  ]
  if (baseIva > 0) {
    rows.push({
      tax_code: '2',
      retention_code: '725',
      description: 'Retención IVA 30%',
      tax_base: baseIva,
      retention_percentage: 30,
    })
  }
  form.value.details = rows
}

const onPurchaseSelected = (val: string | number) => {
  selectedPurchaseId.value = val
  const id = Number(val)
  const found = purchasesList.value.find((p) => p.id === id)
  if (found) applyPurchaseToForm(found)
}

const openCreateForm = async (purchaseId?: number) => {
  isReadOnly.value = false
  form.value = createEmptyForm()
  selectedPurchaseId.value = ''
  currentView.value = 'form'
  onBranchChange()
  if (purchaseId) {
    selectedPurchaseId.value = purchaseId
    const found = purchasesList.value.find((p) => p.id === purchaseId)
    if (found) {
      applyPurchaseToForm(found)
    } else {
      try {
        const p = await getPurchaseById(purchaseId)
        applyPurchaseToForm(p)
      } catch {
        toastService.warning('No se pudo cargar la compra seleccionada.')
      }
    }
  }
}

const openDetailView = async (ret: RetentionItem) => {
  try {
    selectedRetention.value = await getRetentionById(ret.id)
    isReadOnly.value = true
    currentView.value = 'detail'
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(
      apiErr?.response?.data?.message || 'No se pudo cargar el detalle de la retención.',
    )
  }
}

const backToList = () => {
  isReadOnly.value = false
  currentView.value = 'list'
  selectedRetention.value = null
  if (route.query.purchaseId) {
    void router.replace({ path: '/compras/retenciones' })
  }
}

const submitRetention = async () => {
  if (isReadOnly.value) return
  if (!form.value.details.length) {
    toastService.warning('Agregue al menos una línea de retención.')
    return
  }
  saving.value = true
  try {
    await createRetention({
      ...form.value,
      details: form.value.details.map((d) => ({
        tax_code: d.tax_code,
        retention_code: d.retention_code,
        description: d.description,
        tax_base: Number(d.tax_base),
        retention_percentage: Number(d.retention_percentage),
      })),
    })
    toastService.success('Comprobante de retención emitido correctamente.')
    currentView.value = 'list'
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al emitir la retención.')
  } finally {
    saving.value = false
  }
}

const handleSendSri = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    const res = await sendRetentionSri(ret.id)
    if (res.success) toastService.success(res.message || 'Retención autorizada en el SRI.')
    else toastService.warning(res.message || 'Retención enviada; verifique mensajes SRI.')
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al enviar al SRI.')
  } finally {
    busyId.value = null
  }
}

const handleCheckSri = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    const res = await checkRetentionSri(ret.id)
    if (res.success) toastService.success(res.message)
    else toastService.warning(res.message)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al consultar en el SRI.')
  } finally {
    busyId.value = null
  }
}

const handlePrintRide = async (ret: RetentionItem) => {
  try {
    const full = ret.details ? ret : await getRetentionById(ret.id)
    const companyId = full.company_id || getActiveCompanyId()
    const issuer = companyId ? await fetchRideIssuer(companyId) : {}
    printRetentionRide(full, issuer)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo generar el RIDE.')
  }
}

const handleDownloadXml = async (ret: RetentionItem) => {
  try {
    await downloadRetentionXml(ret.id, ret.access_key)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo descargar el XML.')
  }
}

const handleCancel = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    await cancelRetention(ret.id)
    toastService.success(`Retención ${ret.retention_number} anulada.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo anular la retención.')
  } finally {
    busyId.value = null
  }
}

const showResendModal = ref(false)
const resendLoading = ref(false)
const resendTarget = ref<RetentionItem | null>(null)

function openResendEmailModal(ret: RetentionItem) {
  resendTarget.value = ret
  showResendModal.value = true
}

async function handleResendEmail(email: string) {
  if (!resendTarget.value) return
  resendLoading.value = true
  try {
    const res = await resendRetentionEmail(resendTarget.value.id, email)
    if (res.status === 'SENT') {
      toastService.success(res.message)
      showResendModal.value = false
      await loadData()
    } else if (res.status === 'SKIPPED') {
      toastService.warning(res.message)
    } else {
      toastService.error(res.message)
    }
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo reenviar el correo.')
  } finally {
    resendLoading.value = false
  }
}

const authStore = useAuthStore()
const isAutoSendSri = computed(() => Boolean(authStore.accessInfo?.auto_send_sri))

const getMenuItems = (ret: RetentionItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => void openDetailView(ret) },
  {
    label: 'Enviar y Autorizar SRI',
    icon: Send,
    visible: !isAutoSendSri.value && ret.status !== 'CANCELED' && ret.sri_status !== 'AUTHORIZED',
    disabled: busyId.value === ret.id,
    onClick: () => void handleSendSri(ret),
  },
  {
    label: 'Reintentar / consultar autorización',
    icon: RefreshCw,
    visible:
      ret.status !== 'CANCELED' &&
      (ret.sri_status === 'IN_PROCESS' ||
        ret.sri_status === 'NOT_SENT' ||
        ret.sri_status === 'COMMUNICATION_ERROR'),
    disabled: busyId.value === ret.id,
    onClick: () => void handleCheckSri(ret),
  },
  {
    label: 'Reenviar correo',
    icon: Mail,
    visible: ret.sri_status === 'AUTHORIZED' && ret.status !== 'CANCELED',
    onClick: () => openResendEmailModal(ret),
  },
  { label: 'Imprimir RIDE (A4)', icon: Printer, onClick: () => void handlePrintRide(ret) },
  {
    label: 'Descargar XML Firmado',
    icon: FileCode,
    visible: ret.sign_status === 'SIGNED',
    onClick: () => void handleDownloadXml(ret),
  },
  { divider: true, visible: ret.status !== 'CANCELED' },
  {
    label: 'Anular Retención',
    icon: XCircle,
    danger: true,
    visible: ret.status !== 'CANCELED',
    disabled: busyId.value === ret.id,
    onClick: () => void handleCancel(ret),
  },
]

const loadData = async () => {
  loading.value = true
  try {
    const companyId = getActiveCompanyId()
    const [rets, pur, brs, eps] = await Promise.all([
      listRetentions(),
      getPurchases(companyId || undefined),
      companyId ? getBranches(companyId) : Promise.resolve([]),
      getEmissionPoints(),
    ])
    retentionsList.value = rets || []
    purchasesList.value = pur || []
    branches.value = Array.isArray(brs)
      ? brs
      : Array.isArray((brs as { data?: BranchItem[] })?.data)
        ? (brs as { data: BranchItem[] }).data
        : []
    emissionPoints.value = eps || []
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al cargar retenciones.')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadData()
  const qPurchaseId = Number(route.query.purchaseId)
  if (qPurchaseId > 0) {
    await openCreateForm(qPurchaseId)
  }
})

const retentionColumns: DataTableColumn[] = [
  { key: 'retention_number', label: 'No. Retención' },
  { key: 'issue_date', label: 'Emisión / Período' },
  { key: 'subject_name', label: 'Sujeto Retenido' },
  { key: 'support_doc_number', label: 'Doc. Sustento' },
  { key: 'total_retained', label: 'Total Retenido', align: 'right' },
  { key: 'sri_status', label: 'Estado SRI', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="currentView === 'list'">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Comprobantes de Retención"
            subtitle="Emisión electrónica de retenciones en la fuente de Impuesto a la Renta e IVA (SRI)"
          >
            <template #actions>
              <Button type="button" variant="primary" @click="openCreateForm()">
                <Plus class="h-4 w-4" />
                Nueva Retención
              </Button>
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
              placeholder="Buscar por número, proveedor, RUC o doc. sustento..."
              class="pl-9"
            />
          </div>

          <div class="w-full sm:w-48">
            <SearchableSelect
              v-model="statusFilter"
              :options="statusOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="periodFilter"
              :options="periodOptions"
              placeholder="Período..."
              search-placeholder="Buscar período..."
            />
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="retentionColumns"
              :items="paginatedList"
              :loading="loading"
              empty-title="No hay comprobantes de retención emitidos"
              empty-description="Haz clic en Nueva Retención en la parte superior para emitir el primero."
            >
          <template #mobile-card="{ item: ret }">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div class="min-w-0 flex-1">
                <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {{ ret.retention_number }}
                </div>
                <div class="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                  {{ formatDateShort(ret.issue_date) }} • Período {{ ret.fiscal_period }}
                </div>
              </div>
              <ActionMenu :items="getMenuItems(ret)" />
            </div>

            <div class="mt-3 space-y-2 text-xs">
              <div>
                <div class="font-medium text-[var(--text-primary)]">{{ ret.subject_name }}</div>
                <div class="font-mono text-[var(--text-secondary)]">{{ ret.subject_id_number }}</div>
              </div>

              <div class="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Doc. Sustento</span>
                <span class="font-mono text-[var(--text-primary)]">{{ ret.support_doc_number }}</span>
              </div>

              <div class="flex items-center justify-between pt-1">
                <StatusPill
                  :status="ret.status === 'CANCELED' ? 'CANCELED' : ret.sri_status"
                  clickable
                  @click="openDetailView(ret)"
                />
                <span class="font-mono font-semibold text-[var(--text-primary)]">
                  {{ formatMoney(Number(ret.total_retained || 0)) }}
                </span>
              </div>
            </div>
          </template>

          <template #cell-retention_number="{ item: ret }">
            <div class="whitespace-nowrap">
              <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {{ ret.retention_number }}
              </div>
              <div v-if="ret.access_key" class="font-mono text-[10px] text-[var(--text-secondary)]">
                {{ ret.access_key.slice(0, 18) }}...
              </div>
            </div>
          </template>
          <template #cell-issue_date="{ item: ret }">
            <div class="whitespace-nowrap">
              <div class="font-mono text-xs text-[var(--text-primary)]">
                {{ formatDateShort(ret.issue_date) }}
              </div>
              <div class="font-mono text-[11px] text-[var(--text-secondary)]">
                Período: {{ ret.fiscal_period }}
              </div>
            </div>
          </template>
          <template #cell-subject_name="{ item: ret }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">{{ ret.subject_name }}</div>
              <div class="font-mono text-xs text-[var(--text-secondary)]">
                {{ ret.subject_id_number }}
              </div>
            </div>
          </template>
          <template #cell-support_doc_number="{ item: ret }">
            <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
              {{ ret.support_doc_number }}
            </span>
          </template>
          <template #cell-total_retained="{ item: ret }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(ret.total_retained || 0)) }}
            </span>
          </template>
          <template #cell-sri_status="{ item: ret }">
            <StatusPill
              :status="ret.status === 'CANCELED' ? 'CANCELED' : ret.sri_status"
              clickable
              @click="openDetailView(ret)"
            />
          </template>
          <template #cell-actions="{ item: ret }">
            <ActionMenu :items="getMenuItems(ret)" />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="filteredList.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredList.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <RetentionForm
      v-else-if="currentView === 'form'"
      :form="form"
      :is-read-only="isReadOnly"
      :saving="saving"
      :selected-purchase-id="selectedPurchaseId"
      :next-sequential-preview="nextSequentialPreview"
      :purchases="purchasesList"
      :branches="branches"
      :emission-points="branchEmissionPoints"
      @close="backToList"
      @submit="submitRetention"
      @branch-change="onBranchChange"
      @refresh-sequential="refreshNextSequential"
      @sync-fiscal-period="syncFiscalPeriod"
      @select-purchase="onPurchaseSelected"
    />

    <RetentionDetail
      v-else-if="currentView === 'detail' && selectedRetention"
      :retention="selectedRetention"
      @back="backToList"
      @print-ride="handlePrintRide"
    />

    <ResendVoucherEmailModal
      :open="showResendModal"
      :loading="resendLoading"
      document-label="Retención"
      :document-number="resendTarget?.retention_number || ''"
      :initial-email="(resendTarget as any)?.email_recipient || resendTarget?.subject_email || ''"
      @close="showResendModal = false"
      @send="handleResendEmail"
    />
  </div>
</template>
