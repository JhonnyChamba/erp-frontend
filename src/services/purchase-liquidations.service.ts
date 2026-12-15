import { api } from './axios'

export interface PurchaseLiquidationDetailItem {
  id?: number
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

export interface PurchaseLiquidationItem {
  id: number
  company_id: number
  provider_id?: number | null
  branch_id?: number | null
  branch_address?: string | null
  logo_url?: string | null
  establishment: string
  emission_point: string
  sequential: string
  liquidation_number: string
  issue_date: string
  provider_id_type: string
  provider_id_number: string
  provider_name: string
  provider_address?: string | null
  provider_email?: string | null
  provider_phone?: string | null
  payment_method: string
  subtotal_zero_tax: number
  subtotal_taxable: number
  subtotal: number
  discount_total: number
  tax_total: number
  total: number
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
  details?: PurchaseLiquidationDetailItem[]
}

export interface CreatePurchaseLiquidationPayload {
  provider_id?: number
  branch_id?: number
  emission_point?: string
  issue_date?: string
  provider_id_type?: string
  provider_id_number: string
  provider_name: string
  provider_address?: string
  provider_email?: string
  provider_phone?: string
  payment_method?: string
  notes?: string
  details: Array<{
    code?: string
    description: string
    quantity: number
    unit_price: number
    discount?: number
    tax_rate?: number
  }>
}

export interface PurchaseLiquidationSriResult {
  success: boolean
  status: string
  sri_status?: string
  message: string
  authorizationNumber?: string | null
  authorizationDate?: string | null
  sriMessages?: any[]
}

export const listPurchaseLiquidations = async (params?: {
  branchId?: number
  search?: string
}): Promise<PurchaseLiquidationItem[]> => {
  const res = await api.get('/sales/purchase-liquidations', { params })
  return res.data
}

export const getPurchaseLiquidationById = async (id: number): Promise<PurchaseLiquidationItem> => {
  const res = await api.get(`/sales/purchase-liquidations/${id}`)
  return res.data
}

export const createPurchaseLiquidation = async (
  payload: CreatePurchaseLiquidationPayload
): Promise<PurchaseLiquidationItem> => {
  const res = await api.post('/sales/purchase-liquidations', payload)
  return res.data
}

export const sendPurchaseLiquidationSri = async (id: number): Promise<PurchaseLiquidationSriResult> => {
  const res = await api.post(`/sales/purchase-liquidations/${id}/send-sri`, null, {
    loadingMessage: 'Enviando y autorizando liquidación de compra en el SRI...',
  } as any)
  return res.data
}

export const checkPurchaseLiquidationSri = async (id: number): Promise<PurchaseLiquidationSriResult> => {
  const res = await api.post(`/sales/purchase-liquidations/${id}/check-sri`, null, {
    loadingMessage: 'Consultando estado de liquidación en el SRI...',
  } as any)
  return res.data
}

export const cancelPurchaseLiquidation = async (id: number): Promise<PurchaseLiquidationItem> => {
  const res = await api.post(`/sales/purchase-liquidations/${id}/cancel`)
  return res.data
}

export const getNextPurchaseLiquidationSequential = async (
  branchId: number,
  emissionPoint: string
): Promise<any> => {
  const res = await api.get('/sales/purchase-liquidations/next-sequential', {
    params: { branchId, emissionPoint },
  })
  return res.data
}

export const downloadPurchaseLiquidationXml = async (id: number, accessKey?: string | null): Promise<void> => {
  const res = await api.get(`/sales/purchase-liquidations/${id}/xml`, { responseType: 'blob' })
  const blob = new Blob([res.data], { type: 'application/xml' })
  const link = document.createElement('a')
  link.href = window.URL.createObjectURL(blob)
  link.download = accessKey ? `${accessKey}.xml` : `LiquidacionCompra_${id}.xml`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(link.href)
}

export const getPurchaseLiquidationSriLog = async (id: number) => {
  const res = await api.get(`/sales/purchase-liquidations/${id}/sri-log`)
  return Array.isArray(res.data) ? res.data : []
}

export const resendPurchaseLiquidationEmail = async (id: number, email?: string) => {
  const res = await api.post(
    `/sales/purchase-liquidations/${id}/resend-email`,
    email ? { email } : {},
    { loadingMessage: 'Enviando liquidación por correo...' } as any,
  )
  return res.data as { status: string; recipient: string | null; message: string }
}
