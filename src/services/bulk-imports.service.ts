import { api } from '@/services/axios'

export interface BulkImportErrorEntry {
  row: number
  code?: string
  name?: string
  message: string
}

export interface BulkImportLogItem {
  id: number
  companyId: number
  module: string
  entityType: string
  fileName: string | null
  mimeType: string | null
  fileSize: number
  totalRows: number
  createdCount: number
  skippedCount: number
  errors: BulkImportErrorEntry[]
  createdBy: number | null
  createdUserName: string | null
  createdAt: string
}

export interface BulkImportListResponse {
  items: BulkImportLogItem[]
  total: number
}

const withCompany = (companyId?: number) =>
  companyId ? { headers: { 'x-company-id': String(companyId) } } : {}

export const getBulkImports = async (params: {
  companyId?: number
  module?: string
  entityType?: string
  page?: number
  limit?: number
}): Promise<BulkImportListResponse> => {
  const { data } = await api.get<BulkImportListResponse>('/bulk-imports', {
    ...withCompany(params.companyId),
    params: {
      ...(params.companyId ? { companyId: params.companyId } : {}),
      ...(params.module ? { module: params.module } : {}),
      ...(params.entityType ? { entityType: params.entityType } : {}),
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    },
  })
  return data
}

export const downloadBulkImportFile = async (
  id: number,
  fileName: string,
  companyId?: number,
): Promise<void> => {
  const response = await api.get<Blob>(`/bulk-imports/${id}/download`, {
    ...withCompany(companyId),
    params: companyId ? { companyId } : {},
    responseType: 'blob',
  })
  const blobUrl = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = fileName || `carga_masiva_${id}.xlsx`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(blobUrl)
}
