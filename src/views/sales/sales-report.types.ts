import type { InvoiceItem } from '@/services/invoices.service'
import type { CreditNoteItem } from '@/services/credit-notes.service'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'

export type SalesReportTab = 'details' | 'monthly' | 'payments' | 'customers'

export interface SalesReportFiltersState {
  dateFrom: string
  dateTo: string
  branchId: string
  docType: 'ALL' | 'INVOICE' | 'CREDIT_NOTE'
  sriStatus: string
  paymentMethod: string
  search: string
}

export interface UnifiedReportRow {
  uid: string
  id: number
  type: 'INVOICE' | 'CREDIT_NOTE'
  isCreditNote: boolean
  date: string
  docNumber: string
  customerName: string
  customerId: string
  branchId?: number | null
  branchName: string
  base15: number
  base0: number
  tax15: number
  discount: number
  total: number
  effectiveTotal: number
  sriStatus: string
  status: string
  accessKey?: string | null
  paymentMethod?: string
  raw: InvoiceItem | CreditNoteItem
}

export interface MonthlySummaryRow {
  period: string
  periodName: string
  invoicesCount: number
  creditNotesCount: number
  grossSales: number
  base15: number
  base0: number
  tax15: number
  creditNotesTotal: number
  netSales: number
}

export interface PaymentSummaryRow {
  code: string
  name: string
  count: number
  total: number
  percent: string
}

export interface CustomerRankingRow {
  idNumber: string
  name: string
  count: number
  total: number
  percent: string
}

export function getSriBadgeMeta(
  sriStatus: string,
  status: string,
): { variant: 'success' | 'danger' | 'warning' | 'neutral'; label: string } {
  if (status === 'CANCELED') return { variant: 'danger', label: 'Anulado' }
  if (sriStatus === 'AUTHORIZED') return { variant: 'success', label: 'Autorizado' }
  if (sriStatus === 'RETURNED') return { variant: 'danger', label: 'Devuelto' }
  if (sriStatus === 'NOT_AUTHORIZED') return { variant: 'danger', label: 'No Autorizado' }
  if (sriStatus === 'IN_PROCESS') return { variant: 'warning', label: 'En Proceso' }
  return { variant: 'neutral', label: 'No Enviado' }
}

