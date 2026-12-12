<script setup lang="ts">
import { computed } from 'vue'
import {
  Copy,
  FileText,
  Info,
  Printer,
} from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Tabs from '@/components/ui/Tabs.vue'
import Badge from '@/components/ui/Badge.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import Pagination from '@/components/ui/Pagination.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Button from '@/components/ui/Button.vue'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import {
  type CustomerRankingRow,
  type MonthlySummaryRow,
  type PaymentSummaryRow,
  type SalesReportTab,
  type UnifiedReportRow,
} from '../sales-report.types'

const props = defineProps<{
  currentTab: SalesReportTab
  loading: boolean
  filteredCount: number
  paginatedRows: UnifiedReportRow[]
  monthlySummary: MonthlySummaryRow[]
  paymentsSummary: PaymentSummaryRow[]
  topCustomers: CustomerRankingRow[]
  currentPage: number
  totalPages: number
  pageSize: number
}>()

const emit = defineEmits<{
  (e: 'update:currentTab', value: SalesReportTab): void
  (e: 'update:currentPage', value: number): void
  (e: 'update:pageSize', value: number): void
  (e: 'print-row', row: UnifiedReportRow): void
  (e: 'copy-key', key?: string | null): void
}>()

const tabItems = computed(() => [
  { id: 'details', label: `Detalle de Comprobantes (${props.filteredCount})` },
  { id: 'monthly', label: 'Resumen Mensual SRI' },
  { id: 'payments', label: 'Formas de Pago SRI' },
  { id: 'customers', label: 'Ranking de Clientes' },
])

const onTabChange = (val: string) => {
  emit('update:currentTab', val as SalesReportTab)
}

const detailsColumns: DataTableColumn[] = [
  { key: 'docNumber', label: 'N° Comprobante' },
  { key: 'date', label: 'Fecha' },
  { key: 'type', label: 'Tipo' },
  { key: 'customerName', label: 'Cliente / Razón Social' },
  { key: 'branchName', label: 'Sucursal' },
  { key: 'base15', label: 'Base 15%', align: 'right' },
  { key: 'base0', label: 'Base 0%', align: 'right' },
  { key: 'tax15', label: 'IVA 15%', align: 'right' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'sriStatus', label: 'Estado SRI', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'center' },
]

const monthlyColumns: DataTableColumn[] = [
  { key: 'periodName', label: 'Mes / Año' },
  { key: 'invoicesCount', label: 'Cant. Facturas', align: 'center' },
  { key: 'creditNotesCount', label: 'Cant. Notas Crédito', align: 'center' },
  { key: 'grossSales', label: 'Ventas Brutas', align: 'right' },
  { key: 'base15', label: 'Base Imponible 15%', align: 'right' },
  { key: 'base0', label: 'Base Tarifa 0%', align: 'right' },
  { key: 'tax15', label: 'IVA 15% Generado', align: 'right' },
  { key: 'creditNotesTotal', label: 'Deducciones (NC)', align: 'right' },
  { key: 'netSales', label: 'Ventas Netas Totales', align: 'right' },
]

const paymentColumns: DataTableColumn[] = [
  { key: 'name', label: 'Descripción Forma de Pago' },
  { key: 'code', label: 'Código SRI' },
  { key: 'count', label: 'Comprobantes', align: 'center' },
  { key: 'total', label: 'Monto Total', align: 'right' },
  { key: 'percent', label: '% Participación', align: 'right' },
]

const customerRankingColumns: DataTableColumn[] = [
  { key: 'name', label: 'Cliente / Razón Social' },
  { key: 'idNumber', label: 'Identificación (RUC / Cédula)' },
  { key: 'count', label: 'Facturas', align: 'center' },
  { key: 'total', label: 'Total Facturado', align: 'right' },
  { key: 'percent', label: '% del Total', align: 'right' },
]
</script>

