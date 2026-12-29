import { todayLocalISO } from '@/utils/local-date'
import type { InvoicePaymentItem } from '@/services/invoices.service'

export type InvoiceDetailItemType = 'ITEM' | 'SERVICE' | 'SUBCONTRACT'
export type InvoiceDetailTab = InvoiceDetailItemType | 'ALL'

export interface InvoiceDetailRowForm {
  _uid: number
  item_type: InvoiceDetailItemType
  item_id?: number
  warehouse_id?: number
  code: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  vat_tax_id: number | null
  extra_tax_ids: number[]
  tax_units: number | null
  tax_units_per_unit: number
  tax_units_manual?: boolean
}

export interface InvoiceFormState {
  branchId?: number
  warehouseId?: number
  establishment: string
  emission_point: string
  issue_date: string
  customer_id_type: string
  customer_id_number: string
  customer_name: string
  customer_address: string
  customer_email: string
  customer_phone: string
  payment_method: string
  payments: InvoicePaymentItem[]
  notes: string
  details: InvoiceDetailRowForm[]
}

export interface DailyCashSummary {
  date: string
  countTotal: number
  countIssued: number
  countCanceled: number
  totalCash: number
  totalCards: number
  totalTransfer: number
  totalOther: number
  grandTotal: number
}

let uidCounter = 1

export function createInvoiceDetailRow(
  itemType: InvoiceDetailItemType = 'ITEM',
  defaultVatTaxId: number | null = null,
): InvoiceDetailRowForm {
  return {
    _uid: uidCounter++,
    item_type: itemType,
    item_id: undefined,
    warehouse_id: undefined,
    code: '',
    description: '',
    quantity: 1,
    unit_price: 0,
    discount: 0,
    vat_tax_id: defaultVatTaxId,
    extra_tax_ids: [],
    tax_units: null,
    tax_units_per_unit: 1,
    tax_units_manual: false,
  }
}

export function createInitialInvoiceForm(
  defaultVatTaxId: number | null = null,
): InvoiceFormState {
  return {
    branchId: undefined,
    warehouseId: undefined,
    establishment: '001',
    emission_point: '001',
    issue_date: todayLocalISO(),
    customer_id_type: '05',
    customer_id_number: '',
    customer_name: '',
    customer_address: '',
    customer_email: '',
    customer_phone: '',
    payment_method: '01',
    payments: [{ formaPago: '01', total: 0, plazo: 0, unidadTiempo: 'dias' }],
    notes: '',
    details: [createInvoiceDetailRow('ITEM', defaultVatTaxId)],
  }
}
