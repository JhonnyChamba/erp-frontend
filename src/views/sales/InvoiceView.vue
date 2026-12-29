<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Calculator,
  Eye,
  FileCode,
  FileX,
  Mail,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Signature,
  XCircle,
} from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import SriResponseModal from '@/components/common/SriResponseModal.vue'
import InvoiceForm from './components/InvoiceForm.vue'
import ResendVoucherEmailModal from './components/ResendVoucherEmailModal.vue'
import InvoiceQuickCustomerModal, {
  type QuickCustomerFormState,
} from './components/InvoiceQuickCustomerModal.vue'
import InvoiceDailyCashModal from './components/InvoiceDailyCashModal.vue'
import { useAuthStore } from '@/stores/auth.store'
import { getActiveBranchId, getActiveCompanyId } from '@/lib/services/company-context'
import { matchesPeriodFilter, PERIOD_FILTER_OPTIONS } from '@/lib/services/list-filters'
import { usePagination } from '@/composables/usePagination'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import { applyCatalogTaxesToInvoiceRow } from '@/lib/services/invoice-line-taxes'
import { calculateDynamicInvoiceLine } from '@/lib/services/tax-calculation'
import { todayLocalISO, toLocalISODate } from '@/utils/local-date'
import { fetchRideIssuer, printRideDoc } from '@/utils/sri-ride'
import {
  cancelInvoice,
  checkInvoiceSri,
  createInvoice,
  getInvoiceXml,
  getInvoices,
  sendInvoiceToSri,
  signInvoice,
  type CreateInvoicePayload,
  type InvoiceItem,
} from '@/services/invoices.service'
import {
  getInventoryItems,
  getInventoryServices,
  getInventorySubcontracts,
  getInventoryWarehouses,
  type InventoryArticle,
  type InventoryServiceItem,
  type InventorySubcontractItem,
  type InventoryWarehouse,
} from '@/services/inventory.service'
import { createCustomer, getCustomers, type CustomerItem } from '@/services/contacts.service'
import { getBranches, type BranchItem } from '@/services/config.service'
import {
  getEmissionPoints,
  getNextSequential,
  type EmissionPointItem,
} from '@/services/emission-points.service'
import { getDocumentTypes, type DocumentTypeItem } from '@/services/document-types.service'
import { getTaxes, resolveDefaultVatTax, type TaxItem } from '@/services/taxes.service'
import {
  createInitialInvoiceForm,
  createInvoiceDetailRow,
  type DailyCashSummary,
  type InvoiceDetailRowForm,
  type InvoiceDetailTab,
  type InvoiceFormState,
} from './invoice.types'

const router = useRouter()
const authStore = useAuthStore()
const isAutoSendSri = computed(() => Boolean(authStore.accessInfo?.auto_send_sri))

const loading = ref(false)
const saving = ref(false)
const showCreateModal = ref(false)
const isReadOnly = ref(false)
const viewingInvoice = ref<InvoiceItem | null>(null)

const invoices = ref<InvoiceItem[]>([])
const customersList = ref<CustomerItem[]>([])
const branchesList = ref<BranchItem[]>([])
const emissionPointsList = ref<EmissionPointItem[]>([])
const warehousesList = ref<InventoryWarehouse[]>([])
const articlesList = ref<InventoryArticle[]>([])
const servicesList = ref<InventoryServiceItem[]>([])
const subcontractsList = ref<InventorySubcontractItem[]>([])
const docTypes = ref<DocumentTypeItem[]>([])
const taxCatalog = ref<TaxItem[]>([])

const defaultVatTax = computed(() => resolveDefaultVatTax(taxCatalog.value))
const applyCatalogTaxes = (
  row: InvoiceDetailRowForm,
  source: {
    vat_tax_id?: number | null
    vatTaxId?: number | null
    extra_tax_ids?: number[]
    extraTaxIds?: number[]
    tax_units_per_unit?: number
    taxUnitsPerUnit?: number
  },
  label: string,
) => {
  const { warnings } = applyCatalogTaxesToInvoiceRow(row, source, taxCatalog.value, label)
  for (const w of warnings) {
    toastService.warning(w)
  }
}

const searchInvoice = ref('')
const activeBranchId = ref<number | null>(getActiveBranchId())
const statusFilter = ref<string>('TODOS')
const periodFilter = ref<string>('ALL')

const form = ref<InvoiceFormState>(createInitialInvoiceForm())
const selectedCustomerId = ref<number | null>(null)
const activeDetailTab = ref<InvoiceDetailTab>('ITEM')
const nextSequentialPreview = ref('')
const cashReceived = ref<number | null>(null)
const lastCashInfo = ref<{ invoiceId: number; received: number; change: number } | null>(null)

const showSriModal = ref(false)
const sriModalData = ref<{
  documentType: string
  documentNumber: string
  accessKey: string
  result: Record<string, unknown> | null
}>({
  documentType: 'Factura Electrónica',
  documentNumber: '',
  accessKey: '',
  result: null,
})

const showQuickCustomerModal = ref(false)
const quickCustomerLoading = ref(false)
const quickCustomerForm = ref<QuickCustomerFormState>({
  tipo_documento: '05',
  num_document: '',
  razon_social: '',
  email: '',
  telefono: '',
  direccion: '',
})

