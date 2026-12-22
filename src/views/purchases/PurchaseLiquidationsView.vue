<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
import PurchaseLiquidationForm, {
  type PurchaseLiquidationFormState,
} from './components/PurchaseLiquidationForm.vue'
import PurchaseLiquidationDetail from './components/PurchaseLiquidationDetail.vue'
import ResendVoucherEmailModal from '@/views/sales/components/ResendVoucherEmailModal.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { useAuthStore } from '@/stores/auth.store'
import { matchesPeriodFilter, PERIOD_FILTER_OPTIONS } from '@/lib/services/list-filters'
import { usePagination } from '@/composables/usePagination'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import { todayLocalISO } from '@/utils/local-date'
import { getBranches, type BranchItem } from '@/services/config.service'
import { getEmissionPoints, type EmissionPointItem } from '@/services/emission-points.service'
import { getProviders, type ProviderItem } from '@/services/contacts.service'
import { fetchRideIssuer, printPurchaseLiquidationRide } from '@/utils/sri-ride'
import {
  cancelPurchaseLiquidation,
  checkPurchaseLiquidationSri,
  createPurchaseLiquidation,
  resendPurchaseLiquidationEmail,
  downloadPurchaseLiquidationXml,
  getNextPurchaseLiquidationSequential,
  getPurchaseLiquidationById,
  listPurchaseLiquidations,
  sendPurchaseLiquidationSri,
  type PurchaseLiquidationItem,
} from '@/services/purchase-liquidations.service'

const currentView = ref<'list' | 'form' | 'detail'>('list')
const isReadOnly = ref(false)
const loading = ref(false)
const saving = ref(false)
const busyId = ref<number | null>(null)

const liquidationsList = ref<PurchaseLiquidationItem[]>([])
const providersList = ref<ProviderItem[]>([])
const branches = ref<BranchItem[]>([])
const emissionPoints = ref<EmissionPointItem[]>([])
const selectedLiquidation = ref<PurchaseLiquidationItem | null>(null)

const searchQuery = ref('')
const statusFilter = ref('')
const selectedProviderId = ref<string | number>('')
const nextSequentialPreview = ref('')

const createEmptyForm = (): PurchaseLiquidationFormState => ({
  provider_id: undefined,
  branch_id: branches.value[0]?.id || undefined,
  emission_point: '001',
  issue_date: todayLocalISO(),
  provider_id_type: '05',
  provider_id_number: '',
  provider_name: '',
  provider_address: '',
  provider_email: '',
  provider_phone: '',
  payment_method: '01',
  notes: '',
  details: [
    {
      code: 'LIQ-01',
      description: '',
      quantity: 1,
      unit_price: 0,
      discount: 0,
      tax_rate: 0,
    },
  ],
})

const form = ref<PurchaseLiquidationFormState>(createEmptyForm())

const periodFilter = ref('ALL')

const statusOptions = [
  { value: '', label: 'Estado: Todos' },
  { value: 'AUTHORIZED', label: 'Autorizadas SRI' },
  { value: 'NOT_SENT', label: 'No Enviadas' },
  { value: 'IN_PROCESS', label: 'En Proceso SRI' },
  { value: 'NOT_AUTHORIZED', label: 'No Autorizadas' },
  { value: 'CANCELED', label: 'Anuladas' },
]

