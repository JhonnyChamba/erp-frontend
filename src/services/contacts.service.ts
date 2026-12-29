import { api } from '@/services/axios'

export interface CustomerItem {
  id: number
  company_id: number
  tipo_documento: string // e.g. '04'=RUC, '05'=Cédula, '06'=Pasaporte, '07'=Consumidor Final, '08'=Exterior
  num_document: string
  razon_social: string
  nombre_comercial?: string
  email: string
  telefono: string
  direccion: string
  ciudad?: string
  category_id?: number | null
  estado: 'activo' | 'inactivo'
  created_at: string
}

export interface ProviderItem {
  id: number
  company_id: number
  tipo_documento: string // e.g. '04'=RUC, '05'=Cédula, '06'=Pasaporte, '08'=Exterior
  num_document: string
  razon_social: string
  nombre_comercial?: string
  email: string
  telefono: string
  direccion: string
  forma_pago: 'contado' | 'credito_15' | 'credito_30' | 'credito_60' | 'transferencia'
  banco?: string
  num_cuenta?: string
  category_id?: number | null
  estado: 'activo' | 'inactivo'
  created_at: string
}

export interface SellerItem {
  id: number
  company_id: number
  tipo_documento: string // e.g. '05'=Cédula, '04'=RUC, '06'=Pasaporte
  num_document: string
  nombres: string
  apellidos: string
  email: string
  telefono: string
  direccion?: string
  comision_pct: number
  category_id?: number | null
  estado: 'activo' | 'inactivo'
  created_at: string
}

export type ContactCategoryType = 'CLIENTE' | 'PROVEEDOR' | 'VENDEDOR'

export interface ContactCategoryItem {
  id: number
  company_id: number
  code: string
  name: string
  category_type: ContactCategoryType
  description?: string
  status: boolean
  created_at: string
}

// Campos que acepta el backend al crear/editar (id, company_id y created_at los gestiona el servidor).
const CUSTOMER_FIELDS = ['tipo_documento', 'num_document', 'razon_social', 'nombre_comercial', 'email', 'telefono', 'direccion', 'ciudad', 'category_id', 'estado'] as const
const PROVIDER_FIELDS = ['tipo_documento', 'num_document', 'razon_social', 'nombre_comercial', 'email', 'telefono', 'direccion', 'forma_pago', 'banco', 'num_cuenta', 'category_id', 'estado'] as const
const SELLER_FIELDS = ['tipo_documento', 'num_document', 'nombres', 'apellidos', 'email', 'telefono', 'direccion', 'comision_pct', 'category_id', 'estado'] as const
const CATEGORY_FIELDS = ['code', 'name', 'category_type', 'description', 'status'] as const

const pick = (data: object, fields: readonly string[]) => {
  const source = data as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const f of fields) if (source[f] !== undefined) out[f] = source[f]
  return out
}

/**
 * Ejecuta la llamada y, si falla, lanza un Error con el mensaje que devolvió el backend
 * (las vistas muestran `err.message`). La empresa viaja en el header x-company-id y el backend
 * valida que el usuario pertenezca a ella.
 */
const request = async <T>(fn: () => Promise<{ data: T }>): Promise<T> => {
  try {
    return (await fn()).data
  } catch (err: any) {
    const message = err?.response?.data?.message
    throw new Error(Array.isArray(message) ? message.join('. ') : message || err?.message || 'Error de comunicación con el servidor')
  }
}

const withCompany = (companyId?: number) => (companyId ? { headers: { 'x-company-id': String(companyId) } } : {})

// ==========================================
// CLIENTES
// ==========================================
export const getCustomers = (companyId?: number): Promise<CustomerItem[]> => request(() => api.get('/customers', withCompany(companyId)))

export const getCustomerById = (id: number, companyId?: number): Promise<CustomerItem> => request(() => api.get(`/customers/${id}`, withCompany(companyId)))

export const createCustomer = (data: Partial<Omit<CustomerItem, 'id' | 'created_at'>>, companyId?: number): Promise<CustomerItem> =>
  request(() => api.post('/customers', pick(data, CUSTOMER_FIELDS), withCompany(companyId)))

