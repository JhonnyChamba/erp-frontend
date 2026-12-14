import { describe, expect, it } from 'vitest'
import {
  calculateDocumentTotals,
  calculateDynamicInvoiceTotals,
  calculateLineTotals,
  roundMoney,
} from '../tax-calculation'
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
      company_id: 1,
      code: 'IVA-15',
      type: 'IVA',
      sri_tax_code: '2',
      sri_percentage_code: '4',
      description: 'IVA 15%',
      percentage: 15,
      calculation_method: 'PERCENTAGE',
      unit_amount: 0,
      applies_to_vat_base: false,
      receives_prior_tax_base: true,
      calculation_order: 20,
      status: 'ACTIVO',
      is_default: true,
    }
    const ice10: TaxItem = {
      id: 2,
      company_id: 1,
      code: 'ICE-3051',
      type: 'ICE',
      sri_tax_code: '3',
      sri_percentage_code: '3051',
      description: 'ICE Bebidas Azucaradas',
      percentage: 10,
      calculation_method: 'PERCENTAGE',
      unit_amount: 0,
      applies_to_vat_base: true,
      receives_prior_tax_base: false,
      calculation_order: 10,
      status: 'ACTIVO',
      is_default: false,
    }
    const irbpnr: TaxItem = {
      id: 3,
      company_id: 1,
      code: 'IRBPNR-5001',
      type: 'IRBPNR',
      sri_tax_code: '5',
      sri_percentage_code: '5001',
      description: 'IRBPNR',
      percentage: 0,
      calculation_method: 'SPECIFIC_PER_UNIT',
      unit_amount: 0.02,
      applies_to_vat_base: false,
      receives_prior_tax_base: false,
      calculation_order: 30,
      status: 'ACTIVO',
      is_default: false,
    }
    const invented7: TaxItem = {
      id: 99,
      company_id: 1,
      code: 'IVA-7',
      type: 'IVA',
      sri_tax_code: '2',
      sri_percentage_code: '99',
      description: 'IVA 7%',
      percentage: 7,
      calculation_method: 'PERCENTAGE',
      unit_amount: 0,
      applies_to_vat_base: false,
      receives_prior_tax_base: true,
      calculation_order: 20,
      status: 'ACTIVO',
      is_default: false,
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
})
