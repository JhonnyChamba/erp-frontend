import { api } from './axios'

export interface CreditNoteDetailItem {
  id?: number
  item_type?: string
  item_id?: number
  warehouse_id?: number
  code?: string
  description: string
  quantity: number
  unit_price: number
  discount?: number
  tax_rate?: number
  tax_value?: number
  subtotal?: number
  total?: number
}

export interface CreditNoteItem {
  id: number
  company_id: number
  invoice_id?: number | null
  branch_id?: number | null
  branch_address?: string | null
  logo_url?: string | null
  establishment: string
  emission_point: string
  sequential: string
  credit_note_number: string
  issue_date: string
  modified_document_type: string
  modified_document_number: string
  modified_document_date?: string | null
  reason: string
  customer_id_type: string
  customer_id_number: string
  customer_name: string
  customer_address?: string | null
  customer_email?: string | null
  customer_phone?: string | null
  access_key?: string | null
  status: string
  subtotal_zero_tax: number
  subtotal_taxable: number
  subtotal: number
  discount_total: number
  tax_total: number
  total: number
  adjust_inventory: boolean
  notes?: string | null
  sign_status: string
  signed_at?: string | null
  sri_status: string
  sri_authorization_number?: string | null
  sri_authorization_date?: string | null
  sri_messages?: Array<{ identificador: string; mensaje: string; informacionAdicional?: string; tipo?: string }> | null
  created_at: string
  details?: CreditNoteDetailItem[]
  invoice?: any
}

export interface CreateCreditNotePayload {
  invoiceId?: number
  branchId: number
  emission_point?: string
  issue_date?: string
  modified_document_type?: string
  modified_document_number: string
  modified_document_date?: string
  reason: string
  customer_id_type?: string
  customer_id_number?: string
  customer_name?: string
  customer_address?: string
  customer_email?: string
  customer_phone?: string
  adjust_inventory?: boolean
  notes?: string
  details: Array<{
    item_type?: string
    item_id?: number
    warehouse_id?: number
    code?: string
    description: string
    quantity: number
    unit_price: number
    discount?: number
    tax_rate?: number
  }>
}

export const listCreditNotes = async (params?: { branchId?: number; invoiceId?: number; search?: string }): Promise<CreditNoteItem[]> => {
  const res = await api.get('/sales/credit-notes', { params })
  return res.data
}

export const getCreditNoteById = async (id: number): Promise<CreditNoteItem> => {
  const res = await api.get(`/sales/credit-notes/${id}`)
  return res.data
}

export const createCreditNote = async (payload: CreateCreditNotePayload): Promise<CreditNoteItem> => {
  const res = await api.post('/sales/credit-notes', payload)
  return res.data
}

export interface CreditNoteSriResult {
  success: boolean
  status: string
  sri_status?: string
  message: string
  authorizationNumber?: string | null
  authorizationDate?: string | null
  sriMessages?: any[]
}

export const sendCreditNoteSri = async (id: number): Promise<CreditNoteSriResult> => {
  const res = await api.post(`/sales/credit-notes/${id}/send-sri`, null, {
    loadingMessage: 'Enviando y autorizando nota de crédito en el SRI...',
  } as any)
  return res.data
}

/** Consulta en el SRI la autorización de una nota de crédito ya recibida (estado EN PROCESO). */
export const checkCreditNoteSri = async (id: number): Promise<CreditNoteSriResult> => {
  const res = await api.post(`/sales/credit-notes/${id}/check-sri`, null, {
    loadingMessage: 'Consultando estado en el SRI...',
  } as any)
  return res.data
}

export const getNextCreditNoteSequential = async (branchId: number, emissionPoint: string): Promise<any> => {
  const res = await api.get('/sales/credit-notes/next-sequential', {
    params: { branchId, emissionPoint }
  })
  return res.data
}

export const downloadCreditNoteXml = async (id: number, accessKey?: string | null): Promise<void> => {
  const res = await api.get(`/sales/credit-notes/${id}/xml`, { responseType: 'blob' })
  const blob = new Blob([res.data], { type: 'application/xml' })
  const link = document.createElement('a')
  link.href = window.URL.createObjectURL(blob)
  link.download = accessKey ? `${accessKey}.xml` : `NotaCredito_${id}.xml`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(link.href)
}

export const getCreditNoteSriLog = async (id: number) => {
  const res = await api.get(`/sales/credit-notes/${id}/sri-log`)
  return Array.isArray(res.data) ? res.data : []
}

export const resendCreditNoteEmail = async (id: number, email?: string) => {
  const res = await api.post(
    `/sales/credit-notes/${id}/resend-email`,
    email ? { email } : {},
    { loadingMessage: 'Enviando nota de crédito por correo...' } as any,
  )
  return res.data as { status: string; recipient: string | null; message: string }
}