export const updateCustomer = (id: number, data: Partial<CustomerItem>, companyId?: number): Promise<CustomerItem> =>
  request(() => api.patch(`/customers/${id}`, pick(data, CUSTOMER_FIELDS), withCompany(companyId)))

export const toggleCustomerStatus = (id: number, companyId?: number): Promise<CustomerItem> => request(() => api.patch(`/customers/${id}/toggle-status`, {}, withCompany(companyId)))

export const deleteCustomer = async (id: number, companyId?: number): Promise<boolean> => {
  await request(() => api.delete(`/customers/${id}`, withCompany(companyId)))
  return true
}

// ==========================================
// PROVEEDORES
// ==========================================
export const getProviders = (companyId?: number): Promise<ProviderItem[]> => request(() => api.get('/providers', withCompany(companyId)))

export const getProviderById = (id: number, companyId?: number): Promise<ProviderItem> => request(() => api.get(`/providers/${id}`, withCompany(companyId)))

export const createProvider = (data: Partial<Omit<ProviderItem, 'id' | 'created_at'>>, companyId?: number): Promise<ProviderItem> =>
  request(() => api.post('/providers', pick(data, PROVIDER_FIELDS), withCompany(companyId)))

export const updateProvider = (id: number, data: Partial<ProviderItem>, companyId?: number): Promise<ProviderItem> =>
  request(() => api.patch(`/providers/${id}`, pick(data, PROVIDER_FIELDS), withCompany(companyId)))

export const toggleProviderStatus = (id: number, companyId?: number): Promise<ProviderItem> => request(() => api.patch(`/providers/${id}/toggle-status`, {}, withCompany(companyId)))

export const deleteProvider = async (id: number, companyId?: number): Promise<boolean> => {
  await request(() => api.delete(`/providers/${id}`, withCompany(companyId)))
  return true
}

// ==========================================
// VENDEDORES
// ==========================================
export const getSellers = (companyId?: number): Promise<SellerItem[]> => request(() => api.get('/sellers', withCompany(companyId)))

export const getSellerById = (id: number, companyId?: number): Promise<SellerItem> => request(() => api.get(`/sellers/${id}`, withCompany(companyId)))

export const createSeller = (data: Partial<Omit<SellerItem, 'id' | 'created_at'>>, companyId?: number): Promise<SellerItem> =>
  request(() => api.post('/sellers', pick(data, SELLER_FIELDS), withCompany(companyId)))

export const updateSeller = (id: number, data: Partial<SellerItem>, companyId?: number): Promise<SellerItem> =>
  request(() => api.patch(`/sellers/${id}`, pick(data, SELLER_FIELDS), withCompany(companyId)))

export const toggleSellerStatus = (id: number, companyId?: number): Promise<SellerItem> => request(() => api.patch(`/sellers/${id}/toggle-status`, {}, withCompany(companyId)))

export const deleteSeller = async (id: number, companyId?: number): Promise<boolean> => {
  await request(() => api.delete(`/sellers/${id}`, withCompany(companyId)))
  return true
}

export const consultaDocumentoContacto = (identification: string, companyId?: number) =>
  api.get<{
    exists: boolean
    source?: 'SRI' | 'REGISTRO_CIVIL' | 'SRI / REGISTRO_CIVIL' | null
    isValidCedula: boolean
    isValidRuc?: boolean
    player?: any
    message?: string
  }>(
    `/providers/consulta-documento/${encodeURIComponent(identification.trim())}`,
    withCompany(companyId),
  )

// ==========================================
// CATEGORÍAS DE CONTACTOS
// ==========================================
export const getContactCategories = (
  type?: ContactCategoryType,
  companyId?: number,
): Promise<ContactCategoryItem[]> => {
  const cfg = withCompany(companyId) as { headers?: Record<string, string>; params?: Record<string, string> }
  if (type) cfg.params = { type }
  return request(() => api.get('/contact-categories', cfg))
}

export const createContactCategory = (
  data: Partial<Omit<ContactCategoryItem, 'id' | 'company_id' | 'created_at'>>,
  companyId?: number,
): Promise<ContactCategoryItem> =>
  request(() => api.post('/contact-categories', pick(data, CATEGORY_FIELDS), withCompany(companyId)))

