export const DEFAULT_TAX_RATE = 15

export interface TaxableLineInput {
  quantity: number | string | null | undefined
  unit_price: number | string | null | undefined
  discount?: number | string | null | undefined
  tax_rate?: number | string | null | undefined
}

export interface CalculatedLineTotals {
  quantity: number
  unitPrice: number
  discount: number
  taxRate: number
  subtotal: number
  taxValue: number
  total: number
}

export interface TaxRateGroup {
  rate: number
  base: number
  tax: number
}

export interface DocumentTotals {
  subtotalTaxable: number
  subtotalZero: number
  subtotalTotal: number
  discountTotal: number
  taxTotal: number
  grandTotal: number
  taxedByRate: TaxRateGroup[]
}

export function roundMoney(value: number): number {
  return Number((Number.isFinite(value) ? value : 0).toFixed(2))
}

/**
 * Calcula los importes de una línea replicando exactamente la lógica y el redondeo del backend:
 * - La base de línea (qty * unitPrice - discount) NO se redondea de forma intermedia.
 * - El IVA de la línea sí se redondea a 2 decimales con toFixed(2).
 */
export function calculateLineTotals(
  line: TaxableLineInput,
  defaultTaxRate: number = DEFAULT_TAX_RATE
): CalculatedLineTotals {
  const quantity = Number(line.quantity || 0)
  const unitPrice = Number(line.unit_price || 0)
  const discount = Number(line.discount || 0)
  const taxRate = Number(line.tax_rate ?? defaultTaxRate)

  const subtotal = Math.max(0, quantity * unitPrice - discount)
  const taxValue = roundMoney((subtotal * taxRate) / 100)
  const total = roundMoney(subtotal + taxValue)

  return {
    quantity,
    unitPrice,
    discount,
    taxRate,
    subtotal,
    taxValue,
    total,
  }
}

/**
 * Calcula los totales del comprobante y el desglose por tarifa gravada
 * replicando exactamente `InvoiceService` / `CreditNoteService` del backend.
 */
export function calculateDocumentTotals(
  lines: readonly TaxableLineInput[],
  defaultTaxRate: number = DEFAULT_TAX_RATE
): DocumentTotals {
  let subtotalTaxable = 0
  let subtotalZero = 0
  let discountTotal = 0
  let taxTotal = 0
  const byRate = new Map<number, { base: number; tax: number }>()

  for (const line of lines) {
    const calculated = calculateLineTotals(line, defaultTaxRate)
    discountTotal += calculated.discount
    taxTotal += calculated.taxValue

    if (calculated.taxRate > 0) {
      subtotalTaxable += calculated.subtotal
      const group = byRate.get(calculated.taxRate) || { base: 0, tax: 0 }
      group.base += calculated.subtotal
      group.tax += calculated.taxValue
      byRate.set(calculated.taxRate, group)
    } else {
      subtotalZero += calculated.subtotal
    }
  }

  const subtotalTotal = roundMoney(subtotalTaxable + subtotalZero)
  const grandTotal = roundMoney(subtotalTaxable + subtotalZero + taxTotal)

  const taxedByRate: TaxRateGroup[] = [...byRate.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([rate, group]) => ({
      rate,
      base: roundMoney(group.base),
      tax: roundMoney(group.tax),
    }))

  return {
    subtotalTaxable: roundMoney(subtotalTaxable),
    subtotalZero: roundMoney(subtotalZero),
    subtotalTotal,
    discountTotal: roundMoney(discountTotal),
    taxTotal: roundMoney(taxTotal),
    grandTotal,
    taxedByRate,
  }
}
