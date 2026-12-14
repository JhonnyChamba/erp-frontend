<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { FileSpreadsheet, Printer, Search } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SalesReportFilters from './components/SalesReportFilters.vue'
import SalesReportTables from './components/SalesReportTables.vue'
import { getInvoices, type InvoiceItem } from '@/services/invoices.service'
import { listCreditNotes, type CreditNoteItem } from '@/services/credit-notes.service'
import { getBranches, type BranchItem } from '@/services/config.service'
import { fetchRideIssuer, printRideDoc } from '@/utils/sri-ride'
import { todayLocalISO, toLocalISODate } from '@/utils/local-date'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { toastService } from '@/lib/services/toast'
import {
  buildSalesReportExcelXml,
  buildSalesReportPrintHtml,
  type CustomerRankingRow,
  type MonthlySummaryRow,
  type PaymentSummaryRow,
  type SalesReportFiltersState,
  type SalesReportTab,
  type UnifiedReportRow,
} from './sales-report.types'

const loading = ref(false)
const hasSearched = ref(false)
const invoices = ref<InvoiceItem[]>([])
const creditNotes = ref<CreditNoteItem[]>([])
const branchesList = ref<BranchItem[]>([])
const currentTab = ref<SalesReportTab>('details')
const currentPage = ref(1)
const pageSize = ref(30)

const todayStr = todayLocalISO()
const firstDayOfMonthStr = toLocalISODate(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

const filters = ref<SalesReportFiltersState>({
  dateFrom: firstDayOfMonthStr,
  dateTo: todayStr,
  branchId: 'ALL',
  docType: 'ALL',
  sriStatus: 'ALL',
  paymentMethod: 'ALL',
  search: '',
})

interface StoredCompanyMeta {
  id: number
  razon_social?: string
  nombre_comercial?: string
  ruc?: string
}

const getActiveCompany = (): StoredCompanyMeta => {
  const id = getActiveCompanyId()
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredCompanyMeta>
      return {
        id: Number(parsed.id || id),
        razon_social: parsed.razon_social || 'Deskounta',
        nombre_comercial: parsed.nombre_comercial,
        ruc: parsed.ruc || '',
      }
    }
  } catch {
    // ignore storage errors
  }
  return { id, razon_social: 'Deskounta', ruc: '' }
}

onMounted(async () => {
  const compId = getActiveCompanyId()
  try {
    const res = await getBranches(compId, { onlyEnabled: true }).catch(() => [])
    branchesList.value = Array.isArray(res) ? res : (res as { data?: BranchItem[] })?.data || []
  } catch {
    branchesList.value = []
  }
})

const consultReport = async () => {
  loading.value = true
  const compId = getActiveCompanyId()
  try {
    const [invs, cns] = await Promise.all([getInvoices(compId), listCreditNotes()])
    invoices.value = Array.isArray(invs) ? invs : []
    creditNotes.value = Array.isArray(cns) ? cns : []
    hasSearched.value = true
    currentPage.value = 1
  } catch (err) {
    console.error('Error al consultar reporte de ventas:', err)
    toastService.error('No se pudieron obtener todos los datos del reporte.', 'Reportes')
  } finally {
    loading.value = false
  }
}

