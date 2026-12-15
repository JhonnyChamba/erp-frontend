import type { TaxItem } from '@/services/taxes.service'
import type { InvoiceDetailRowForm } from '@/views/sales/invoice.types'

export interface CatalogTaxSource {
  name?: string
  vat_tax_id?: number | null
  vatTaxId?: number | null
  extra_tax_ids?: number[]
  extraTaxIds?: number[]
  tax_units_per_unit?: number
  taxUnitsPerUnit?: number
}

export interface ApplyCatalogTaxesResult {
  warnings: string[]
}

export function hasSpecificPerUnitTax(
  taxIds: readonly number[],
  taxById: ReadonlyMap<number, TaxItem>,
): boolean {
  return taxIds.some((id) => taxById.get(id)?.calculation_method === 'SPECIFIC_PER_UNIT')
}

export function computeDefaultTaxUnits(
  quantity: number,
  taxUnitsPerUnit: number,
): number {
  const qty = Number(quantity || 0)
  const factor = Number(taxUnitsPerUnit || 1)
  return Number((Math.max(0, qty) * Math.max(0.0001, factor)).toFixed(4))
}

export function applyCatalogTaxesToInvoiceRow(
  row: InvoiceDetailRowForm,
  source: CatalogTaxSource,
  activeTaxes: readonly TaxItem[],
  label: string,
): ApplyCatalogTaxesResult {
  const warnings: string[] = []
  const activeMap = new Map(
    activeTaxes.filter((t) => t.status === 'ACTIVO').map((t) => [t.id, t]),
  )

  const vatId = source.vat_tax_id ?? source.vatTaxId ?? null
  if (vatId && activeMap.has(vatId)) {
    row.vat_tax_id = vatId
  } else {
    row.vat_tax_id = null
    warnings.push(
      `El impuesto IVA de "${label}" no está configurado o está inactivo. Selecciona un IVA manualmente.`,
    )
  }

  const rawExtras = Array.isArray(source.extra_tax_ids ?? source.extraTaxIds)
    ? (source.extra_tax_ids ?? source.extraTaxIds ?? [])
    : []
  const validExtras = rawExtras.filter((id) => activeMap.has(id))
  if (validExtras.length < rawExtras.length) {
    warnings.push(
      `Uno o más impuestos adicionales de "${label}" están inactivos y fueron omitidos.`,
    )
  }
  row.extra_tax_ids = validExtras

  const factor = Number(source.tax_units_per_unit ?? source.taxUnitsPerUnit ?? 1)
  row.tax_units_per_unit = Number.isFinite(factor) && factor > 0 ? factor : 1
  row.tax_units_manual = false

  syncRowTaxUnits(row, activeMap)
  return { warnings }
}

export function syncRowTaxUnits(
  row: InvoiceDetailRowForm,
  activeTaxById: ReadonlyMap<number, TaxItem>,
): void {
  const allIds = [row.vat_tax_id, ...(row.extra_tax_ids || [])].filter(
    (id): id is number => Boolean(id),
  )
  const needsUnits = hasSpecificPerUnitTax(allIds, activeTaxById)
  if (!needsUnits) {
    row.tax_units = null
    row.tax_units_manual = false
    return
  }
  if (!row.tax_units_manual) {
    row.tax_units = computeDefaultTaxUnits(row.quantity, row.tax_units_per_unit || 1)
  }
}