const escapeXml = (unsafe: string | number | null | undefined): string => {
  if (unsafe === null || unsafe === undefined) return ''
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function buildSalesReportExcelXml(params: {
  rows: UnifiedReportRow[]
  companyName: string
  companyRuc: string
  dateFrom: string
  dateTo: string
}): string {
  const { rows, companyName, companyRuc, dateFrom, dateTo } = params

  let sumBase15 = 0
  let sumBase0 = 0
  let sumTax15 = 0
  let sumDiscount = 0
  let sumNetSales = 0

  for (const r of rows) {
    const isNC = r.type === 'CREDIT_NOTE'
    const mult = isNC ? -1 : 1
    sumBase15 += mult * r.base15
    sumBase0 += mult * r.base0
    sumTax15 += mult * r.tax15
    sumDiscount += mult * r.discount
    sumNetSales += isNC ? -Math.abs(r.total) : r.total
  }

  const rowsXml = rows
    .map((r) => {
      const isNC = r.type === 'CREDIT_NOTE'
      const netTotal = isNC ? -Math.abs(r.total) : r.total

      return `    <Row>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(isNC ? 'NOTA DE CRÉDITO' : 'FACTURA')}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.docNumber)}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.date)}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.customerId)}</Data></Cell>
      <Cell ss:StyleID="TextLeft"><Data ss:Type="String">${escapeXml(r.customerName)}</Data></Cell>
      <Cell ss:StyleID="TextLeft"><Data ss:Type="String">${escapeXml(r.branchName)}</Data></Cell>
      <Cell ss:StyleID="Money"><Data ss:Type="Number">${r.base15.toFixed(2)}</Data></Cell>
      <Cell ss:StyleID="Money"><Data ss:Type="Number">${r.base0.toFixed(2)}</Data></Cell>
      <Cell ss:StyleID="Money"><Data ss:Type="Number">${r.tax15.toFixed(2)}</Data></Cell>
      <Cell ss:StyleID="Money"><Data ss:Type="Number">${r.discount.toFixed(2)}</Data></Cell>
      <Cell ss:StyleID="Money"><Data ss:Type="Number">${netTotal.toFixed(2)}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.sriStatus)}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.status)}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.paymentMethod || '01')}</Data></Cell>
      <Cell ss:StyleID="TextCenter"><Data ss:Type="String">${escapeXml(r.accessKey || '')}</Data></Cell>
    </Row>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>Deskounta ERP</Author>
  <Company>${escapeXml(companyName)}</Company>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Borders/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <Style ss:ID="TitleStyle">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="14" ss:Color="#1D4ED8" ss:Bold="1"/>
  </Style>
  <Style ss:ID="MetaStyle">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="10" ss:Color="#475569" ss:Italic="1"/>
  </Style>
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>
   <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TextLeft">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <NumberFormat ss:Format="@"/>
  </Style>
  <Style ss:ID="TextCenter">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <NumberFormat ss:Format="@"/>
  </Style>
  <Style ss:ID="Money">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
  <Style ss:ID="TotalLabel">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#1D4ED8"/>
   </Borders>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Bold="1"/>
  </Style>
  <Style ss:ID="TotalMoney">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#1D4ED8"/>
   </Borders>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#1D4ED8" ss:Bold="1"/>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Reporte Ventas SRI">
  <Table>
   <Column ss:Width="110"/>
   <Column ss:Width="110"/>
   <Column ss:Width="85"/>
   <Column ss:Width="120"/>
   <Column ss:Width="230"/>
   <Column ss:Width="150"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="95"/>
   <Column ss:Width="105"/>
   <Column ss:Width="95"/>
   <Column ss:Width="85"/>
   <Column ss:Width="340"/>
   <Row ss:Height="24">
    <Cell ss:MergeAcross="14" ss:StyleID="TitleStyle"><Data ss:Type="String">${escapeXml(companyName)}</Data></Cell>
   </Row>
   <Row ss:Height="18">
    <Cell ss:MergeAcross="14" ss:StyleID="MetaStyle"><Data ss:Type="String">RUC: ${escapeXml(companyRuc)} | Reporte Oficial de Ventas e Impuestos SRI | Período: ${escapeXml(dateFrom)} al ${escapeXml(dateTo)}</Data></Cell>
   </Row>
   <Row ss:Height="10"></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="Header"><Data ss:Type="String">Tipo</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Secuencial</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Fecha Emisión</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Identificación Cliente</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Cliente / Razón Social</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Sucursal</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Base 15% (USD)</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Base 0% (USD)</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">IVA 15% (USD)</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Descuento (USD)</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Total (USD)</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Estado SRI</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Estado Interno</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Forma de Pago</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Clave de Acceso</Data></Cell>
   </Row>
${rowsXml}
   <Row ss:Height="22">
    <Cell ss:MergeAcross="5" ss:StyleID="TotalLabel"><Data ss:Type="String">TOTALES CONSOLIDADOS:</Data></Cell>
    <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${sumBase15.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${sumBase0.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${sumTax15.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${sumDiscount.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${sumNetSales.toFixed(2)}</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TotalLabel"><Data ss:Type="String"></Data></Cell>
   </Row>
  </Table>
 </Worksheet>
</Workbook>`
}

export function buildSalesReportPrintHtml(params: {
  rows: UnifiedReportRow[]
  companyName: string
  companyRuc: string
  dateFrom: string
  dateTo: string
}): string {
  const { rows, companyName, companyRuc, dateFrom, dateTo } = params
  const rowsHtml = rows
    .map(
      (r) => `
    <tr>
      <td>${formatDateShort(r.date)}</td>
      <td>${r.type === 'INVOICE' ? 'FAC' : 'NC'}</td>
      <td style="font-family: monospace;">${r.docNumber}</td>
      <td>${r.customerName} (${r.customerId})</td>
      <td>${r.branchName}</td>
      <td style="text-align: right; font-family: monospace;">${formatMoney(r.base15)}</td>
      <td style="text-align: right; font-family: monospace;">${formatMoney(r.base0)}</td>
      <td style="text-align: right; font-family: monospace;">${formatMoney(r.tax15)}</td>
      <td style="text-align: right; font-family: monospace; font-weight: bold;">${r.isCreditNote ? '-' : ''}${formatMoney(r.total)}</td>
      <td style="text-align: center;">${r.sriStatus}</td>
    </tr>`,
    )
    .join('')

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Reporte de Ventas SRI - ${companyName}</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 11px; margin: 20px; color: #0f172a; }
          .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
          .title { font-size: 18px; font-weight: bold; margin: 0; }
          .subtitle { font-size: 12px; color: #475569; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 10px; }
          td { border: 1px solid #cbd5e1; padding: 5px 8px; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">${companyName}</h1>
          <div class="subtitle">RUC: ${companyRuc} | Reporte Oficial de Ventas e Impuestos SRI</div>
          <div class="subtitle">Período: ${formatDateShort(dateFrom)} al ${formatDateShort(dateTo)}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>N° Comprobante</th>
              <th>Cliente / Razón Social</th>
              <th>Sucursal</th>
              <th class="text-right">Base 15%</th>
              <th class="text-right">Base 0%</th>
              <th class="text-right">IVA 15%</th>
              <th class="text-right">Total</th>
              <th class="text-center">SRI</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `
}