const unifiedRows = computed<UnifiedReportRow[]>(() => {
  if (!hasSearched.value) return []

  const list: UnifiedReportRow[] = []
  const branchMap = new Map<number, string>()
  for (const b of branchesList.value) {
    branchMap.set(b.id, `${b.name || 'Sucursal'} (${b.code || '001'})`)
  }

  for (const inv of invoices.value) {
    const bName = inv.branch_id
      ? branchMap.get(inv.branch_id) || `Sucursal #${inv.branch_id}`
      : 'Matriz (001)'
    const isCanceled = inv.status === 'CANCELED'
    const totalVal = Number(inv.total || 0)

    list.push({
      uid: `INV-${inv.id}`,
      id: inv.id,
      type: 'INVOICE',
      isCreditNote: false,
      date: String(inv.issue_date || inv.created_at || '').slice(0, 10),
      docNumber: inv.invoice_number || `${inv.establishment}-${inv.emission_point}-${inv.sequential}`,
      customerName: inv.customer_name || 'Consumidor Final',
      customerId: inv.customer_id_number || '9999999999999',
      branchId: inv.branch_id,
      branchName: bName,
      base15: isCanceled
        ? 0
        : (inv.taxes || [])
            .filter((t) => Number(t.tax_value || 0) > 0 && t.sri_tax_code === '2')
            .reduce((sum, t) => sum + Number(t.tax_base || 0), 0),
      base0: isCanceled
        ? 0
        : (inv.taxes || [])
            .filter((t) => Number(t.tax_value || 0) === 0 && t.sri_tax_code === '2')
            .reduce((sum, t) => sum + Number(t.tax_base || 0), 0),
      tax15: isCanceled ? 0 : Number(inv.tax_total || 0),
      discount: isCanceled ? 0 : Number(inv.discount_total || 0),
      total: totalVal,
      effectiveTotal: isCanceled ? 0 : totalVal,
      sriStatus: inv.sri_status || 'NOT_SENT',
      status: inv.status || 'ISSUED',
      accessKey: inv.access_key,
      paymentMethod: inv.payment_method || '01',
      raw: inv,
    })
  }

  for (const cn of creditNotes.value) {
    const bName = cn.branch_id
      ? branchMap.get(cn.branch_id) || `Sucursal #${cn.branch_id}`
      : 'Matriz (001)'
    const totalVal = Number(cn.total || 0)

    list.push({
      uid: `CN-${cn.id}`,
      id: cn.id,
      type: 'CREDIT_NOTE',
      isCreditNote: true,
      date: String(cn.issue_date || cn.created_at || '').slice(0, 10),
      docNumber: cn.credit_note_number || `${cn.establishment}-${cn.emission_point}-${cn.sequential}`,
      customerName: cn.customer_name || 'Cliente',
      customerId: cn.customer_id_number || '',
      branchId: cn.branch_id,
      branchName: bName,
      base15: Number(cn.subtotal_taxable || 0),
      base0: Number(cn.subtotal_zero_tax || 0),
      tax15: Number(cn.tax_total || 0),
      discount: Number(cn.discount_total || 0),
      total: totalVal,
      effectiveTotal: -totalVal,
      sriStatus: cn.sri_status || 'NOT_SENT',
      status: cn.status || 'ISSUED',
      accessKey: cn.access_key,
      paymentMethod: '01',
      raw: cn,
    })
  }

  return list.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.id - a.id))
})

const filteredRows = computed(() => {
  if (!hasSearched.value) return []

  const f = filters.value
  const searchLower = f.search.toLowerCase().trim()

  return unifiedRows.value.filter((row) => {
    if (f.dateFrom && row.date < f.dateFrom) return false
    if (f.dateTo && row.date > f.dateTo) return false
    if (f.branchId !== 'ALL' && String(row.branchId) !== String(f.branchId)) return false
    if (f.docType === 'INVOICE' && row.type !== 'INVOICE') return false
    if (f.docType === 'CREDIT_NOTE' && row.type !== 'CREDIT_NOTE') return false

    if (f.sriStatus !== 'ALL') {
      if (f.sriStatus === 'CANCELED' && row.status !== 'CANCELED') return false
      if (f.sriStatus !== 'CANCELED' && row.sriStatus !== f.sriStatus) return false
    }

    if (f.paymentMethod !== 'ALL' && row.paymentMethod !== f.paymentMethod) return false

    if (searchLower) {
      const matchDoc = row.docNumber.toLowerCase().includes(searchLower)
      const matchName = row.customerName.toLowerCase().includes(searchLower)
      const matchId = row.customerId.toLowerCase().includes(searchLower)
      const matchKey = (row.accessKey || '').toLowerCase().includes(searchLower)
      if (!matchDoc && !matchName && !matchId && !matchKey) return false
    }

    return true
  })
})

watch(
  [filters, pageSize],
  () => {
    currentPage.value = 1
  },
  { deep: true },
)

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize.value)))
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