<template>
  <Card padding="none" class="overflow-hidden">
    <div class="border-b border-[var(--border-subtle)] px-4 pt-3">
      <Tabs :model-value="currentTab" :tabs="tabItems" @update:model-value="onTabChange" />
    </div>

    <div v-show="currentTab === 'details'">
      <DataTable
        :columns="detailsColumns"
        :items="paginatedRows"
        row-key="uid"
        :loading="loading"
        empty-title="Sin comprobantes"
        empty-description="No se encontraron comprobantes emitidos con los filtros seleccionados."
      >
        <template #cell-docNumber="{ item: row }">
          <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
            {{ row.docNumber }}
          </span>
        </template>
        <template #cell-date="{ item: row }">
          <span class="font-mono text-xs text-[var(--text-secondary)]">
            {{ formatDateShort(row.date) }}
          </span>
        </template>
        <template #cell-type="{ item: row }">
          <Badge :variant="row.type === 'INVOICE' ? 'info' : 'danger'">
            {{ row.type === 'INVOICE' ? 'FACTURA' : 'NOTA CRÉDITO' }}
          </Badge>
        </template>
        <template #cell-customerName="{ item: row }">
          <div class="max-w-[240px]">
            <div class="truncate font-medium text-[var(--text-primary)]" :title="row.customerName">
              {{ row.customerName }}
            </div>
            <div class="font-mono text-xs text-[var(--text-secondary)]">{{ row.customerId }}</div>
          </div>
        </template>
        <template #cell-branchName="{ item: row }">
          <span class="text-xs text-[var(--text-secondary)]">{{ row.branchName }}</span>
        </template>
        <template #cell-base15="{ item: row }">
          <span class="font-mono text-xs text-[var(--text-primary)]">{{ formatMoney(row.base15) }}</span>
        </template>
        <template #cell-base0="{ item: row }">
          <span class="font-mono text-xs text-[var(--text-primary)]">{{ formatMoney(row.base0) }}</span>
        </template>
        <template #cell-tax15="{ item: row }">
          <span class="font-mono text-xs text-[var(--text-secondary)]">{{ formatMoney(row.tax15) }}</span>
        </template>
        <template #cell-total="{ item: row }">
          <span
            class="font-mono text-xs font-semibold"
            :class="row.isCreditNote ? 'text-[var(--color-danger)]' : 'text-[var(--text-primary)]'"
          >
            {{ row.isCreditNote ? '-' : '' }}{{ formatMoney(row.total) }}
          </span>
        </template>
        <template #cell-sriStatus="{ item: row }">
          <StatusPill :status="row.status === 'CANCELED' ? 'CANCELED' : row.sriStatus" />
        </template>
        <template #cell-actions="{ item: row }">
          <div class="inline-flex items-center justify-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              title="Imprimir RIDE en esta pestaña"
              @click="emit('print-row', row)"
            >
              <Printer class="h-3.5 w-3.5" />
            </Button>
            <Button
              v-if="row.accessKey"
              type="button"
              variant="outline"
              size="sm"
              title="Copiar Clave de Acceso (49 dígitos)"
              @click="emit('copy-key', row.accessKey)"
            >
              <Copy class="h-3.5 w-3.5" />
            </Button>
          </div>
        </template>
      </DataTable>

      <div class="px-4 pb-3">
        <Pagination
          :page="currentPage"
          :page-size="pageSize"
          :total-items="filteredCount"
          @update:page="emit('update:currentPage', $event)"
        />
      </div>
    </div>

    <div v-show="currentTab === 'monthly'" class="space-y-4 p-5">
      <div
        class="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3 text-xs text-[var(--text-secondary)]"
      >
        <Info class="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
        <span>
          Este resumen mensual agrupa los montos según las casillas del formulario
          <strong class="text-[var(--text-primary)]">SRI 104</strong> (Declaración del Impuesto al Valor Agregado).
        </span>
      </div>

      <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
        <DataTable
          :columns="monthlyColumns"
          :items="monthlySummary"
          row-key="period"
          empty-title="Sin datos"
          empty-description="No hay datos agrupados para el período seleccionado."
        >
          <template #cell-periodName="{ item: m }">
            <span class="font-semibold text-[var(--text-primary)]">{{ m.periodName }}</span>
          </template>
          <template #cell-invoicesCount="{ item: m }">
            <span class="font-mono text-xs">{{ m.invoicesCount }}</span>
          </template>
          <template #cell-creditNotesCount="{ item: m }">
            <span class="font-mono text-xs">{{ m.creditNotesCount }}</span>
          </template>
          <template #cell-grossSales="{ item: m }">
            <span class="font-mono text-xs">{{ formatMoney(m.grossSales) }}</span>
          </template>
          <template #cell-base15="{ item: m }">
            <span class="font-mono text-xs">{{ formatMoney(m.base15) }}</span>
          </template>
          <template #cell-base0="{ item: m }">
            <span class="font-mono text-xs">{{ formatMoney(m.base0) }}</span>
          </template>
          <template #cell-tax15="{ item: m }">
            <span class="font-mono text-xs">{{ formatMoney(m.tax15) }}</span>
          </template>
          <template #cell-creditNotesTotal="{ item: m }">
            <span class="font-mono text-xs text-[var(--color-danger)]">
              -{{ formatMoney(m.creditNotesTotal) }}
            </span>
          </template>
          <template #cell-netSales="{ item: m }">
            <span class="font-mono text-xs font-bold text-[var(--text-primary)]">
              {{ formatMoney(m.netSales) }}
            </span>
          </template>
        </DataTable>
      </div>
    </div>

    <div v-show="currentTab === 'payments'" class="p-5">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)] lg:col-span-8">
          <DataTable
            :columns="paymentColumns"
            :items="paymentsSummary"
            row-key="code"
            empty-title="Sin facturas"
            empty-description="Sin facturas registradas en el período."
          >
            <template #cell-code="{ item: pay }">
              <span class="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                {{ pay.code }}
              </span>
            </template>
            <template #cell-name="{ item: pay }">
              <span class="font-medium text-[var(--text-primary)]">{{ pay.name }}</span>
            </template>
            <template #cell-count="{ item: pay }">
              <span class="font-mono text-xs">{{ pay.count }}</span>
            </template>
            <template #cell-total="{ item: pay }">
              <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {{ formatMoney(pay.total) }}
              </span>
            </template>
            <template #cell-percent="{ item: pay }">
              <span class="font-mono text-xs text-[var(--text-secondary)]">{{ pay.percent }}%</span>
            </template>
          </DataTable>
        </div>

        <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5 lg:col-span-4">
          <div class="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <FileText class="h-4 w-4 text-[var(--color-primary)]" />
            <span>Normativa SRI Formas de Pago</span>
          </div>
          <p class="mb-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            Según la Resolución NAC-DGERCGC16-00000455 del SRI, todo comprobante de venta debe identificar el uso o no del sistema financiero ecuatoriano:
          </p>
          <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li><strong class="text-[var(--text-primary)]">01:</strong> Sin utilización del sistema financiero (efectivo).</li>
            <li><strong class="text-[var(--text-primary)]">16 / 19:</strong> Tarjetas de débito o crédito emitidas por entidades financieras.</li>
            <li><strong class="text-[var(--text-primary)]">20:</strong> Transferencias bancarias, cheques y otros medios bancarizados.</li>
          </ul>
        </div>
      </div>
    </div>

    <div v-show="currentTab === 'customers'" class="p-5">
      <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
        <DataTable
          :columns="customerRankingColumns"
          :items="topCustomers"
          row-key="idNumber"
          empty-title="Sin clientes"
          empty-description="Sin clientes facturados en el período."
        >
          <template #cell-idNumber="{ item: cust }">
            <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ cust.idNumber }}
            </span>
          </template>
          <template #cell-name="{ item: cust }">
            <span class="font-medium text-[var(--text-primary)]">{{ cust.name }}</span>
          </template>
          <template #cell-count="{ item: cust }">
            <span class="font-mono text-xs">{{ cust.count }}</span>
          </template>
          <template #cell-total="{ item: cust }">
            <span class="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(cust.total) }}
            </span>
          </template>
          <template #cell-percent="{ item: cust }">
            <span class="font-mono text-xs text-[var(--text-secondary)]">{{ cust.percent }}%</span>
          </template>
        </DataTable>
      </div>
    </div>
  </Card>
</template>