export const updateContactCategory = (
  id: number,
  data: Partial<ContactCategoryItem>,
  companyId?: number,
): Promise<ContactCategoryItem> =>
  request(() => api.patch(`/contact-categories/${id}`, pick(data, CATEGORY_FIELDS), withCompany(companyId)))

export const toggleContactCategoryStatus = (
  id: number,
  companyId?: number,
): Promise<ContactCategoryItem> =>
  request(() => api.patch(`/contact-categories/${id}/toggle-status`, {}, withCompany(companyId)))

export const deleteContactCategory = async (id: number, companyId?: number): Promise<boolean> => {
  await request(() => api.delete(`/contact-categories/${id}`, withCompany(companyId)))
  return true
}

// ==========================================
// CARGA MASIVA DE CONTACTOS Y CATEGORÍAS
// ==========================================
export interface ContactBulkFileMeta {
  fileName: string
  mimeType?: string
  fileBase64: string
}

export interface ContactBulkUploadError {
  row: number
  code: string
  name: string
  message: string
}

export interface ContactBulkUploadResult<T> {
  createdCount: number
  skippedCount: number
  created: T[]
  errors: ContactBulkUploadError[]
}

export interface BulkContactCategoryRow {
  code?: string
  name: string
  category_type: ContactCategoryType
  description?: string
}

export interface BulkCustomerRow {
  tipo_documento: string
  num_document: string
  razon_social: string
  nombre_comercial?: string
  email?: string
  telefono?: string
  direccion?: string
  ciudad?: string
  category?: string
}

export interface BulkProviderRow {
  tipo_documento: string
  num_document: string
  razon_social: string
  nombre_comercial?: string
  email?: string
  telefono?: string
  direccion?: string
  forma_pago?: string
  banco?: string
  num_cuenta?: string
  category?: string
}

export interface BulkSellerRow {
  tipo_documento: string
  num_document: string
  nombres: string
  apellidos: string
  email?: string
  telefono?: string
  direccion?: string
  comision_pct?: number
  category?: string
}

export const bulkCreateContactCategories = (
  categories: BulkContactCategoryRow[],
  companyId?: number,
  file?: ContactBulkFileMeta | null,
): Promise<ContactBulkUploadResult<ContactCategoryItem>> =>
  request(() =>
    api.post(
      '/contact-categories/bulk',
      {
        ...(file ? { fileName: file.fileName, mimeType: file.mimeType, fileBase64: file.fileBase64 } : {}),
        categories,
      },
      withCompany(companyId),
    ),
  )

export const bulkCreateCustomers = (
  customers: BulkCustomerRow[],
  companyId?: number,
  file?: ContactBulkFileMeta | null,
): Promise<ContactBulkUploadResult<CustomerItem>> =>
  request(() =>
    api.post(
      '/customers/bulk',
      {
        ...(file ? { fileName: file.fileName, mimeType: file.mimeType, fileBase64: file.fileBase64 } : {}),
        customers,
      },
      withCompany(companyId),
    ),
  )

export const bulkCreateProviders = (
  providers: BulkProviderRow[],
  companyId?: number,
  file?: ContactBulkFileMeta | null,
): Promise<ContactBulkUploadResult<ProviderItem>> =>
  request(() =>
    api.post(
      '/providers/bulk',
      {
        ...(file ? { fileName: file.fileName, mimeType: file.mimeType, fileBase64: file.fileBase64 } : {}),
        providers,
      },
      withCompany(companyId),
    ),
  )

export const bulkCreateSellers = (
  sellers: BulkSellerRow[],
  companyId?: number,
  file?: ContactBulkFileMeta | null,
): Promise<ContactBulkUploadResult<SellerItem>> =>
  request(() =>
    api.post(
      '/sellers/bulk',
      {
        ...(file ? { fileName: file.fileName, mimeType: file.mimeType, fileBase64: file.fileBase64 } : {}),
        sellers,
      },
      withCompany(companyId),
    ),
  )
