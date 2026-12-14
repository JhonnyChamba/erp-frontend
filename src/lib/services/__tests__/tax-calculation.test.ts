import { describe, expect, it } from 'vitest'
import {
  calculateDocumentTotals,
  calculateDynamicInvoiceTotals,
  calculateLineTotals,
  roundMoney,
} from '../tax-calculation'
import { generateRideA4Html, generateRideTicketHtml } from '@/utils/sri-ride'
import type { TaxItem } from '@/services/taxes.service'

describe('tax-calculation', () => {
  it('rounds money cleanly to 2 decimals', () => {
    expect(roundMoney(10.125)).toBe(10.13)
    expect(roundMoney(Number.NaN)).toBe(0)
  })

  it('calculates line totals with IVA 15% and discount without intermediate subtotal rounding', () => {
    const line = calculateLineTotals({
      quantity: 3,
      unit_price: 10.33,
      discount: 1,
      tax_rate: 15,
    })
    // 3 * 10.33 - 1 = 29.99; IVA = 29.99 * 0.15 = 4.4985 -> 4.50; total = 34.49
    expect(line.subtotal).toBeCloseTo(29.99, 4)
    expect(line.taxValue).toBe(4.5)
    expect(line.total).toBe(34.49)
  })

  it('groups taxed lines by rate and separates 0% lines', () => {
    const totals = calculateDocumentTotals([
      { quantity: 2, unit_price: 10, discount: 0, tax_rate: 15 },
      { quantity: 1, unit_price: 5, discount: 0, tax_rate: 0 },
      { quantity: 1, unit_price: 20, discount: 2, tax_rate: 5 },
    ])

    expect(totals.subtotalTaxable).toBe(38)
    expect(totals.subtotalZero).toBe(5)
    expect(totals.discountTotal).toBe(2)
    expect(totals.taxTotal).toBe(3.9) // 3.00 (15%) + 0.90 (5%)
    expect(totals.grandTotal).toBe(46.9)
    expect(totals.taxedByRate).toEqual([
      { rate: 15, base: 20, tax: 3 },
      { rate: 5, base: 18, tax: 0.9 },
    ])
  })

  it('calculates dynamic multi-tax invoice lines (ICE -> IVA, IRBPNR independent, invented tax)', () => {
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
      description: 'ICE Bebidas Azucaradas',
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
    const invented7: TaxItem = {
      id: 99,
      code: 'IVA-7',
      type: 'IVA',
      sri_tax_code: '2',
      sri_percentage_code: '99',
      description: 'IVA 7%',
      percentage: 7,
      calculation_method: 'PERCENTAGE',
      base_type: 'MONETARY',
      unit_amount: 0,
      applies_to_vat_base: false,
      receives_prior_tax_base: true,
      calculation_order: 20,
      status: 'ACTIVO',
      is_default: false,
      verified: true,
    }

    // Línea 1: 1 x 100 + ICE 10% (10) + IVA 15% (16.50) + IRBPNR (tax_units=5 -> 0.10) = 126.60
    // Línea 2: 1 x 100 + IVA 7% (7.00) = 107.00
    const res = calculateDynamicInvoiceTotals([
      { quantity: 1, unit_price: 100, tax_units: 5, applied_taxes: [iva15, irbpnr, ice10] },
      { quantity: 1, unit_price: 100, applied_taxes: [invented7] },
    ])

    expect(res.subtotal).toBe(200)
    expect(res.tax_total).toBe(33.6)
    expect(res.total).toBe(233.6)
    expect(res.header_taxes.map((h) => h.description)).toEqual([
      'ICE Bebidas Azucaradas',
      'IVA 15%',
      'IRBPNR',
      'IVA 7%',
    ])
  })

  it('handles ICE específico with tax_units for both base_type MONETARY and UNITS, and formats RIDE accordingly', () => {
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
    const iceSpecificMonetary: TaxItem = {
      id: 10,
      code: 'ICE-3680',
      type: 'ICE',
      sri_tax_code: '3',
      sri_percentage_code: '3680',
      description: 'ICE Fundas Plásticas',
      percentage: 0,
      calculation_method: 'SPECIFIC_PER_UNIT',
      base_type: 'MONETARY',
      unit_amount: 0.1,
      applies_to_vat_base: true,
      receives_prior_tax_base: false,
      calculation_order: 10,
      status: 'ACTIVO',
      is_default: false,
      verified: false,
    }
    const iceSpecificUnits: TaxItem = { ...iceSpecificMonetary, base_type: 'UNITS' }

    const resMonetary = calculateDynamicInvoiceTotals([
      { quantity: 2, unit_price: 25, tax_units: 24, applied_taxes: [iceSpecificMonetary, iva15] },
    ])
    const resUnits = calculateDynamicInvoiceTotals([
      { quantity: 2, unit_price: 25, tax_units: 24, applied_taxes: [iceSpecificUnits, iva15] },
    ])

    // Monetary base_type: tax_base = 50.00 (monetary subtotal), tax_units = 24, tax_value = 2.40
    expect(resMonetary.lines[0]!.taxes[0]!.tax_base).toBe(50)
    expect(resMonetary.lines[0]!.taxes[0]!.tax_units).toBe(24)
    expect(resMonetary.lines[0]!.taxes[0]!.tax_value).toBe(2.4)

    // Units base_type: tax_base = 24.00 (units), tax_units = 24, tax_value = 2.40
    expect(resUnits.lines[0]!.taxes[0]!.tax_base).toBe(24)
    expect(resUnits.lines[0]!.taxes[0]!.tax_units).toBe(24)
    expect(resUnits.lines[0]!.taxes[0]!.tax_value).toBe(2.4)

    const company = { business_name: 'EMPRESA PRUEBA', ruc: '1790011223001' }
    const a4Units = generateRideA4Html(
      {
        document_type: '01',
        full_number: '001-001-000000001',
        issue_date: '2026-12-14',
        subtotal: resUnits.subtotal,
        discount: 0,
        tax_total: resUnits.tax_total,
        total: resUnits.total,
        taxes: resUnits.header_taxes,
        details: [],
      },
      company,
    )
    const ticketUnits = generateRideTicketHtml(
      {
        document_type: '01',
        full_number: '001-001-000000001',
        issue_date: '2026-12-14',
        subtotal: resUnits.subtotal,
        discount: 0,
        tax_total: resUnits.tax_total,
        total: resUnits.total,
        taxes: resUnits.header_taxes,
        details: [],
      },
      company,
    )

    expect(a4Units).toContain('24.00 unid.')
    expect(ticketUnits).toContain('24.00 unid.')

    const a4Monetary = generateRideA4Html(
      {
        document_type: '01',
        full_number: '001-001-000000002',
        issue_date: '2026-12-14',
        subtotal: resMonetary.subtotal,
        discount: 0,
        tax_total: resMonetary.tax_total,
        total: resMonetary.total,
        taxes: resMonetary.header_taxes,
        details: [],
      },
      company,
    )
    expect(a4Monetary).not.toContain('24.00 unid.')
    expect(a4Monetary).toContain('50.00')
  })
})
