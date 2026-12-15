import { describe, expect, it } from 'vitest'
import type { TaxItem } from '@/services/taxes.service'
import { createInvoiceDetailRow } from '@/views/sales/invoice.types'
import { applyCatalogTaxesToInvoiceRow, syncRowTaxUnits } from '../invoice-line-taxes'

const iva15: TaxItem = {
  id: 1,
  code: 'IVA-15',
  type: 'IVA',
  sri_tax_code: '2',
  sri_percentage_code: '4',
  description: 'IVA 15%',
  percentage: 15,
  calculation_method: 'PERCENTAGE',
  base_type: 'MONETARY',
  unit_amount: 0,
  applies_to_vat_base: false,
  receives_prior_tax_base: true,
  calculation_order: 20,
  status: 'ACTIVO',
  is_default: true,
  verified: true,
}

const ice10: TaxItem = {
  id: 2,
  code: 'ICE-3051',
  type: 'ICE',
  sri_tax_code: '3',
  sri_percentage_code: '3051',
  description: 'ICE Bebidas',
  percentage: 10,
  calculation_method: 'PERCENTAGE',
  base_type: 'MONETARY',
  unit_amount: 0,
  applies_to_vat_base: true,
  receives_prior_tax_base: false,
  calculation_order: 10,
  status: 'ACTIVO',
  is_default: false,
  verified: false,
}

const irbpnr: TaxItem = {
  id: 3,
  code: 'IRBPNR-5001',
  type: 'IRBPNR',
  sri_tax_code: '5',
  sri_percentage_code: '5001',
  description: 'IRBPNR',
  percentage: 0,
  calculation_method: 'SPECIFIC_PER_UNIT',
  base_type: 'UNITS',
  unit_amount: 0.02,
  applies_to_vat_base: false,
  receives_prior_tax_base: false,
  calculation_order: 30,
  status: 'ACTIVO',
  is_default: false,
  verified: true,
}

describe('invoice-line-taxes', () => {
  it('precarga IVA y adicionales del artículo cuando tiene impuestos adicionales', () => {
    const row = createInvoiceDetailRow('ITEM', 1)
    const { warnings } = applyCatalogTaxesToInvoiceRow(
      row,
      { vat_tax_id: 1, extra_tax_ids: [2] },
      [iva15, ice10],
      'Bebida',
    )

    expect(warnings).toEqual([])
    expect(row.vat_tax_id).toBe(1)
    expect(row.extra_tax_ids).toEqual([2])
    expect(row.tax_units).toBeNull()
  })

  it('precarga solo IVA sin adicionales cuando el artículo no tiene adicionales', () => {
    const row = createInvoiceDetailRow('ITEM', 1)
    const { warnings } = applyCatalogTaxesToInvoiceRow(
      row,
      { vat_tax_id: 1, extra_tax_ids: [] },
      [iva15, ice10],
      'Servicio Básico',
    )

    expect(warnings).toEqual([])
    expect(row.vat_tax_id).toBe(1)
    expect(row.extra_tax_ids).toEqual([])
    expect(row.tax_units).toBeNull()
  })

  it('deja vat_tax_id en null y emite aviso si el IVA del artículo está deshabilitado o falta', () => {
    const row = createInvoiceDetailRow('ITEM', 1)
    const disabledIva: TaxItem = { ...iva15, id: 9, status: 'INACTIVO' }
    const { warnings } = applyCatalogTaxesToInvoiceRow(
      row,
      { vat_tax_id: 9, extra_tax_ids: [] },
      [iva15, disabledIva],
      'Artículo con IVA inactivo',
    )

    expect(row.vat_tax_id).toBeNull()
    expect(warnings.length).toBe(1)
    expect(warnings[0]).toContain('inactivo')
  })

  it('calcula tax_units por defecto como cantidad x tax_units_per_unit para impuesto por unidad', () => {
    const row = createInvoiceDetailRow('ITEM', 1)
    row.quantity = 3
    applyCatalogTaxesToInvoiceRow(
      row,
      { vat_tax_id: 1, extra_tax_ids: [3], tax_units_per_unit: 24 },
      [iva15, irbpnr],
      'Caja 24 Botellas',
    )

    expect(row.tax_units).toBe(72)
    expect(row.tax_units_per_unit).toBe(24)

    // Al cambiar cantidad sin edición manual, se recalcula
    row.quantity = 2
    syncRowTaxUnits(row, new Map([[1, iva15], [3, irbpnr]]))
    expect(row.tax_units).toBe(48)

    // Si el usuario edita manualmente, se respeta su valor
    row.tax_units = 50
    row.tax_units_manual = true
    row.quantity = 4
    syncRowTaxUnits(row, new Map([[1, iva15], [3, irbpnr]]))
    expect(row.tax_units).toBe(50)
  })
})
