export type InventoryTab =
  | 'articulos'
  | 'servicios'
  | 'subcontratacion'
  | 'categorias'
  | 'bodegas'
  | 'kardex'

export interface TaxOption {
  value: number
  label: string
  sublabel?: string
  calculation_method?: string
  verified?: boolean
}

export interface SelectOptionItem {
  value: number
  label: string
  sublabel?: string
}

export interface InventoryItemForm {
  code: string
  sku: string
  name: string
  categoryId: number | null
  category: string
  warehouseId: number | null
  unit: string
  costPrice: number
  salePrice: number
  vat_tax_id: number | null
  extra_tax_ids: number[]
  tax_units_per_unit: number
  stockCurrent: number
  stockMin: number
  location: string
  description: string
  status: boolean
}

export interface InventoryServiceForm {
  code: string
  name: string
  categoryId: number | null
  category: string
  unit: string
  costPrice: number
  salePrice: number
  vat_tax_id: number | null
  extra_tax_ids: number[]
  tax_units_per_unit: number
  estimatedDuration: string
  description: string
  status: boolean
}

export interface InventorySubcontractForm {
  code: string
  name: string
  categoryId: number | null
  specialty: string
  contractorName: string
  contractorTaxId: string
  unit: string
  unitCost: number
  suggestedPrice: number
  includesMaterials: boolean
  vat_tax_id: number | null
  extra_tax_ids: number[]
  tax_units_per_unit: number
  description: string
  status: boolean
}

export interface InventoryCategoryForm {
  code: string
  name: string
  description: string
  category_type: 'PRODUCT' | 'SERVICE' | 'LABOR' | 'ALL'
  status: boolean
}

export interface InventoryWarehouseForm {
  code: string
  name: string
  address: string
  responsible: string
  phone: string
  isDefault: boolean
  status: boolean
}

export interface InventoryTransferForm {
  product_id: number | null
  from_warehouse_id: number | null
  to_warehouse_id: number | null
  quantity: number
  notes: string
}

export interface InventoryAdjustmentForm {
  product_id: number | null
  warehouse_id: number | null
  new_stock: number
  unit_cost: number | null | ''
  reason: string
}

export function formatMovementReason(reason?: string): string {
  switch (reason) {
    case 'OPENING':
      return 'Apertura Inicial'
    case 'PURCHASE':
      return 'Compra'
    case 'SALE':
      return 'Venta / Factura'
    case 'CUSTOMER_RETURN':
      return 'Devolución Cliente'
    case 'SUPPLIER_RETURN':
      return 'Devolución Proveedor'
    case 'ADJUSTMENT':
      return 'Ajuste Físico'
    case 'TRANSFER':
      return 'Transferencia'
    case 'REVERSAL':
      return 'Reversión'
    default:
      return reason || 'Movimiento'
  }
}