const showDailyCashModal = ref(false)
const cancelDialogOpen = ref(false)
const invoiceToCancel = ref<InvoiceItem | null>(null)
const canceling = ref(false)

const signingInvoiceId = ref<number | null>(null)
const sendingSriInvoiceId = ref<number | null>(null)
const downloadingXmlId = ref<number | null>(null)

const activeWarehouses = computed(() => warehousesList.value.filter((w) => w.status !== false))
const issuableBranches = computed(() => branchesList.value.filter((b) => b.enabled !== false))

const invoiceStatusOptions = [
  { value: 'TODOS', label: 'Estado: Todas' },
  { value: 'AUTHORIZED', label: 'Autorizadas' },
  { value: 'NOT_SENT', label: 'Pendientes' },
  { value: 'RETURNED', label: 'Rechazadas' },
]

const invoicePeriodOptions = PERIOD_FILTER_OPTIONS

const isValidInvoice = (inv: InvoiceItem) => inv.status !== 'CANCELED'
const canCheckSri = (inv: InvoiceItem) =>
  inv.status !== 'CANCELED' &&
  (inv.sri_status === 'IN_PROCESS' || inv.sri_status === 'COMMUNICATION_ERROR')

const showResendModal = ref(false)
const resendLoading = ref(false)
const resendTarget = ref<InvoiceItem | null>(null)

function openResendEmailModal(inv: InvoiceItem) {
  resendTarget.value = inv
  showResendModal.value = true
}

