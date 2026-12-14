export type ContactTab = 'clientes' | 'proveedores' | 'vendedores' | 'categorias'

export interface ContactFilterState {
  status: 'todos' | 'activo' | 'inactivo'
  docType: string
  categoryType: 'todos' | 'CLIENTE' | 'PROVEEDOR' | 'VENDEDOR'
  name: string
  doc: string
}

export interface DocTypeOption {
  value: string
  label: string
}

export interface CustomerFormState {
  tipo_documento: string
  num_document: string
  razon_social: string
  nombre_comercial: string
  email: string
  telefono: string
  direccion: string
  ciudad: string
  category_id: number | null
  estado: 'activo' | 'inactivo'
}

export interface ProviderFormState {
  tipo_documento: string
  num_document: string
  razon_social: string
  nombre_comercial: string
  email: string
  telefono: string
  direccion: string
  forma_pago: 'contado' | 'credito_15' | 'credito_30' | 'credito_60' | 'transferencia'
  banco: string
  num_cuenta: string
  category_id: number | null
  estado: 'activo' | 'inactivo'
}

export interface SellerFormState {
  tipo_documento: string
  num_document: string
  nombres: string
  apellidos: string
  email: string
  telefono: string
  direccion: string
  comision_pct: number
  category_id: number | null
  estado: 'activo' | 'inactivo'
}

export interface ContactCategoryFormState {
  code: string
  name: string
  category_type: 'CLIENTE' | 'PROVEEDOR' | 'VENDEDOR'
  description: string
  status: boolean
}

export function formatPaymentTermLabel(term?: string): string {
  switch (term) {
    case 'contado':
      return 'Contado'
    case 'credito_15':
      return 'Crédito 15 días'
    case 'credito_30':
      return 'Crédito 30 días'
    case 'credito_60':
      return 'Crédito 60 días'
    case 'transferencia':
      return 'Transferencia'
    default:
      return term || 'Contado'
  }
}
