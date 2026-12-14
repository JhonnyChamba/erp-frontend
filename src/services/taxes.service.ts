import { api } from './axios'

export type TaxCalculationMethod = 'PERCENTAGE' | 'SPECIFIC_PER_UNIT'
export type TaxBaseType = 'MONETARY' | 'UNITS'

export interface TaxItem {
  id: number
  code: string
  type: string
  sri_tax_code: string
  sri_percentage_code: string
  description: string
  percentage: number
  calculation_method: TaxCalculationMethod | string
  base_type: TaxBaseType | string
  unit_amount: number
  applies_to_vat_base: boolean
  receives_prior_tax_base: boolean
  calculation_order: number
  status: 'ACTIVO' | 'INACTIVO'
  is_default: boolean
  verified: boolean
  deleted?: boolean
  created_at?: string
  updated_at?: string
}

export interface CreateTaxPayload {
  code: string
  type: string
  sri_tax_code: string
  sri_percentage_code: string
  description: string
  percentage?: number
  calculation_method?: TaxCalculationMethod
  base_type?: TaxBaseType
  unit_amount?: number
  applies_to_vat_base?: boolean
  receives_prior_tax_base?: boolean
  calculation_order?: number
  status?: string
  is_default?: boolean
  verified?: boolean
}

export interface UpdateTaxPayload {
  code?: string
  type?: string
  sri_tax_code?: string
  sri_percentage_code?: string
  description?: string
  percentage?: number
  calculation_method?: TaxCalculationMethod
  base_type?: TaxBaseType
  unit_amount?: number
  applies_to_vat_base?: boolean
  receives_prior_tax_base?: boolean
  calculation_order?: number
  status?: string
  is_default?: boolean
  verified?: boolean
}

export const getTaxes = async (params?: { active?: boolean }): Promise<TaxItem[]> => {
  const res = await api.get('/taxes', { params })
  return res.data
}

export const getTaxById = async (id: number): Promise<TaxItem> => {
  const res = await api.get(`/taxes/${id}`)
  return res.data
}

export const createTax = async (payload: CreateTaxPayload): Promise<TaxItem> => {
  const res = await api.post('/taxes', payload)
  return res.data
}

export const updateTax = async (id: number, payload: UpdateTaxPayload): Promise<TaxItem> => {
  const res = await api.patch(`/taxes/${id}`, payload)
  return res.data
}

export const toggleTaxStatus = async (id: number): Promise<TaxItem> => {
  const res = await api.patch(`/taxes/${id}/toggle-status`)
  return res.data
}

export const deleteTax = async (id: number): Promise<{ success: boolean; message?: string }> => {
  const res = await api.delete(`/taxes/${id}`)
  return res.data
}

export function resolveDefaultVatTax(taxes: readonly TaxItem[]): TaxItem | undefined {
  const activeVat = taxes.filter((t) => t.status === 'ACTIVO' && String(t.sri_tax_code) === '2')
  return (
    activeVat.find((t) => t.is_default) ||
    activeVat.find((t) => t.receives_prior_tax_base) ||
    activeVat[0]
  )
}