const monthlySummary = computed<MonthlySummaryRow[]>(() => {
  const map = new Map<string, MonthlySummaryRow>()
  const monthNames = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ]

  for (const row of filteredRows.value) {
    if (row.status === 'CANCELED') continue
    const key = row.date.slice(0, 7)
    if (!key) continue

    if (!map.has(key)) {
      const [year, month] = key.split('-')
      map.set(key, {
        period: key,
        periodName: `${monthNames[Number(month) - 1]} ${year}`,
        invoicesCount: 0,
        creditNotesCount: 0,
        grossSales: 0,
        base15: 0,
        base0: 0,
        tax15: 0,
        creditNotesTotal: 0,
        netSales: 0,
      })
    }

    const item = map.get(key)!
    if (row.type === 'INVOICE') {
      item.invoicesCount++
      item.grossSales += row.total
      item.base15 += row.base15
      item.base0 += row.base0
      item.tax15 += row.tax15
    } else if (row.sriStatus !== 'RETURNED' && row.sriStatus !== 'NOT_AUTHORIZED') {
      item.creditNotesCount++
      item.creditNotesTotal += row.total
    }
    item.netSales = item.grossSales - item.creditNotesTotal
  }

  return Array.from(map.values()).sort((a, b) => (b.period > a.period ? 1 : -1))
})

const paymentsSummary = computed<PaymentSummaryRow[]>(() => {
  const paymentNames: Record<string, string> = {
    '01': 'Sin utilización del sistema financiero (Efectivo)',
    '16': 'Tarjeta de Débito',
    '19': 'Tarjeta de Crédito',
    '20': 'Otros con utilización del sistema financiero (Transferencia)',
    '17': 'Dinero Electrónico',
    '21': 'Endoso de Títulos',
  }

  const map = new Map<string, { code: string; name: string; count: number; total: number }>()
  let grandTotal = 0

  for (const row of filteredRows.value) {
    if (row.type !== 'INVOICE' || row.status === 'CANCELED') continue
    const code = row.paymentMethod || '01'
    if (!map.has(code)) {
      map.set(code, {
        code,
        name: paymentNames[code] || 'Otras formas de pago',
        count: 0,
        total: 0,
      })
    }
    const item = map.get(code)!
    item.count++
    item.total += row.total
    grandTotal += row.total
  }

  return Array.from(map.values())
    .map((p) => ({
      ...p,
      percent: grandTotal > 0 ? ((p.total / grandTotal) * 100).toFixed(1) : '0.0',
    }))
    .sort((a, b) => b.total - a.total)
})

const topCustomers = computed<CustomerRankingRow[]>(() => {
  const map = new Map<string, { idNumber: string; name: string; count: number; total: number }>()
  let grandTotal = 0

  for (const row of filteredRows.value) {
    if (row.type !== 'INVOICE' || row.status === 'CANCELED') continue
    const key = row.customerId || '9999999999999'
    if (!map.has(key)) {
      map.set(key, {
        idNumber: key,
        name: row.customerName,
        count: 0,
        total: 0,
      })
    }
    const item = map.get(key)!
    item.count++
    item.total += row.total
    grandTotal += row.total
  }

  return Array.from(map.values())
    .map((c) => ({
      ...c,
      percent: grandTotal > 0 ? ((c.total / grandTotal) * 100).toFixed(1) : '0.0',
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 15)
})

const copyAccessKey = (key?: string | null) => {
  if (!key) return
  navigator.clipboard
    .writeText(key)
    .then(() => toastService.success('Clave de acceso copiada al portapapeles', 'Copiado'))
    .catch(() => toastService.info(key, 'Clave de Acceso'))
}

const printSingleDoc = async (row: UnifiedReportRow) => {
  try {
    const issuer = await fetchRideIssuer(getActiveCompanyId())
    printRideDoc({ ...row.raw, document_type: row.isCreditNote ? '04' : '01' }, issuer, 'a4')
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string } } }
    toastService.error(
      apiErr?.response?.data?.message ||
        'No se pudieron obtener los datos de la empresa emisora para imprimir el RIDE.',
      'RIDE',
    )
  }
}

