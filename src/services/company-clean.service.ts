import { api } from './axios'

export type CompanyCleanStatus =
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'COMPLETED_WITH_ERRORS'
  | 'FAILED'

export interface CleanPlanTableItem {
  table: string
  module: string
  rows_before: number
  keep_by_default: boolean
  has_company_id: boolean
  depends_on: string[]
}

export interface CleanPlanResponse {
  company: {
    id: number
    business_name: string
    ruc: string
    sri_environment: string
  }
  has_in_progress: boolean
  authorized_sri_docs_count: number
  sri_production_warning: string | null
  cycles: string[][]
  tables: CleanPlanTableItem[]
  summary: {
    total_tables: number
    tables_to_clean: number
    rows_to_delete: number
  }
}

export interface CompanyCleanTableSummary {
  table: string
  module: string
  rows_before: number
  rows_deleted: number
}

export interface CompanyCleanHistoryItem {
  id: number
  code: string
  company_id: number
  company_name: string
  company_ruc: string
  user_id: number
  user_name: string
  status: CompanyCleanStatus
  started_at: string
  finished_at: string | null
  keep_tables: string[]
  summary: CompanyCleanTableSummary[]
  total_tables: number
  total_rows_deleted: number
  error_message: string | null
  created_at: string
}

export interface ExecuteCompanyCleanPayload {
  company_id: number
  keep_tables: string[]
  confirmation: string
  confirm_sri_production?: boolean
  reset_sequences?: boolean
}

export interface ListCleanHistoryParams {
  page?: number
  limit?: number
  company_id?: number
  status?: CompanyCleanStatus | ''
  from?: string
  to?: string
}

export interface CompanyCleanHistoryResponse {
  items: CompanyCleanHistoryItem[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
  stats: {
    total: number
    completed: number
    completed_with_errors: number
    failed: number
  }
}

export async function getCompanyCleanPlan(companyId: number): Promise<CleanPlanResponse> {
  const res = await api.get<CleanPlanResponse>('/company-clean/plan', {
    params: { company_id: companyId },
  })
  return res.data
}

export async function executeCompanyClean(
  payload: ExecuteCompanyCleanPayload,
): Promise<CompanyCleanHistoryItem> {
  const res = await api.post<CompanyCleanHistoryItem>('/company-clean/execute', payload)
  return res.data
}

export async function getCompanyCleanHistory(
  params?: ListCleanHistoryParams,
): Promise<CompanyCleanHistoryResponse> {
  const cleanParams: Record<string, string | number> = {}
  if (params?.page) cleanParams.page = params.page
  if (params?.limit) cleanParams.limit = params.limit
  if (params?.company_id) cleanParams.company_id = params.company_id
  if (params?.status) cleanParams.status = params.status
  if (params?.from) cleanParams.from = params.from
  if (params?.to) cleanParams.to = params.to
  const res = await api.get<CompanyCleanHistoryResponse>('/company-clean/history', {
    params: cleanParams,
  })
  return res.data
}

export async function getCompanyCleanHistoryDetail(
  id: number,
): Promise<CompanyCleanHistoryItem> {
  const res = await api.get<CompanyCleanHistoryItem>(`/company-clean/history/${id}`)
  return res.data
}

export function formatEcuadorDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('es-EC', {
    timeZone: 'America/Guayaquil',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d)
}
