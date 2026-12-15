import { api } from './axios'

export interface RetentionDetailItem {
  id?: number
  tax_code: '1' | '2' | '6'
  retention_code: string
  description: string
  tax_base: number
  retention_percentage: number
  retained_value?: number
}

export interface RetentionItem {
  id: number
  company_id: number
  purchase_id?: number | null
  branch_id?: number | null
  branch_address?: string | null
  logo_url?: string | null
  establishment: string
  emission_point: string
  sequential: string
  retention_number: string
  issue_date: string
  fiscal_period: string
  subject_id_type: string
  subject_id_number: string
  subject_name: string
  subject_address?: string | null
  subject_email?: string | null
  subject_phone?: string | null
  support_doc_type: string
  support_doc_number: string
  support_doc_date: string
  total_retained: number
  access_key?: string | null
  status: string
  notes?: string | null
  sign_status: string
  signed_at?: string | null
  sri_status: string
  sri_authorization_number?: string | null
  sri_authorization_date?: string | null
  sri_messages?: Array<{ identificador: string; mensaje: string; informacionAdicional?: string; tipo?: string }> | null
  created_at: string
  details?: RetentionDetailItem[]
  purchase?: any
}

export interface CreateRetentionPayload {
  purchase_id?: number
  branch_id?: number
  emission_point?: string
  issue_date?: string
  fiscal_period?: string
  subject_id_type?: string
  subject_id_number: string
  subject_name: string
  subject_address?: string
  subject_email?: string
  subject_phone?: string
  support_doc_type?: string
  support_doc_number: string
  support_doc_date?: string
  notes?: string
  details: Array<{
    tax_code: '1' | '2' | '6'
    retention_code: string
    description?: string
    tax_base: number
    retention_percentage: number
  }>
}

export interface RetentionSriResult {
  success: boolean
  status: string
  sri_status?: string
  message: string
  authorizationNumber?: string | null
  authorizationDate?: string | null
  sriMessages?: any[]
}

export const listRetentions = async (params?: { branchId?: number; purchaseId?: number; search?: string }): Promise<RetentionItem[]> => {
  const res = await api.get('/sales/retentions', { params })
  return res.data
}

export const getRetentionById = async (id: number): Promise<RetentionItem> => {
  const res = await api.get(`/sales/retentions/${id}`)
  return res.data
}

export const createRetention = async (payload: CreateRetentionPayload): Promise<RetentionItem> => {
  const res = await api.post('/sales/retentions', payload)
  return res.data
}

export const sendRetentionSri = async (id: number): Promise<RetentionSriResult> => {
  const res = await api.post(`/sales/retentions/${id}/send-sri`, null, {
    loadingMessage: 'Enviando y autorizando retención en el SRI...',
  } as any)
  return res.data
}

export const checkRetentionSri = async (id: number): Promise<RetentionSriResult> => {
  const res = await api.post(`/sales/retentions/${id}/check-sri`, null, {
    loadingMessage: 'Consultando estado de retención en el SRI...',
  } as any)
  return res.data
}

export const cancelRetention = async (id: number): Promise<RetentionItem> => {
  const res = await api.post(`/sales/retentions/${id}/cancel`)
  return res.data
}

export const getNextRetentionSequential = async (branchId: number, emissionPoint: string): Promise<any> => {
  const res = await api.get('/sales/retentions/next-sequential', {
    params: { branchId, emissionPoint },
  })
  return res.data
}

export const downloadRetentionXml = async (id: number, accessKey?: string | null): Promise<void> => {
  const res = await api.get(`/sales/retentions/${id}/xml`, { responseType: 'blob' })
  const blob = new Blob([res.data], { type: 'application/xml' })
  const link = document.createElement('a')
  link.href = window.URL.createObjectURL(blob)
  link.download = accessKey ? `${accessKey}.xml` : `Retencion_${id}.xml`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(link.href)
}

export const getRetentionSriLog = async (id: number) => {
  const res = await api.get(`/sales/retentions/${id}/sri-log`)
  return Array.isArray(res.data) ? res.data : []
}

export const resendRetentionEmail = async (id: number, email?: string) => {
  const res = await api.post(
    `/sales/retentions/${id}/resend-email`,
    email ? { email } : {},
    { loadingMessage: 'Enviando retención por correo...' } as any,
  )
  return res.data as { status: string; recipient: string | null; message: string }
}
