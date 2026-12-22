<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, FileCode, Mail, Plus, RefreshCw, Search, Send } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Badge from '@/components/ui/Badge.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import SriResponseModal from '@/components/common/SriResponseModal.vue'
import CreditNoteForm, {
  type CreditNoteDetailRow,
  type CreditNoteFormState,
  type InvoiceSelectOption,
} from './components/CreditNoteForm.vue'
import CreditNoteDetail from './components/CreditNoteDetail.vue'
import ResendVoucherEmailModal from './components/ResendVoucherEmailModal.vue'
import { api } from '@/services/axios'
import { useAuthStore } from '@/stores/auth.store'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { matchesPeriodFilter, PERIOD_FILTER_OPTIONS } from '@/lib/services/list-filters'
import { usePagination } from '@/composables/usePagination'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { DEFAULT_TAX_RATE } from '@/lib/services/tax-calculation'
import { toastService } from '@/lib/services/toast'
import { todayLocalISO } from '@/utils/local-date'
import {
  checkCreditNoteSri,
  createCreditNote,
  downloadCreditNoteXml,
  getNextCreditNoteSequential,
  listCreditNotes,
  resendCreditNoteEmail,
  sendCreditNoteSri,
  type CreditNoteItem,
} from '@/services/credit-notes.service'
import { getEmissionPoints, type EmissionPointItem } from '@/services/emission-points.service'
import { getBranches, type BranchItem } from '@/services/config.service'

interface InvoiceWithDetails extends InvoiceSelectOption {
  branch_id?: number
  emission_point?: string
  customer_id_type?: string
  customer_id_number?: string
  customer_address?: string
  customer_email?: string
  customer_phone?: string
  details?: Array<{
    item_type?: string
    item_id?: number
    warehouse_id?: number
    code?: string
    description: string
    quantity?: number
    unit_price?: number
    discount?: number
    tax_rate?: number
  }>
}

const route = useRoute()
const router = useRouter()

