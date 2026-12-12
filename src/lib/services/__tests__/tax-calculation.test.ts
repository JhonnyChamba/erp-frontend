import { describe, expect, it } from 'vitest'
import {
  calculateDocumentTotals,
  calculateLineTotals,
  roundMoney,
} from '../tax-calculation'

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
})