const periodOptions = PERIOD_FILTER_OPTIONS

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return liquidationsList.value.filter((l) => {
    if (!matchesPeriodFilter(l.issue_date, periodFilter.value)) return false
    if (statusFilter.value === 'CANCELED' && l.status !== 'CANCELED') return false
    if (statusFilter.value && statusFilter.value !== 'CANCELED' && l.sri_status !== statusFilter.value)
      return false
    if (!q) return true
    return (
      l.liquidation_number.toLowerCase().includes(q) ||
      l.provider_name.toLowerCase().includes(q) ||
      l.provider_id_number.toLowerCase().includes(q)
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

const refreshNextSequential = async () => {
  if (!form.value.branch_id || !form.value.emission_point) return
  try {
    const res = await getNextPurchaseLiquidationSequential(
      form.value.branch_id,
      form.value.emission_point,
    )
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

const onProviderSelected = (val: string | number) => {
  selectedProviderId.value = val
  const id = Number(val)
  const found = providersList.value.find((p) => p.id === id)
  if (!found) return
  form.value.provider_id = found.id
  form.value.provider_id_type = found.tipo_documento || '05'
  form.value.provider_id_number = found.num_document || ''
  form.value.provider_name = found.razon_social || ''
  form.value.provider_address = found.direccion || ''
  form.value.provider_email = found.email || ''
  form.value.provider_phone = found.telefono || ''
}

const openCreateForm = () => {
  isReadOnly.value = false
  form.value = createEmptyForm()
  selectedProviderId.value = ''
  currentView.value = 'form'
  onBranchChange()
}

const openDetailView = async (liq: PurchaseLiquidationItem) => {
  try {
    selectedLiquidation.value = await getPurchaseLiquidationById(liq.id)
    isReadOnly.value = true
    currentView.value = 'detail'
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo cargar el detalle.')
  }
}

const backToList = () => {
  isReadOnly.value = false
  currentView.value = 'list'
  selectedLiquidation.value = null
}

const submitLiquidation = async () => {
  if (isReadOnly.value) return
  if (!form.value.details.length) {
    toastService.warning('Agregue al menos un ítem.')
    return
  }
  saving.value = true
  try {
    await createPurchaseLiquidation({
      ...form.value,
      details: form.value.details.map((d) => ({
        code: d.code,
        description: d.description,
        quantity: Number(d.quantity),
        unit_price: Number(d.unit_price),
        discount: Number(d.discount || 0),
        tax_rate: Number(d.tax_rate || 0),
      })),
    })
    toastService.success('Liquidación de compra emitida correctamente.')
    currentView.value = 'list'
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(
      apiErr?.response?.data?.message || 'Error al emitir la liquidación de compra.',
    )
  } finally {
    saving.value = false
  }
}

const handleSendSri = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    const res = await sendPurchaseLiquidationSri(liq.id)
    if (res.success) toastService.success(res.message || 'Liquidación autorizada en el SRI.')
    else toastService.warning(res.message || 'Liquidación enviada; verifique mensajes SRI.')
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al enviar al SRI.')
  } finally {
    busyId.value = null
  }
}

const handleCheckSri = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    const res = await checkPurchaseLiquidationSri(liq.id)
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

const handlePrintRide = async (liq: PurchaseLiquidationItem) => {
  try {
    const full = liq.details ? liq : await getPurchaseLiquidationById(liq.id)
    const companyId = full.company_id || getActiveCompanyId()
    const issuer = companyId ? await fetchRideIssuer(companyId) : {}
    printPurchaseLiquidationRide(full, issuer)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo generar el RIDE.')
  }
}

const handleDownloadXml = async (liq: PurchaseLiquidationItem) => {
  try {
    await downloadPurchaseLiquidationXml(liq.id, liq.access_key)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo descargar el XML.')
  }
}

const handleCancel = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    await cancelPurchaseLiquidation(liq.id)
    toastService.success(`Liquidación ${liq.liquidation_number} anulada.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo anular la liquidación.')
  } finally {
    busyId.value = null
  }
}

const showResendModal = ref(false)
const resendLoading = ref(false)
const resendTarget = ref<PurchaseLiquidationItem | null>(null)

function openResendEmailModal(liq: PurchaseLiquidationItem) {
  resendTarget.value = liq
  showResendModal.value = true
}

async function handleResendEmail(email: string) {
  if (!resendTarget.value) return
  resendLoading.value = true
  try {
    const res = await resendPurchaseLiquidationEmail(resendTarget.value.id, email)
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

const getMenuItems = (liq: PurchaseLiquidationItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => void openDetailView(liq) },
  {
    label: 'Enviar y Autorizar SRI',
    icon: Send,
    visible: !isAutoSendSri.value && liq.status !== 'CANCELED' && liq.sri_status !== 'AUTHORIZED',
    disabled: busyId.value === liq.id,
    onClick: () => void handleSendSri(liq),
  },
  {
    label: 'Reintentar / consultar autorización',
    icon: RefreshCw,
    visible:
      liq.status !== 'CANCELED' &&
      (liq.sri_status === 'IN_PROCESS' ||
        liq.sri_status === 'NOT_SENT' ||
        liq.sri_status === 'COMMUNICATION_ERROR'),
    disabled: busyId.value === liq.id,
    onClick: () => void handleCheckSri(liq),
  },
  {
    label: 'Reenviar correo',
    icon: Mail,
    visible: liq.sri_status === 'AUTHORIZED' && liq.status !== 'CANCELED',
    onClick: () => openResendEmailModal(liq),
  },
  { label: 'Imprimir RIDE (A4)', icon: Printer, onClick: () => void handlePrintRide(liq) },
  {
    label: 'Descargar XML Firmado',
    icon: FileCode,
    visible: liq.sign_status === 'SIGNED',
    onClick: () => void handleDownloadXml(liq),
  },
  { divider: true, visible: liq.status !== 'CANCELED' },
  {
    label: 'Anular Liquidación',
    icon: XCircle,
    danger: true,
    visible: liq.status !== 'CANCELED',
    disabled: busyId.value === liq.id,
    onClick: () => void handleCancel(liq),
  },
]

const loadData = async () => {
  loading.value = true
  try {
    const companyId = getActiveCompanyId()
    const [liqs, provs, brs, eps] = await Promise.all([
      listPurchaseLiquidations(),
      getProviders(companyId || undefined),
      companyId ? getBranches(companyId) : Promise.resolve([]),
      getEmissionPoints(),
    ])
    liquidationsList.value = liqs || []
    providersList.value = provs || []
    branches.value = Array.isArray(brs)
      ? brs
      : Array.isArray((brs as { data?: BranchItem[] })?.data)
        ? (brs as { data: BranchItem[] }).data
        : []
    emissionPoints.value = eps || []
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(
      apiErr?.response?.data?.message || 'Error al cargar liquidaciones de compra.',
    )
  } finally {
    loading.value = false
  }
}

onMounted(loadData)

const liquidationColumns: DataTableColumn[] = [
  { key: 'liquidation_number', label: 'No. Liquidación' },
  { key: 'issue_date', label: 'Emisión' },
  { key: 'provider_name', label: 'Proveedor' },
  { key: 'subtotal', label: 'Subtotal', align: 'right' },
  { key: 'tax_total', label: 'IVA', align: 'right' },
  { key: 'total', label: 'Total ($)', align: 'right' },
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
            title="Liquidaciones de Compra"
            subtitle="Emisión electrónica de liquidaciones de compra de bienes y prestación de servicios (SRI)"
          >
            <template #actions>
              <Button type="button" variant="primary" @click="openCreateForm">
                <Plus class="h-4 w-4" />
                Nueva Liquidación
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
              placeholder="Buscar por número, proveedor o RUC/CI..."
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
              :columns="liquidationColumns"
              :items="paginatedList"
              :loading="loading"
              empty-title="No hay liquidaciones de compra registradas"
              empty-description="Haz clic en Nueva Liquidación en la parte superior para emitir la primera."
            >
          <template #mobile-card="{ item: liq }">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div class="min-w-0 flex-1">
                <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {{ liq.liquidation_number }}
                </div>
                <div class="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {{ formatDateShort(liq.issue_date) }}
                </div>
              </div>
              <ActionMenu :items="getMenuItems(liq)" />
            </div>

            <div class="mt-3 space-y-2 text-xs">
              <div>
                <div class="font-medium text-[var(--text-primary)]">{{ liq.provider_name }}</div>
                <div class="font-mono text-[var(--text-secondary)]">{{ liq.provider_id_number }}</div>
              </div>

              <div class="grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-app)] p-2.5 font-mono">
                <div>
                  <div class="text-[11px] text-[var(--text-secondary)]">Subtotal</div>
                  <div class="font-medium text-[var(--text-primary)]">
                    {{ formatMoney(Number(liq.subtotal || 0)) }}
                  </div>
                </div>
                <div>
                  <div class="text-[11px] text-[var(--text-secondary)]">IVA</div>
                  <div class="font-medium text-[var(--text-primary)]">
                    {{ formatMoney(Number(liq.tax_total || 0)) }}
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-[11px] text-[var(--text-secondary)]">Total</div>
                  <div class="font-semibold text-[var(--text-primary)]">
                    {{ formatMoney(Number(liq.total || 0)) }}
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between pt-1">
                <span class="font-medium text-[var(--text-secondary)]">Estado SRI</span>
                <StatusPill
                  :status="liq.status === 'CANCELED' ? 'CANCELED' : liq.sri_status"
                  clickable
                  @click="openDetailView(liq)"
                />
              </div>
            </div>
          </template>

          <template #cell-liquidation_number="{ item: liq }">
            <div class="whitespace-nowrap">
              <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {{ liq.liquidation_number }}
              </div>
              <div v-if="liq.access_key" class="font-mono text-[10px] text-[var(--text-secondary)]">
                {{ liq.access_key.slice(0, 18) }}...
              </div>
            </div>
          </template>
          <template #cell-issue_date="{ item: liq }">
            <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
              {{ formatDateShort(liq.issue_date) }}
            </span>
          </template>
          <template #cell-provider_name="{ item: liq }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">{{ liq.provider_name }}</div>
              <div class="font-mono text-xs text-[var(--text-secondary)]">
                {{ liq.provider_id_number }}
              </div>
            </div>
          </template>
          <template #cell-subtotal="{ item: liq }">
            <span class="whitespace-nowrap font-mono text-xs">
              {{ formatMoney(Number(liq.subtotal || 0)) }}
            </span>
          </template>
          <template #cell-tax_total="{ item: liq }">
            <span class="whitespace-nowrap font-mono text-xs">
              {{ formatMoney(Number(liq.tax_total || 0)) }}
            </span>
          </template>
          <template #cell-total="{ item: liq }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(liq.total || 0)) }}
            </span>
          </template>
          <template #cell-sri_status="{ item: liq }">
            <StatusPill
              :status="liq.status === 'CANCELED' ? 'CANCELED' : liq.sri_status"
              clickable
              @click="openDetailView(liq)"
            />
          </template>
          <template #cell-actions="{ item: liq }">
            <ActionMenu :items="getMenuItems(liq)" />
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

    <PurchaseLiquidationForm
      v-else-if="currentView === 'form'"
      :form="form"
      :is-read-only="isReadOnly"
      :saving="saving"
      :selected-provider-id="selectedProviderId"
      :next-sequential-preview="nextSequentialPreview"
      :providers="providersList"
      :branches="branches"
      :emission-points="branchEmissionPoints"
      @close="backToList"
      @submit="submitLiquidation"
      @branch-change="onBranchChange"
      @refresh-sequential="refreshNextSequential"
      @select-provider="onProviderSelected"
    />

    <PurchaseLiquidationDetail
      v-else-if="currentView === 'detail' && selectedLiquidation"
      :liquidation="selectedLiquidation"
      @back="backToList"
      @print-ride="handlePrintRide"
    />

    <ResendVoucherEmailModal
      :open="showResendModal"
      :loading="resendLoading"
      document-label="Liquidación de Compra"
      :document-number="resendTarget?.liquidation_number || ''"
      :initial-email="(resendTarget as any)?.email_recipient || resendTarget?.provider_email || ''"
      @close="showResendModal = false"
      @send="handleResendEmail"
    />
  </div>
</template>