const exportToExcel = () => {
  if (filteredRows.value.length === 0) {
    toastService.warning('No hay comprobantes para exportar', 'Exportación')
    return
  }

  const comp = getActiveCompany()
  const excelXml = buildSalesReportExcelXml({
    rows: filteredRows.value,
    companyName: comp.razon_social || comp.nombre_comercial || 'Deskounta ERP',
    companyRuc: comp.ruc || '',
    dateFrom: filters.value.dateFrom,
    dateTo: filters.value.dateTo,
  })

  const blob = new Blob([excelXml], { type: 'application/vnd.ms-excel;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute(
    'download',
    `Reporte_Ventas_SRI_${filters.value.dateFrom}_al_${filters.value.dateTo}.xls`,
  )
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  toastService.success('Archivo Excel descargado con éxito.', 'Exportación Excel')
}

const printReport = () => {
  const comp = getActiveCompany()
  const printWindow = document.createElement('iframe')
  printWindow.style.position = 'fixed'
  printWindow.style.right = '0'
  printWindow.style.bottom = '0'
  printWindow.style.width = '1px'
  printWindow.style.height = '1px'
  printWindow.style.opacity = '0.01'
  printWindow.style.pointerEvents = 'none'
  document.body.appendChild(printWindow)

  const doc = printWindow.contentWindow?.document
  if (!doc) return

  doc.open()
  doc.write(
    buildSalesReportPrintHtml({
      rows: filteredRows.value,
      companyName: comp.razon_social || comp.nombre_comercial || 'Deskounta ERP',
      companyRuc: comp.ruc || '',
      dateFrom: filters.value.dateFrom,
      dateTo: filters.value.dateTo,
    }),
  )
  doc.close()

  setTimeout(() => {
    printWindow.contentWindow?.focus()
    printWindow.contentWindow?.print()
    setTimeout(() => {
      document.body.removeChild(printWindow)
    }, 1500)
  }, 250)
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Reporte de Ventas e Impuestos SRI"
      subtitle="Consolidado de facturación electrónica, bases imponibles IVA 15% y 0%, notas de crédito y liquidación fiscal."
    >
      <template #actions>
        <Button
          type="button"
          variant="outline"
          :disabled="loading || !hasSearched || filteredRows.length === 0"
          @click="exportToExcel"
        >
          <FileSpreadsheet class="h-4 w-4" />
          Exportar Excel
        </Button>
        <Button
          type="button"
          variant="primary"
          :disabled="loading || !hasSearched || filteredRows.length === 0"
          @click="printReport"
        >
          <Printer class="h-4 w-4" />
          Imprimir Reporte
        </Button>
      </template>
    </PageHeader>

    <SalesReportFilters
      :filters="filters"
      :branches-list="branchesList"
      :loading="loading"
      @consult="consultReport"
    />

    <Card v-if="!hasSearched" padding="lg">
      <EmptyState
        title="Consulta de Ventas e Impuestos SRI"
        description="Selecciona el rango de fechas, sucursal o estado SRI en el panel superior y presiona Buscar / Procesar para generar el reporte."
      >
        <template #action>
          <Button type="button" variant="primary" :disabled="loading" @click="consultReport">
            <Search class="h-4 w-4" />
            Buscar / Procesar Ahora
          </Button>
        </template>
      </EmptyState>
    </Card>

    <SalesReportTables
      v-else
      :current-tab="currentTab"
      :loading="loading"
      :filtered-count="filteredRows.length"
      :paginated-rows="paginatedRows"
      :monthly-summary="monthlySummary"
      :payments-summary="paymentsSummary"
      :top-customers="topCustomers"
      :current-page="currentPage"
      :total-pages="totalPages"
      :page-size="pageSize"
      @update:current-tab="currentTab = $event"
      @update:current-page="currentPage = $event"
      @update:page-size="pageSize = $event"
      @print-row="printSingleDoc"
      @copy-key="copyAccessKey"
    />
  </div>
</template>