const getActiveBranchId = (): number | undefined => {
  try {
    const raw = localStorage.getItem('selectedBranch')
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: number }
      const id = Number(parsed?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {
    // ignore
  }
  return undefined
}

const currentView = ref<'list' | 'form' | 'detail'>('list')
const isReadOnly = ref(false)
const loading = ref(false)
const saving = ref(false)
const actionLoadingId = ref<number | null>(null)
const autoSendSri = ref(true)

const showSriModal = ref(false)
const sriModalData = ref<{
  documentType: string
  documentNumber: string
  accessKey: string
  result: Record<string, unknown> | null
}>({
  documentType: 'Nota de Crédito',
  documentNumber: '',
  accessKey: '',
  result: null,
})

const creditNotesList = ref<CreditNoteItem[]>([])
const invoicesList = ref<InvoiceWithDetails[]>([])
const branchesList = ref<BranchItem[]>([])
const emissionPointsList = ref<EmissionPointItem[]>([])

const searchTerm = ref('')
const filterBranchId = ref<string>('TODAS')
const statusFilter = ref<'TODOS' | 'AUTHORIZED' | 'PENDING' | 'REJECTED'>('TODOS')
const selectedDetail = ref<CreditNoteItem | null>(null)

const selectedInvoiceId = ref<number | undefined>(undefined)
const selectedInvoice = ref<InvoiceWithDetails | null>(null)
const quickReasonSelect = ref('')
const previewSequential = ref('000000001')

const form = ref<CreditNoteFormState>({
  invoiceId: undefined,
  branchId: null,
  emission_point: '001',
  issue_date: todayLocalISO(),
  modified_document_type: '01',
  modified_document_number: '',
  modified_document_date: '',
  reason: '',
  customer_id_type: '05',
  customer_id_number: '',
  customer_name: '',
  customer_address: '',
  customer_email: '',
  customer_phone: '',
  adjust_inventory: true,
  notes: '',
  details: [],
})

const periodFilter = ref<'ALL' | 'THIS_MONTH' | 'LAST_30' | 'THIS_YEAR'>('ALL')

const creditNoteStatusOptions = [
  { value: 'TODOS', label: 'Estado: Todas' },
  { value: 'AUTHORIZED', label: 'Autorizadas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'REJECTED', label: 'Rechazadas' },
]

const creditNotePeriodOptions = PERIOD_FILTER_OPTIONS

const filteredCreditNotes = computed(() =>
  creditNotesList.value.filter((cn) => {
    if (!matchesPeriodFilter(cn.issue_date, periodFilter.value)) return false
    if (statusFilter.value === 'AUTHORIZED' && cn.sri_status !== 'AUTHORIZED') return false
    if (
      statusFilter.value === 'REJECTED' &&
      cn.sri_status !== 'RETURNED' &&
      cn.sri_status !== 'NOT_AUTHORIZED'
    )
      return false
    if (
      statusFilter.value === 'PENDING' &&
      (cn.sri_status === 'AUTHORIZED' ||
        cn.sri_status === 'RETURNED' ||
        cn.sri_status === 'NOT_AUTHORIZED')
    )
      return false
    if (filterBranchId.value !== 'TODAS' && cn.branch_id !== Number(filterBranchId.value))
      return false
    const q = searchTerm.value.trim().toLowerCase()
    if (!q) return true
    return (
      cn.credit_note_number?.toLowerCase().includes(q) ||
      cn.modified_document_number?.toLowerCase().includes(q) ||
      cn.customer_name?.toLowerCase().includes(q) ||
      cn.customer_id_number?.toLowerCase().includes(q) ||
      cn.reason?.toLowerCase().includes(q)
    )
  }),
)

const { currentPage, pageSize, paginatedItems: paginatedCreditNotes } = usePagination(
  filteredCreditNotes,
  10,
)

const openSriModalForCreditNote = (
  cn: CreditNoteItem,
  customResult?: Record<string, unknown>,
) => {
  sriModalData.value = {
    documentType: 'Nota de Crédito',
    documentNumber: cn.credit_note_number,
    accessKey: cn.access_key || '',
    result: customResult || {
      status: cn.sri_status,
      sri_status: cn.sri_status,
      authorizationNumber: cn.sri_authorization_number,
      sri_authorization_number: cn.sri_authorization_number,
      authorizationDate: cn.sri_authorization_date,
      sri_authorization_date: cn.sri_authorization_date,
      sri_messages: cn.sri_messages,
      sriMessages: cn.sri_messages,
    },
  }
  showSriModal.value = true
}

const fetchNextSequential = async () => {
  if (!form.value.branchId || !form.value.emission_point) return
  try {
    const res = await getNextCreditNoteSequential(form.value.branchId, form.value.emission_point)
    if (res?.sequential) previewSequential.value = res.sequential
    else if (typeof res === 'string') previewSequential.value = res
  } catch {
    // ignore
  }
}

const onBranchChanged = () => {
  const points = emissionPointsList.value.filter(
    (p) =>
      (p as EmissionPointItem & { branch_id?: number }).branch_id === form.value.branchId ||
      p.branch?.id === form.value.branchId,
  )
  if (points.length > 0 && points[0]?.serie) {
    form.value.emission_point = points[0].serie
  }
  void fetchNextSequential()
}

const resetOriginalItems = () => {
  if (!selectedInvoice.value?.details) return
  form.value.details = selectedInvoice.value.details.map(
    (d): CreditNoteDetailRow => ({
      item_type: d.item_type || 'PRODUCT',
      item_id: d.item_id,
      warehouse_id: d.warehouse_id,
      code: d.code,
      description: d.description,
      quantity: Number(d.quantity || 1),
      original_quantity: Number(d.quantity || 1),
      unit_price: Number(d.unit_price || 0),
      discount: Number(d.discount || 0),
      original_discount: Number(d.discount || 0),
      tax_rate: Number(d.tax_rate ?? DEFAULT_TAX_RATE),
    }),
  )
}

const onInvoiceSelected = (invId: string | number) => {
  const id = Number(invId)
  const inv = invoicesList.value.find((i) => i.id === id)
  if (!inv) return

  if (inv.sri_status !== 'AUTHORIZED' || inv.status === 'CANCELED') {
    toastService.warning(
      'Solo se pueden emitir notas de crédito para facturas electrónicas autorizadas por el SRI.',
      'Factura No Autorizada',
    )
    return
  }

  selectedInvoice.value = inv
  selectedInvoiceId.value = inv.id
  form.value.invoiceId = inv.id
  form.value.modified_document_number = inv.invoice_number
  form.value.modified_document_date = inv.issue_date ? String(inv.issue_date).slice(0, 10) : ''
  form.value.branchId = inv.branch_id || form.value.branchId
  if (inv.emission_point) form.value.emission_point = inv.emission_point
  form.value.customer_id_type = inv.customer_id_type || '05'
  form.value.customer_id_number = inv.customer_id_number || ''
  form.value.customer_name = inv.customer_name || ''
  form.value.customer_address = inv.customer_address || ''
  form.value.customer_email = inv.customer_email || ''
  form.value.customer_phone = inv.customer_phone || ''

  resetOriginalItems()
  void fetchNextSequential()
}

const onQuickReasonChange = (val: string) => {
  quickReasonSelect.value = val
  if (val) {
    form.value.reason = val
    if (val.includes('Devolución')) form.value.adjust_inventory = true
  }
}

const removeRow = (index: number) => {
  if (form.value.details.length <= 1) return
  form.value.details.splice(index, 1)
}

const openCreateForm = () => {
  isReadOnly.value = false
  currentView.value = 'form'
  selectedDetail.value = null
  selectedInvoiceId.value = undefined
  selectedInvoice.value = null
  quickReasonSelect.value = ''
  const defaultBranch =
    branchesList.value.find((b) => b.enabled !== false) || branchesList.value[0]
  const defaultBranchId = defaultBranch?.id || null
  const branchPoints = emissionPointsList.value.filter(
    (p) =>
      !defaultBranchId ||
      (p as EmissionPointItem & { branch_id?: number }).branch_id === defaultBranchId ||
      p.branch?.id === defaultBranchId,
  )
  form.value = {
    invoiceId: undefined,
    branchId: defaultBranchId,
    emission_point: branchPoints[0]?.serie || '001',
    issue_date: todayLocalISO(),
    modified_document_type: '01',
    modified_document_number: '',
    modified_document_date: '',
    reason: '',
    customer_id_type: '05',
    customer_id_number: '',
    customer_name: '',
    customer_address: '',
    customer_email: '',
    customer_phone: '',
    adjust_inventory: true,
    notes: '',
    details: [],
  }
  void fetchNextSequential()
}

const openDetailView = (cn: CreditNoteItem) => {
  selectedDetail.value = cn
  isReadOnly.value = true
  currentView.value = 'detail'
}

const backToList = () => {
  isReadOnly.value = false
  currentView.value = 'list'
  selectedDetail.value = null
  if (route.query.invoiceId) {
    void router.replace({ path: '/ventas/notas-credito' })
  }
}

const submitCreditNote = async () => {
  if (isReadOnly.value) return
  if (form.value.details.length === 0) {
    toastService.error('Debe incluir al menos un ítem o concepto en la nota de crédito.')
    return
  }
  if (!form.value.reason.trim()) {
    toastService.error('El motivo de emisión es obligatorio según el SRI.')
    return
  }
  if (!form.value.branchId) {
    toastService.error('Selecciona una sucursal emisora.')
    return
  }

  saving.value = true
  try {
    const payload = {
      invoiceId: form.value.invoiceId,
      branchId: form.value.branchId,
      emission_point: form.value.emission_point,
      issue_date: form.value.issue_date,
      modified_document_type: form.value.modified_document_type,
      modified_document_number: form.value.modified_document_number,
      modified_document_date: form.value.modified_document_date,
      reason: form.value.reason.trim(),
      customer_id_type: form.value.customer_id_type,
      customer_id_number: form.value.customer_id_number,
      customer_name: form.value.customer_name,
      customer_address: form.value.customer_address,
      customer_email: form.value.customer_email,
      customer_phone: form.value.customer_phone,
      adjust_inventory: form.value.adjust_inventory,
      notes: form.value.notes,
      details: form.value.details.map((d) => ({
        item_type: d.item_type,
        item_id: d.item_id,
        warehouse_id: d.warehouse_id,
        code: d.code,
        description: d.description,
        quantity: Number(d.quantity),
        unit_price: Number(d.unit_price),
        discount: Number(d.discount || 0),
        tax_rate: Number(d.tax_rate ?? DEFAULT_TAX_RATE),
      })),
    }

    const created = await createCreditNote(payload)
    await loadData()
    backToList()

    const createdWithSri = created as CreditNoteItem & { sri_result?: Record<string, unknown> }
    if (createdWithSri?.sri_result) {
      openSriModalForCreditNote(created, createdWithSri.sri_result)
    } else {
      toastService.success(
        `Nota de Crédito ${created.credit_note_number} generada con éxito.`,
        'Emisión SRI',
      )
    }
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al emitir la nota de crédito.')
  } finally {
    saving.value = false
  }
}

const handleSendSri = async (cn: CreditNoteItem) => {
  actionLoadingId.value = cn.id
  toastService.info(`Enviando NC ${cn.credit_note_number} al SRI...`, 'SRI Ecuador')
  try {
    const res = await sendCreditNoteSri(cn.id)
    if (res.status === 'AUTHORIZED') {
      toastService.success(`¡NC ${cn.credit_note_number} AUTORIZADA por el SRI!`, 'SRI Ecuador')
    } else if (res.status === 'IN_PROCESS') {
      toastService.warning(
        `NC ${cn.credit_note_number} recibida en proceso de autorización.`,
        'SRI Ecuador',
      )
    } else {
      toastService.error(res.message || 'Inconsistencias devueltas por el SRI.', 'SRI Ecuador')
    }
    await loadData()
    openSriModalForCreditNote(cn, res as unknown as Record<string, unknown>)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al comunicarse con el SRI.')
  } finally {
    actionLoadingId.value = null
  }
}

const handleCheckSri = async (cn: CreditNoteItem) => {
  actionLoadingId.value = cn.id
  try {
    const res = await checkCreditNoteSri(cn.id)
    if (res.status === 'AUTHORIZED') {
      toastService.success(`¡NC ${cn.credit_note_number} AUTORIZADA por el SRI!`, 'SRI Ecuador')
    } else if (res.status === 'IN_PROCESS') {
      toastService.warning(
        `NC ${cn.credit_note_number} sigue en proceso de autorización.`,
        'SRI Ecuador',
      )
    } else {
      toastService.error(res.message || 'El SRI no autorizó la nota de crédito.', 'SRI Ecuador')
    }
    await loadData()
    if (selectedDetail.value?.id === cn.id) {
      selectedDetail.value =
        creditNotesList.value.find((c) => c.id === cn.id) || selectedDetail.value
    }
    openSriModalForCreditNote(cn, res as unknown as Record<string, unknown>)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(
      apiErr?.response?.data?.message || 'No se pudo consultar la autorización en el SRI.',
    )
  } finally {
    actionLoadingId.value = null
  }
}

const handleDownloadXml = async (cn: CreditNoteItem) => {
  try {
    await downloadCreditNoteXml(cn.id, cn.access_key)
    toastService.success(`XML de la NC ${cn.credit_note_number} descargado.`, 'Descarga')
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error descargando el XML.')
  }
}

const showResendModal = ref(false)
const resendLoading = ref(false)
const resendTarget = ref<CreditNoteItem | null>(null)

function openResendEmailModal(cn: CreditNoteItem) {
  resendTarget.value = cn
  showResendModal.value = true
}

async function handleResendEmail(email: string) {
  if (!resendTarget.value) return
  resendLoading.value = true
  try {
    const res = await resendCreditNoteEmail(resendTarget.value.id, email)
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

const getMenuItems = (cn: CreditNoteItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle', icon: Eye, onClick: () => openDetailView(cn) },
  {
    label: 'Enviar y Autorizar SRI',
    icon: Send,
    visible: !isAutoSendSri.value && cn.sri_status !== 'AUTHORIZED' && cn.sri_status !== 'IN_PROCESS',
    disabled: actionLoadingId.value === cn.id,
    onClick: () => void handleSendSri(cn),
  },
  {
    label: 'Reintentar / consultar autorización',
    icon: RefreshCw,
    visible: cn.sri_status === 'IN_PROCESS' || cn.sri_status === 'COMMUNICATION_ERROR',
    disabled: actionLoadingId.value === cn.id,
    onClick: () => void handleCheckSri(cn),
  },
  {
    label: 'Reenviar correo',
    icon: Mail,
    visible: cn.sri_status === 'AUTHORIZED',
    onClick: () => openResendEmailModal(cn),
  },
  {
    label: 'Descargar XML Firmado',
    icon: FileCode,
    visible: cn.sign_status === 'SIGNED',
    onClick: () => void handleDownloadXml(cn),
  },
]

const loadData = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const [cns, invs, brs, points] = await Promise.all([
      listCreditNotes(),
      api
        .get('/sales/invoices')
        .then((r) => r.data)
        .catch(() => []),
      getBranches(companyId).catch(() => []),
      getEmissionPoints(companyId).catch(() => []),
    ])
    creditNotesList.value = Array.isArray(cns) ? cns : []
    invoicesList.value = Array.isArray(invs) ? invs : []
    const branchesData = (brs as { data?: BranchItem[] })?.data || brs || []
    branchesList.value = Array.isArray(branchesData) ? branchesData : []
    emissionPointsList.value = Array.isArray(points) ? points : []

    const activeBranchId = getActiveBranchId()
    if (activeBranchId && branchesList.value.some((b) => b.id === activeBranchId)) {
      filterBranchId.value = String(activeBranchId)
      if (!form.value.branchId) form.value.branchId = activeBranchId
    } else if (branchesList.value.length > 0 && !form.value.branchId) {
      form.value.branchId = branchesList.value[0]?.id || null
    }
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error cargando datos de ventas.')
  } finally {
    loading.value = false
  }
}

const handleQueryInvoice = () => {
  const qInvId = route.query.invoiceId
  if (qInvId) {
    const targetId = Number(qInvId)
    openCreateForm()
    selectedInvoiceId.value = targetId
    onInvoiceSelected(targetId)
  }
}

const handleBranchChanged = () => {
  const activeBranchId = getActiveBranchId()
  filterBranchId.value = activeBranchId ? String(activeBranchId) : 'TODAS'
  void loadData()
}

onMounted(async () => {
  await loadData()
  handleQueryInvoice()
  window.addEventListener('deskounta:branch-changed', handleBranchChanged)
  window.addEventListener('storage', handleBranchChanged)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:branch-changed', handleBranchChanged)
  window.removeEventListener('storage', handleBranchChanged)
})

watch(
  () => route.query.invoiceId,
  () => handleQueryInvoice(),
)

const creditNoteColumns: DataTableColumn[] = [
  { key: 'credit_note_number', label: 'N° Nota de Crédito' },
  { key: 'modified_document_number', label: 'Factura Modificada' },
  { key: 'issue_date', label: 'Fecha', align: 'center' },
  { key: 'customer_name', label: 'Cliente' },
  { key: 'reason', label: 'Motivo SRI' },
  { key: 'adjust_inventory', label: 'Kardex', align: 'center' },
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
            title="Notas de Crédito Electrónicas"
            subtitle="Emisión de notas de crédito electrónicas SRI con reversión automática de inventario"
          >
            <template #actions>
              <Button type="button" variant="primary" @click="openCreateForm">
                <Plus class="h-4 w-4" />
                Nueva Nota de Crédito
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
              v-model="searchTerm"
              placeholder="Buscar nota de crédito, factura modificada, cliente o motivo..."
              class="pl-9"
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="statusFilter"
              :options="creditNoteStatusOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="periodFilter"
              :options="creditNotePeriodOptions"
              placeholder="Período..."
              search-placeholder="Buscar período..."
            />
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="creditNoteColumns"
              :items="paginatedCreditNotes"
              :loading="loading"
              empty-title="No se encontraron notas de crédito"
              empty-description="Haz clic en Nueva Nota de Crédito para emitir la primera."
            >
          <template #mobile-card="{ item: cn }">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div class="min-w-0 flex-1">
                <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {{ cn.credit_note_number }}
                </div>
                <div class="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                  Ref: {{ cn.modified_document_number }} • {{ formatDateShort(cn.issue_date) }}
                </div>
              </div>
              <ActionMenu :items="getMenuItems(cn)" />
            </div>

            <div class="mt-3 space-y-2 text-xs">
              <div>
                <div class="font-medium text-[var(--text-primary)]">{{ cn.customer_name }}</div>
                <div class="font-mono text-[var(--text-secondary)]">{{ cn.customer_id_number }}</div>
              </div>
              <div class="text-[var(--text-secondary)]">{{ cn.reason }}</div>

              <div class="flex items-center justify-between pt-1">
                <Badge :variant="cn.adjust_inventory ? 'info' : 'neutral'">
                  {{ cn.adjust_inventory ? 'Reingresado' : 'Sin Kardex' }}
                </Badge>
                <span class="font-mono font-semibold text-[var(--text-primary)]">
                  {{ formatMoney(Number(cn.total || 0)) }}
                </span>
              </div>

              <div class="flex items-center justify-between pt-1">
                <span class="font-medium text-[var(--text-secondary)]">Estado SRI</span>
                <StatusPill
                  :status="cn.sri_status"
                  clickable
                  @click="openSriModalForCreditNote(cn)"
                />
              </div>
            </div>
          </template>

          <template #cell-credit_note_number="{ item: cn }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ cn.credit_note_number }}
            </span>
          </template>
          <template #cell-modified_document_number="{ item: cn }">
            <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
              {{ cn.modified_document_number }}
            </span>
          </template>
          <template #cell-issue_date="{ item: cn }">
            <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
              {{ formatDateShort(cn.issue_date) }}
            </span>
          </template>
          <template #cell-customer_name="{ item: cn }">
            <div>
              <div class="font-medium text-[var(--text-primary)]">{{ cn.customer_name }}</div>
              <div class="font-mono text-xs text-[var(--text-secondary)]">
                {{ cn.customer_id_number }}
              </div>
            </div>
          </template>
          <template #cell-reason="{ item: cn }">
            <div class="max-w-[220px] truncate text-xs text-[var(--text-secondary)]" :title="cn.reason">
              {{ cn.reason }}
            </div>
          </template>
          <template #cell-adjust_inventory="{ item: cn }">
            <Badge :variant="cn.adjust_inventory ? 'info' : 'neutral'">
              {{ cn.adjust_inventory ? 'Reingresado' : 'Sin Kardex' }}
            </Badge>
          </template>
          <template #cell-total="{ item: cn }">
            <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(cn.total || 0)) }}
            </span>
          </template>
          <template #cell-sri_status="{ item: cn }">
            <StatusPill
              :status="cn.sri_status"
              clickable
              @click="openSriModalForCreditNote(cn)"
            />
          </template>
          <template #cell-actions="{ item: cn }">
            <ActionMenu :items="getMenuItems(cn)" />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="filteredCreditNotes.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredCreditNotes.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <CreditNoteForm
      v-else-if="currentView === 'form'"
      :form="form"
      :is-read-only="isReadOnly"
      :saving="saving"
      :auto-send-sri="autoSendSri"
      :hide-auto-send-toggle="isAutoSendSri"
      :selected-invoice-id="selectedInvoiceId"
      :has-selected-invoice="Boolean(selectedInvoice)"
      :quick-reason-select="quickReasonSelect"
      :preview-sequential="previewSequential"
      :invoices="invoicesList"
      :branches="branchesList"
      :emission-points="emissionPointsList"
      @close="backToList"
      @submit="submitCreditNote"
      @select-invoice="onInvoiceSelected"
      @branch-change="onBranchChanged"
      @refresh-sequential="fetchNextSequential"
      @quick-reason-change="onQuickReasonChange"
      @update:auto-send-sri="autoSendSri = $event"
      @reset-items="resetOriginalItems"
      @remove-row="removeRow"
    />

    <CreditNoteDetail
      v-else-if="currentView === 'detail' && selectedDetail"
      :detail="selectedDetail"
      :action-loading-id="actionLoadingId"
      :hide-send-sri="isAutoSendSri"
      @back="backToList"
      @send-sri="handleSendSri"
      @check-sri="handleCheckSri"
      @download-xml="handleDownloadXml"
    />

    <SriResponseModal
      v-model="showSriModal"
      :document-type="sriModalData.documentType"
      :document-number="sriModalData.documentNumber"
      :access-key="sriModalData.accessKey"
      :result="sriModalData.result"
    />

    <ResendVoucherEmailModal
      :open="showResendModal"
      :loading="resendLoading"
      document-label="Nota de Crédito"
      :document-number="resendTarget?.credit_note_number || ''"
      :initial-email="(resendTarget as any)?.email_recipient || resendTarget?.customer_email || ''"
      @close="showResendModal = false"
      @send="handleResendEmail"
    />
  </div>
</template>