async function handleResendEmail(email: string) {
  if (!resendTarget.value) return
  resendLoading.value = true
  try {
    const { resendInvoiceEmail } = await import('@/services/invoices.service')
    const res = await resendInvoiceEmail(resendTarget.value.id, email, getActiveCompanyId() || undefined)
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
const canIssueCreditNote = (inv: InvoiceItem) =>
  inv.status !== 'CANCELED' && inv.sri_status === 'AUTHORIZED'
const canCancelInvoice = (inv: InvoiceItem) => inv.status !== 'CANCELED'

const filteredInvoices = computed(() => {
  const q = searchInvoice.value.trim().toLowerCase()
  return invoices.value.filter((inv) => {
    if (activeBranchId.value && inv.branch_id && Number(inv.branch_id) !== activeBranchId.value)
      return false
    if (!matchesPeriodFilter(inv.issue_date, periodFilter.value)) return false
    if (statusFilter.value !== 'TODOS') {
      if (statusFilter.value === 'AUTHORIZED' && (inv.sri_status !== 'AUTHORIZED' || inv.status === 'CANCELED'))
        return false
      if (
        statusFilter.value === 'RETURNED' &&
        inv.sri_status !== 'RETURNED' &&
        inv.sri_status !== 'NOT_AUTHORIZED'
      )
        return false
      if (statusFilter.value === 'NOT_SENT' && inv.sri_status && inv.sri_status !== 'NOT_SENT')
        return false
    }
    if (!q) return true
    return (
      inv.invoice_number?.toLowerCase().includes(q) ||
      inv.access_key?.toLowerCase().includes(q) ||
      inv.customer_name?.toLowerCase().includes(q) ||
      inv.customer_id_number?.toLowerCase().includes(q)
    )
  })
})

const { currentPage, pageSize, paginatedItems: paginatedInvoices } = usePagination(filteredInvoices, 10)

const quickCustomerDocTypeOptions = computed(() => {
  const filtered = docTypes.value.filter(
    (dt) => dt.status === 'ACTIVO' && (dt.type === 'TODOS' || dt.type === 'CLIENTE'),
  )
  if (filtered.length === 0) {
    return [
      { value: '05', label: 'Cédula' },
      { value: '04', label: 'RUC' },
      { value: '06', label: 'Pasaporte' },
      { value: '07', label: 'Consumidor Final' },
    ]
  }
  return filtered.map((dt) => ({ value: dt.code, label: `${dt.name} (${dt.code})` }))
})

const branchName = (branchId?: number | null) => {
  if (!branchId) return 'Matriz'
  const b = branchesList.value.find((x) => x.id === branchId)
  return b ? `${b.code} - ${b.name}` : `Sucursal #${branchId}`
}

const updateSequentialPreview = async () => {
  if (!form.value.branchId || !form.value.emission_point) return
  try {
    const res = await getNextSequential({
      branchId: form.value.branchId,
      serie: form.value.emission_point,
      documentType: 'FACTURAS',
      companyId: getActiveCompanyId(),
    })
    nextSequentialPreview.value = res.sequential
  } catch {
    nextSequentialPreview.value = ''
  }
}

const onSelectCustomer = (idVal: string | number) => {
  const id = Number(idVal)
  selectedCustomerId.value = id || null
  const c = customersList.value.find((cust) => cust.id === id)
  if (!c) return
  form.value.customer_id_type = c.tipo_documento || '05'
  form.value.customer_id_number = c.num_document || ''
  form.value.customer_name = c.razon_social || ''
  form.value.customer_address = c.direccion || ''
  form.value.customer_email = c.email || ''
  form.value.customer_phone = c.telefono || ''
}

const onSelectArticle = (row: InvoiceDetailRowForm, idVal: string | number) => {
  const item = articlesList.value.find((a) => a.id === Number(idVal))
  if (!item) {
    row.item_id = undefined
    return
  }
  row.item_type = 'ITEM'
  row.item_id = item.id
  row.warehouse_id = row.warehouse_id || item.warehouseId || form.value.warehouseId || undefined
  row.code = item.code
  row.description = item.name
  row.unit_price = Number(item.salePrice || 0)
  applyCatalogTaxes(row, item, item.name)
}

const onSelectService = (row: InvoiceDetailRowForm, idVal: string | number) => {
  const srv = servicesList.value.find((s) => s.id === Number(idVal))
  if (!srv) {
    row.item_id = undefined
    return
  }
  row.item_type = 'SERVICE'
  row.item_id = srv.id
  row.warehouse_id = undefined
  row.code = srv.code
  row.description = srv.name
  row.unit_price = Number(srv.salePrice || 0)
  applyCatalogTaxes(row, srv, srv.name)
}

const onSelectSubcontract = (row: InvoiceDetailRowForm, idVal: string | number) => {
  const sub = subcontractsList.value.find((m) => m.id === Number(idVal))
  if (!sub) {
    row.item_id = undefined
    return
  }
  row.item_type = 'SUBCONTRACT'
  row.item_id = sub.id
  row.warehouse_id = undefined
  row.code = sub.code
  row.description = sub.name
  row.unit_price = Number(sub.suggestedPrice || 0)
  applyCatalogTaxes(row, sub, sub.name)
}

const addDetailRow = (tab: InvoiceDetailTab) => {
  form.value.details.push(
    createInvoiceDetailRow(tab === 'ALL' ? 'ITEM' : tab, defaultVatTax.value?.id ?? null),
  )
}

const removeDetailRowByUid = (uid: number) => {
  if (form.value.details.length <= 1) {
    form.value.details = [
      createInvoiceDetailRow(
        activeDetailTab.value === 'ALL' ? 'ITEM' : activeDetailTab.value,
        defaultVatTax.value?.id ?? null,
      ),
    ]
    return
  }
  const idx = form.value.details.findIndex((d) => d._uid === uid)
  if (idx !== -1) form.value.details.splice(idx, 1)
}

const openCreateModal = async () => {
  isReadOnly.value = false
  viewingInvoice.value = null
  selectedCustomerId.value = null
  if (issuableBranches.value.length === 0) {
    toastService.error(
      'Para emitir facturas primero registra y activa al menos una sucursal en Configuración > Sucursales.',
    )
    return
  }
  form.value = createInitialInvoiceForm(defaultVatTax.value?.id ?? null)
  cashReceived.value = null
  const defWh = activeWarehouses.value.find((w) => w.isDefault) || activeWarehouses.value[0]
  if (defWh) {
    form.value.warehouseId = defWh.id
    if (form.value.details[0]) form.value.details[0].warehouse_id = defWh.id
  }
  const br =
    (activeBranchId.value && issuableBranches.value.find((b) => b.id === activeBranchId.value)) ||
    issuableBranches.value[0]
  if (br) {
    form.value.branchId = br.id
    form.value.establishment = br.code || '001'
    const ep = emissionPointsList.value.find((p) => p.branch?.id === br.id)
    if (ep) form.value.emission_point = ep.serie
  }
  await updateSequentialPreview()
  showCreateModal.value = true
}

const openDetailModal = (inv: InvoiceItem) => {
  viewingInvoice.value = inv
  const [est = '001', pto = '001'] = String(inv.invoice_number || '').split('-')
  const rawInv = inv as InvoiceItem & {
    customer_email?: string
    customer_phone?: string
    payment_method?: string
    payments?: Array<{ formaPago: string; total: number; plazo?: number; unidadTiempo?: string }>
    notes?: string
  }
  const initialPayments =
    Array.isArray(rawInv.payments) && rawInv.payments.length > 0
      ? rawInv.payments.map((p) => ({
          formaPago: p.formaPago || '01',
          total: Number(p.total || 0),
          plazo: Number(p.plazo || 0),
          unidadTiempo: p.unidadTiempo || 'dias',
        }))
      : [
          {
            formaPago: rawInv.payment_method || '01',
            total: Number(inv.total || 0),
            plazo: 0,
            unidadTiempo: 'dias',
          },
        ]
  form.value = {
    branchId: inv.branch_id || undefined,
    warehouseId: undefined,
    establishment: est,
    emission_point: pto,
    issue_date: inv.issue_date || todayLocalISO(),
    customer_id_type: inv.customer_id_type || '05',
    customer_id_number: inv.customer_id_number || '',
    customer_name: inv.customer_name || '',
    customer_address: inv.customer_address || '',
    customer_email: rawInv.customer_email || '',
    customer_phone: rawInv.customer_phone || '',
    payment_method: initialPayments[0]?.formaPago || rawInv.payment_method || '01',
    payments: initialPayments,
    notes: rawInv.notes || '',
    details: (inv.details || []).map((d) => {
      const lineTaxes = Array.isArray(d.taxes) ? d.taxes : []
      const vatEntry = lineTaxes.find((t) => t.sri_tax_code === '2' || t.type === 'IVA')
      const extraEntries = lineTaxes.filter((t) => t !== vatEntry)
      const matchedVat = vatEntry
        ? taxCatalog.value.find(
            (vt) =>
              (vatEntry.tax_id && vt.id === vatEntry.tax_id) ||
              (vt.sri_tax_code === vatEntry.sri_tax_code &&
                vt.sri_percentage_code === vatEntry.tax_code),
          )
        : undefined
      const extraIds = extraEntries
        .map((et) =>
          taxCatalog.value.find(
            (tc) =>
              (et.tax_id && tc.id === et.tax_id) ||
              (tc.sri_tax_code === et.sri_tax_code && tc.sri_percentage_code === et.tax_code),
          )?.id,
        )
        .filter((id): id is number => Boolean(id))

      return {
        ...createInvoiceDetailRow(
          (d.item_type as InvoiceDetailRowForm['item_type']) || 'ITEM',
          matchedVat?.id ?? defaultVatTax.value?.id ?? null,
        ),
        item_id: d.item_id || undefined,
        warehouse_id: d.warehouse_id || undefined,
        code: d.code || '',
        description: d.description || '',
        quantity: Number(d.quantity || 0),
        unit_price: Number(d.unit_price || 0),
        discount: Number(d.discount || 0),
        extra_tax_ids: extraIds,
        tax_units: d.tax_units !== undefined && d.tax_units !== null ? Number(d.tax_units) : null,
      }
    }),
  }
  activeDetailTab.value = 'ALL'
  isReadOnly.value = true
  showCreateModal.value = true
}

const closeInvoiceForm = () => {
  showCreateModal.value = false
  isReadOnly.value = false
  viewingInvoice.value = null
}

const openSriModalForInvoice = (inv: InvoiceItem, customResult?: Record<string, unknown>) => {
  sriModalData.value = {
    documentType: 'Factura Electrónica',
    documentNumber: inv.invoice_number,
    accessKey: inv.access_key || '',
    result: customResult || {
      status: inv.sri_status,
      sri_status: inv.sri_status,
      authorizationNumber: inv.sri_authorization_number,
      sri_authorization_number: inv.sri_authorization_number,
      authorizationDate: inv.sri_authorization_date,
      sri_authorization_date: inv.sri_authorization_date,
      sri_messages: inv.sri_messages,
      sriMessages: inv.sri_messages,
    },
  }
  showSriModal.value = true
}

const submitInvoice = async () => {
  if (!form.value.branchId) {
    toastService.error('Debes seleccionar la sucursal (establecimiento) con la que se emite la factura.')
    return
  }
  if (!form.value.customer_id_number || !form.value.customer_name) {
    toastService.error('Debes ingresar el número de identificación y nombre del cliente.')
    return
  }
  const detailRows = form.value.details.filter(
    (d) => d.item_id || String(d.description || '').trim() || Number(d.unit_price || 0) > 0,
  )
  if (detailRows.length === 0) {
    toastService.error('Debes agregar al menos un ítem o servicio a la factura.')
    return
  }
  for (const d of detailRows) {
    if (!String(d.description || '').trim()) {
      toastService.error('Hay una línea sin descripción. Complétala o elimínala.')
      return
    }
    if (Number(d.quantity) <= 0) {
      toastService.error(`La cantidad de "${d.description}" debe ser mayor a 0.`)
      return
    }
    if (!d.vat_tax_id) {
      toastService.error(`Selecciona un impuesto IVA para "${d.description}".`)
      return
    }
  }

  saving.value = true
  try {
    const invoiceTotal = Number(
      detailRows
        .reduce((acc, r) => {
          const lineCalc = calculateDynamicInvoiceLine({
            quantity: Number(r.quantity),
            unit_price: Number(r.unit_price),
            discount: Number(r.discount || 0),
            tax_units: r.tax_units,
            applied_taxes: [r.vat_tax_id, ...(r.extra_tax_ids || [])]
              .map((id) => taxCatalog.value.find((t) => t.id === id))
              .filter((t): t is NonNullable<typeof t> => Boolean(t)),
          })
          return acc + lineCalc.total
        }, 0)
        .toFixed(2),
    )

    const normalizedPayments =
      form.value.payments.length > 0
        ? form.value.payments.map((p, idx) => ({
            formaPago: p.formaPago || '01',
            total:
              form.value.payments.length === 1 && idx === 0
                ? invoiceTotal
                : Number(Number(p.total || 0).toFixed(2)),
            ...(Number(p.plazo || 0) > 0
              ? { plazo: Math.round(Number(p.plazo)), unidadTiempo: p.unidadTiempo || 'dias' }
              : {}),
          }))
        : [{ formaPago: form.value.payment_method || '01', total: invoiceTotal }]

    const paymentsSum = Number(normalizedPayments.reduce((acc, p) => acc + p.total, 0).toFixed(2))
    if (Math.abs(paymentsSum - invoiceTotal) > 0.01) {
      toastService.warning(
        `La suma de las formas de pago ($${paymentsSum.toFixed(2)}) debe coincidir con el total ($${invoiceTotal.toFixed(2)}).`,
      )
      return
    }

    const payload: CreateInvoicePayload = {
      companyId: getActiveCompanyId(),
      branchId: form.value.branchId,
      warehouseId: form.value.warehouseId || undefined,
      warehouse_id: form.value.warehouseId || undefined,
      emission_point: form.value.emission_point,
      issue_date: form.value.issue_date,
      customer_id_type: form.value.customer_id_type,
      customer_id_number: form.value.customer_id_number,
      customer_name: form.value.customer_name,
      customer_address: form.value.customer_address,
      customer_email: form.value.customer_email,
      customer_phone: form.value.customer_phone,
      payment_method: normalizedPayments[0]?.formaPago || form.value.payment_method,
      payments: normalizedPayments,
      notes: form.value.notes,
      details: detailRows.map((d) => {
        const taxIds = [d.vat_tax_id, ...(d.extra_tax_ids || [])].filter(
          (id): id is number => Boolean(id),
        )
        return {
          item_type: d.item_type,
          item_id: d.item_id,
          warehouse_id: d.warehouse_id || form.value.warehouseId || undefined,
          warehouseId: d.warehouse_id || form.value.warehouseId || undefined,
          code: d.code,
          description: d.description,
          quantity: Number(d.quantity),
          unit_price: Number(d.unit_price),
          discount: Number(d.discount || 0),
          tax_units:
            d.tax_units !== null && d.tax_units !== undefined && Number(d.tax_units) > 0
              ? Number(d.tax_units)
              : undefined,
          tax_ids: taxIds,
        }
      }),
    }

    const received = normalizedPayments.some((p) => p.formaPago === '01')
      ? Number(cashReceived.value || 0)
      : 0
    const created = await createInvoice(payload)
    lastCashInfo.value =
      received > 0
        ? {
            invoiceId: created.id,
            received,
            change: Math.max(0, Number((received - Number(created.total || 0)).toFixed(2))),
          }
        : null
    showCreateModal.value = false
    await loadData()

    const createdWithSri = created as InvoiceItem & { sri_result?: Record<string, unknown> }
    if (createdWithSri?.sri_result) {
      openSriModalForInvoice(created, createdWithSri.sri_result)
    } else {
      toastService.success(`Factura ${created.invoice_number} emitida exitosamente.`, 'Emisión Exitosa')
    }
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al emitir la factura')
  } finally {
    saving.value = false
  }
}

const onSignInvoice = async (inv: InvoiceItem) => {
  signingInvoiceId.value = inv.id
  try {
    await signInvoice(inv.id, getActiveCompanyId())
    toastService.success(`Factura ${inv.invoice_number} firmada electrónicamente.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } } }
    const m = apiErr?.response?.data?.message
    toastService.error((Array.isArray(m) ? m.join(', ') : m) || 'No se pudo firmar la factura')
  } finally {
    signingInvoiceId.value = null
  }
}

const onSendToSri = async (inv: InvoiceItem) => {
  sendingSriInvoiceId.value = inv.id
  try {
    const result = await sendInvoiceToSri(inv.id, getActiveCompanyId())
    await loadData()
    openSriModalForInvoice(inv, result as unknown as Record<string, unknown>)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al enviar al SRI')
  } finally {
    sendingSriInvoiceId.value = null
  }
}

const onCheckSri = async (inv: InvoiceItem) => {
  sendingSriInvoiceId.value = inv.id
  try {
    const result = await checkInvoiceSri(inv.id, getActiveCompanyId())
    await loadData()
    openSriModalForInvoice(inv, result as unknown as Record<string, unknown>)
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al consultar en el SRI')
  } finally {
    sendingSriInvoiceId.value = null
  }
}

const downloadXml = async (inv: InvoiceItem) => {
  downloadingXmlId.value = inv.id
  try {
    const xmlRes = await getInvoiceXml(inv.id, getActiveCompanyId())
    const blob = new Blob([xmlRes.xml], { type: 'application/xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = xmlRes.file_name || `${inv.access_key || inv.invoice_number}.xml`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch {
    toastService.error('No se pudo descargar el XML firmado.')
  } finally {
    downloadingXmlId.value = null
  }
}

const printRide = async (inv: InvoiceItem, format: 'a4' | 'ticket') => {
  const companyId = getActiveCompanyId()
  const comp = await fetchRideIssuer(companyId).catch(() => ({}))
  const branch = branchesList.value.find((b) => b.id === inv.branch_id)
  if (branch?.logo_url) (comp as Record<string, unknown>).branch_logo_url = branch.logo_url
  const cash = lastCashInfo.value?.invoiceId === inv.id ? lastCashInfo.value : null
  printRideDoc(inv, comp, format, cash ? { received: cash.received, change: cash.change } : undefined)
}

const saveQuickCustomer = async () => {
  if (!quickCustomerForm.value.num_document || !quickCustomerForm.value.razon_social) {
    toastService.warning('Ingresa el número de documento y el nombre o razón social.')
    return
  }
  quickCustomerLoading.value = true
  try {
    const newCust = await createCustomer(quickCustomerForm.value, getActiveCompanyId())
    customersList.value.unshift(newCust)
    selectedCustomerId.value = newCust.id
    onSelectCustomer(newCust.id)
    toastService.success(`Cliente ${newCust.razon_social} registrado y seleccionado.`)
    showQuickCustomerModal.value = false
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'Error al registrar cliente rápido.')
  } finally {
    quickCustomerLoading.value = false
  }
}

const askCancelInvoice = (inv: InvoiceItem) => {
  invoiceToCancel.value = inv
  cancelDialogOpen.value = true
}

const confirmCancelInvoice = async () => {
  if (!invoiceToCancel.value) return
  canceling.value = true
  try {
    await cancelInvoice(invoiceToCancel.value.id, getActiveCompanyId())
    toastService.success(`Factura ${invoiceToCancel.value.invoice_number} anulada.`)
    cancelDialogOpen.value = false
    invoiceToCancel.value = null
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(apiErr?.response?.data?.message || 'No se pudo anular la factura.')
  } finally {
    canceling.value = false
  }
}

const dailyCashSummary = computed<DailyCashSummary>(() => {
  const todayStr = todayLocalISO()
  const todayInvoices = invoices.value.filter(
    (inv) =>
      (inv.issue_date && inv.issue_date.slice(0, 10) === todayStr) ||
      (inv.created_at && toLocalISODate(new Date(inv.created_at)) === todayStr),
  )
  const issued = todayInvoices.filter(isValidInvoice)
  const canceled = todayInvoices.filter((i) => i.status === 'CANCELED')
  let totalCash = 0
  let totalCards = 0
  let totalTransfer = 0
  let totalOther = 0
  let grandTotal = 0
  for (const inv of issued) {
    const val = Number(inv.total || 0)
    grandTotal += val
    if (inv.payment_method === '01') totalCash += val
    else if (inv.payment_method === '16' || inv.payment_method === '19') totalCards += val
    else if (inv.payment_method === '20') totalTransfer += val
    else totalOther += val
  }
  return {
    date: todayStr,
    countTotal: todayInvoices.length,
    countIssued: issued.length,
    countCanceled: canceled.length,
    totalCash,
    totalCards,
    totalTransfer,
    totalOther,
    grandTotal,
  }
})

const printDailyClosure = () => {
  const sum = dailyCashSummary.value
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cierre de Caja ${sum.date}</title>
  <style>@page { size: 80mm auto; margin: 3mm; } body { font-family: monospace; font-size: 11px; width: 72mm; margin: 0 auto; padding: 4px; } .c { text-align: center; } .b { font-weight: bold; } .hr { border-top: 1px dashed #334155; margin: 5px 0; } .receipt-row { display: flex; justify-content: space-between; margin: 2px 0; }</style></head><body>
  <div class="c b">CIERRE DE CAJA DIARIO</div>
  <div class="c">Fecha: ${sum.date}</div>
  <div class="hr"></div>
  <div class="receipt-row"><span>Facturas Emitidas:</span><span class="b">${sum.countIssued}</span></div>
  <div class="receipt-row"><span>Facturas Anuladas:</span><span class="b">${sum.countCanceled}</span></div>
  <div class="hr"></div>
  <div class="receipt-row"><span>Efectivo (01):</span><span class="b">${formatMoney(sum.totalCash)}</span></div>
  <div class="receipt-row"><span>Tarjetas (16/19):</span><span class="b">${formatMoney(sum.totalCards)}</span></div>
  <div class="receipt-row"><span>Transferencias (20):</span><span class="b">${formatMoney(sum.totalTransfer)}</span></div>
  <div class="hr"></div>
  <div class="receipt-row b"><span>TOTAL RECAUDADO:</span><span>${formatMoney(sum.grandTotal)}</span></div>
  <div class="c" style="margin-top:10px">Usuario: ${authStore.tokenPayload?.user_name || 'Caja'}</div>
  <script>window.onload=function(){window.print()}<\/script></body></html>`
  const w = window.open('', '_blank', 'width=400,height=600')
  if (w) {
    w.document.write(html)
    w.document.close()
  }
}

const getMenuItems = (inv: InvoiceItem): UiActionMenuItem[] => [
  { label: 'Ver Detalle Factura', icon: Eye, onClick: () => openDetailModal(inv) },
  {
    label: 'Firmar XML',
    icon: Signature,
    visible: !isAutoSendSri.value && inv.status === 'ISSUED' && inv.sign_status !== 'SIGNED',
    disabled: signingInvoiceId.value === inv.id,
    onClick: () => void onSignInvoice(inv),
  },
  {
    label: 'Enviar al SRI',
    icon: Send,
    visible:
      !isAutoSendSri.value &&
      inv.sign_status === 'SIGNED' &&
      inv.status !== 'CANCELED' &&
      (!inv.sri_status ||
        inv.sri_status === 'NOT_SENT' ||
        inv.sri_status === 'RETURNED' ||
        inv.sri_status === 'NOT_AUTHORIZED' ||
        inv.sri_status === 'COMMUNICATION_ERROR'),
    disabled: sendingSriInvoiceId.value === inv.id,
    onClick: () => void onSendToSri(inv),
  },
  {
    label: 'Reintentar / consultar autorización',
    icon: RefreshCw,
    visible: canCheckSri(inv),
    disabled: sendingSriInvoiceId.value === inv.id,
    onClick: () => void onCheckSri(inv),
  },
  {
    label: 'Reenviar correo',
    icon: Mail,
    visible: inv.sri_status === 'AUTHORIZED' && inv.status !== 'CANCELED',
    onClick: () => openResendEmailModal(inv),
  },
  {
    label: 'Descargar XML Firmado',
    icon: FileCode,
    visible: inv.sign_status === 'SIGNED',
    disabled: downloadingXmlId.value === inv.id,
    onClick: () => void downloadXml(inv),
  },
  { divider: true },
  { label: 'Imprimir RIDE (A4)', icon: Printer, onClick: () => void printRide(inv, 'a4') },
  { label: 'Ticket Térmico (80mm)', icon: Receipt, onClick: () => void printRide(inv, 'ticket') },
  {
    label: 'Emitir Nota de Crédito',
    icon: FileX,
    visible: canIssueCreditNote(inv),
    onClick: () =>
      void router.push({ path: '/ventas/notas-credito', query: { invoiceId: String(inv.id) } }),
  },
  { divider: true, visible: canCancelInvoice(inv) },
  {
    label: 'Anular Factura',
    icon: XCircle,
    danger: true,
    visible: canCancelInvoice(inv),
    onClick: () => askCancelInvoice(inv),
  },
]

const loadData = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const [invs, custs, brs, eps, whs, arts, srvs, subs, dts, taxes] = await Promise.all([
      getInvoices(companyId),
      getCustomers(companyId).catch(() => []),
      getBranches(companyId).catch(() => []),
      getEmissionPoints(companyId).catch(() => []),
      getInventoryWarehouses(companyId).catch(() => []),
      getInventoryItems(companyId).catch(() => []),
      getInventoryServices(companyId).catch(() => []),
      getInventorySubcontracts(companyId).catch(() => []),
      getDocumentTypes({ active: true }).catch(() => []),
      getTaxes({ active: true }).catch(() => []),
    ])
    invoices.value = Array.isArray(invs) ? invs : []
    customersList.value = Array.isArray(custs) ? custs : []
    branchesList.value = Array.isArray(brs)
      ? brs
      : Array.isArray((brs as { data?: BranchItem[] })?.data)
        ? (brs as { data: BranchItem[] }).data
        : []
    emissionPointsList.value = Array.isArray(eps) ? eps : []
    warehousesList.value = Array.isArray(whs) ? whs : []
    articlesList.value = Array.isArray(arts) ? arts : []
    servicesList.value = Array.isArray(srvs) ? srvs : []
    subcontractsList.value = Array.isArray(subs) ? subs : []
    docTypes.value = Array.isArray(dts) ? dts : []
    taxCatalog.value = Array.isArray(taxes) ? taxes : []
  } catch {
    toastService.error('Error al cargar facturación.')
  } finally {
    loading.value = false
  }
}

const syncActiveBranch = () => {
  activeBranchId.value = getActiveBranchId()
}

const invoiceColumns: DataTableColumn[] = [
  { key: 'invoice_number', label: 'Comprobante' },
  { key: 'issue_date', label: 'Fecha Emisión' },
  { key: 'customer_name', label: 'Cliente' },
  { key: 'subtotal', label: 'Subtotal', align: 'right' },
  { key: 'tax_total', label: 'IVA', align: 'right' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'sri_status', label: 'Estado SRI', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

onMounted(() => {
  syncActiveBranch()
  void loadData()
  window.addEventListener('deskounta:reset-view', closeInvoiceForm)
  window.addEventListener('deskounta:branch-changed', syncActiveBranch)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeInvoiceForm)
  window.removeEventListener('deskounta:branch-changed', syncActiveBranch)
})
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="!showCreateModal">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Facturas Electrónicas"
            subtitle="Emisión, firma electrónica y autorización en tiempo real ante el SRI"
          >
            <template #actions>
              <Button type="button" variant="outline" @click="showDailyCashModal = true">
                <Calculator class="h-4 w-4" />
                Cuadre de Caja
              </Button>
              <Button type="button" variant="primary" @click="openCreateModal">
                <Plus class="h-4 w-4" />
                Nueva Factura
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
              v-model="searchInvoice"
              placeholder="Buscar factura, RUC o cliente..."
              class="pl-9"
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="statusFilter"
              :options="invoiceStatusOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>

          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="periodFilter"
              :options="invoicePeriodOptions"
              placeholder="Período..."
              search-placeholder="Buscar período..."
            />
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="invoiceColumns"
              :items="paginatedInvoices"
              :loading="loading"
              empty-title="No se encontraron facturas"
              empty-description="No hay facturas registradas para este criterio."
            >
              <template #mobile-card="{ item: inv }">
                <div class="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <div class="min-w-0 flex-1">
                    <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {{ inv.invoice_number }}
                    </div>
                    <div class="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {{ formatDateShort(inv.issue_date) }} • {{ branchName(inv.branch_id) }}
                    </div>
                  </div>
                  <ActionMenu :items="getMenuItems(inv)" />
                </div>

                <div class="mt-3 space-y-2 text-xs">
                  <div>
                    <div class="font-medium text-[var(--text-primary)]">{{ inv.customer_name }}</div>
                    <div class="font-mono text-[var(--text-secondary)]">{{ inv.customer_id_number }}</div>
                  </div>

                  <div class="grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-app)] p-2.5 font-mono">
                    <div>
                      <div class="text-[11px] text-[var(--text-secondary)]">Subtotal</div>
                      <div class="font-medium text-[var(--text-primary)]">
                        {{ formatMoney(Number(inv.subtotal || 0)) }}
                      </div>
                    </div>
                    <div>
                      <div class="text-[11px] text-[var(--text-secondary)]">IVA</div>
                      <div class="font-medium text-[var(--text-primary)]">
                        {{ formatMoney(Number(inv.tax_total || 0)) }}
                      </div>
                    </div>
                    <div class="text-right">
                      <div class="text-[11px] text-[var(--text-secondary)]">Total</div>
                      <div class="font-semibold text-[var(--text-primary)]">
                        {{ formatMoney(Number(inv.total || 0)) }}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between pt-1">
                    <span class="font-medium text-[var(--text-secondary)]">Estado SRI</span>
                    <StatusPill
                      :status="inv.status === 'CANCELED' ? 'CANCELED' : inv.sri_status || 'NOT_SENT'"
                      clickable
                      @click="openSriModalForInvoice(inv)"
                    />
                  </div>
                </div>
              </template>

              <template #cell-invoice_number="{ item: inv }">
                <div class="whitespace-nowrap">
                  <div class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {{ inv.invoice_number }}
                  </div>
                  <div class="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {{ branchName(inv.branch_id) }}
                  </div>
                </div>
              </template>
              <template #cell-issue_date="{ item: inv }">
                <span class="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
                  {{ formatDateShort(inv.issue_date) }}
                </span>
              </template>
              <template #cell-customer_name="{ item: inv }">
                <div>
                  <div class="font-medium text-[var(--text-primary)]">{{ inv.customer_name }}</div>
                  <div class="font-mono text-xs text-[var(--text-secondary)]">
                    {{ inv.customer_id_number }}
                  </div>
                </div>
              </template>
              <template #cell-subtotal="{ item: inv }">
                <span class="whitespace-nowrap font-mono text-xs">
                  {{ formatMoney(Number(inv.subtotal || 0)) }}
                </span>
              </template>
              <template #cell-tax_total="{ item: inv }">
                <span class="whitespace-nowrap font-mono text-xs">
                  {{ formatMoney(Number(inv.tax_total || 0)) }}
                </span>
              </template>
              <template #cell-total="{ item: inv }">
                <span class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {{ formatMoney(Number(inv.total || 0)) }}
                </span>
              </template>
              <template #cell-sri_status="{ item: inv }">
                <StatusPill
                  :status="inv.status === 'CANCELED' ? 'CANCELED' : inv.sri_status || 'NOT_SENT'"
                  clickable
                  @click="openSriModalForInvoice(inv)"
                />
              </template>
              <template #cell-actions="{ item: inv }">
                <ActionMenu :items="getMenuItems(inv)" />
              </template>
            </DataTable>
          </div>

          <Pagination
            v-if="filteredInvoices.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredInvoices.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <InvoiceForm
      v-else
      :form="form"
      :is-read-only="isReadOnly"
      :saving="saving"
      :selected-customer-id="selectedCustomerId"
      :active-detail-tab="activeDetailTab"
      :next-sequential-preview="nextSequentialPreview"
      :cash-received="cashReceived"
      :viewing-invoice="viewingInvoice"
      :customers="customersList"
      :warehouses="activeWarehouses"
      :branches="issuableBranches"
      :emission-points="emissionPointsList"
      :articles="articlesList"
      :services="servicesList"
      :subcontracts="subcontractsList"
      :tax-catalog="taxCatalog"
      @close="closeInvoiceForm"
      @submit="submitInvoice"
      @open-quick-customer="showQuickCustomerModal = true"
      @select-customer="onSelectCustomer"
      @emission-point-change="updateSequentialPreview"
      @update:active-detail-tab="activeDetailTab = $event"
      @update:cash-received="cashReceived = $event"
      @add-row="addDetailRow"
      @remove-row-uid="removeDetailRowByUid"
      @select-article="onSelectArticle"
      @select-service="onSelectService"
      @select-subcontract="onSelectSubcontract"
      @print-a4="printRide($event, 'a4')"
    />

    <InvoiceQuickCustomerModal
      :open="showQuickCustomerModal"
      :loading="quickCustomerLoading"
      :form="quickCustomerForm"
      :doc-type-options="quickCustomerDocTypeOptions"
      @close="showQuickCustomerModal = false"
      @save="saveQuickCustomer"
    />

    <InvoiceDailyCashModal
      :open="showDailyCashModal"
      :summary="dailyCashSummary"
      @close="showDailyCashModal = false"
      @print="printDailyClosure"
    />

    <SriResponseModal
      v-model="showSriModal"
      :document-type="sriModalData.documentType"
      :document-number="sriModalData.documentNumber"
      :access-key="sriModalData.accessKey"
      :result="sriModalData.result"
    />

    <ConfirmDialog
      :open="cancelDialogOpen"
      title="Anular Factura"
      :message="`¿Está seguro de anular la factura ${invoiceToCancel?.invoice_number || ''}?`"
      confirm-label="Anular Factura"
      variant="danger"
      :loading="canceling"
      @cancel="cancelDialogOpen = false"
      @confirm="confirmCancelInvoice"
    />

    <ResendVoucherEmailModal
      :open="showResendModal"
      :loading="resendLoading"
      document-label="Factura"
      :document-number="resendTarget?.invoice_number || ''"
      :initial-email="(resendTarget as any)?.email_recipient || resendTarget?.customer_email || ''"
      @close="showResendModal = false"
      @send="handleResendEmail"
    />
  </div>
</template>
