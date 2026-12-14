import type { TaxItem } from '@/services/taxes.service'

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

export interface DynamicInvoiceLineInput {
  quantity: number | string | null | undefined
  unit_price: number | string | null | undefined
  discount?: number | string | null | undefined
  tax_units?: number | string | null | undefined
  applied_taxes: readonly TaxItem[]
}

export interface DynamicDetailTaxResult {
  tax_id: number
  type: string
  description: string
  sri_tax_code: string
  tax_code: string
  tax_rate: number
  tax_base: number
  tax_value: number
  base_type: 'MONETARY' | 'UNITS'
  tax_units: number | null
}

export interface DynamicLineCalculationResult {
  raw_subtotal: number
  subtotal: number
  tax_total: number
  total: number
  taxes: DynamicDetailTaxResult[]
}

export interface DynamicHeaderTaxResult {
  type: string
  description: string
  sri_tax_code: string
  tax_code: string
  tax_rate: number
  tax_base: number
  tax_value: number
  base_type: 'MONETARY' | 'UNITS'
}

export interface DynamicInvoiceCalculationResult {
  lines: DynamicLineCalculationResult[]
  header_taxes: DynamicHeaderTaxResult[]
  subtotal: number
  discount_total: number
  tax_total: number
  total: number
}

export function roundMoney(value: number): number {
  return Number((Number.isFinite(value) ? value : 0).toFixed(2))
}

/**
 * Calcula los impuestos de una línea de factura usando las reglas dinámicas del catálogo (`tab_taxes`),
 * replicando exactamente `tax-calculation.util.ts` del backend.
 */
export function calculateDynamicInvoiceLine(
  line: DynamicInvoiceLineInput,
): DynamicLineCalculationResult {
  const qty = Number(line.quantity || 0)
  const unitPrice = Number(line.unit_price || 0)
  const discount = Number(line.discount || 0)

  const rawSubtotal = Math.max(0, qty * unitPrice - discount)
  const subtotal = roundMoney(rawSubtotal)

  const sortedRules = [...(line.applied_taxes || [])].sort(
    (a, b) =>
      Number(a.calculation_order || 0) - Number(b.calculation_order || 0) ||
      Number(a.id || 0) - Number(b.id || 0),
  )

  let extraVatBase = 0
  let lineTaxTotal = 0
  const taxes: DynamicDetailTaxResult[] = []

  for (const rule of sortedRules) {
    const isSpecific = String(rule.calculation_method || '').toUpperCase() === 'SPECIFIC_PER_UNIT'
    const baseType: 'MONETARY' | 'UNITS' =
      String(rule.base_type || '').toUpperCase() === 'UNITS' ? 'UNITS' : 'MONETARY'
    let baseRaw = 0
    let taxRate = 0
    let taxValue = 0
    let taxUnits: number | null = null

    if (isSpecific) {
      const hasUnits =
        line.tax_units !== undefined && line.tax_units !== null && String(line.tax_units) !== ''
      const units = Math.max(0, hasUnits ? Number(line.tax_units) : qty)
      baseRaw = baseType === 'UNITS' ? units : rawSubtotal
      taxRate = Number(rule.unit_amount || 0)
      taxValue = roundMoney(units * taxRate)
      taxUnits = roundMoney(units)
    } else {
      baseRaw = rule.receives_prior_tax_base ? rawSubtotal + extraVatBase : rawSubtotal
      taxRate = Number(rule.percentage || 0)
      taxValue = roundMoney((baseRaw * taxRate) / 100)
    }

    if (rule.applies_to_vat_base) {
      extraVatBase += taxValue
    }

    lineTaxTotal += taxValue
    taxes.push({
      tax_id: rule.id,
      type: rule.type,
      description: rule.description,
      sri_tax_code: rule.sri_tax_code,
      tax_code: rule.sri_percentage_code,
      tax_rate: taxRate,
      tax_base: roundMoney(baseRaw),
      tax_value: taxValue,
      base_type: baseType,
      tax_units: taxUnits,
    })
  }

  return {
    raw_subtotal: rawSubtotal,
    subtotal,
    tax_total: roundMoney(lineTaxTotal),
    total: roundMoney(rawSubtotal + lineTaxTotal),
    taxes,
  }
}

export function calculateDynamicInvoiceTotals(
  lines: readonly DynamicInvoiceLineInput[],
): DynamicInvoiceCalculationResult {
  const calculatedLines = lines.map((l) => calculateDynamicInvoiceLine(l))

  let rawSubtotalSum = 0
  let discountSum = 0
  let taxSum = 0

  const headerMap = new Map<string, DynamicHeaderTaxResult>()

  lines.forEach((input, idx) => {
    const calc = calculatedLines[idx]!
    rawSubtotalSum += calc.raw_subtotal
    discountSum += Number(input.discount || 0)
    taxSum += calc.tax_total

    for (const t of calc.taxes) {
      const key = `${t.type}|${t.sri_tax_code}|${t.tax_code}|${Number(t.tax_rate).toFixed(4)}|${t.base_type}`
      const cur = headerMap.get(key) || {
        type: t.type,
        description: t.description,
        sri_tax_code: t.sri_tax_code,
        tax_code: t.tax_code,
        tax_rate: t.tax_rate,
        tax_base: 0,
        tax_value: 0,
        base_type: t.base_type,
      }
      cur.tax_base = roundMoney(cur.tax_base + t.tax_base)
      cur.tax_value = roundMoney(cur.tax_value + t.tax_value)
      headerMap.set(key, cur)
    }
  })

  return {
    lines: calculatedLines,
    header_taxes: [...headerMap.values()],
    subtotal: roundMoney(rawSubtotalSum),
    discount_total: roundMoney(discountSum),
    tax_total: roundMoney(taxSum),
    total: roundMoney(rawSubtotalSum + taxSum),
  }
}

// =========================================================================
// Cálculo legacy de tarifa única (Notas de Crédito, Compras, Liquidaciones - Fase 4)
// =========================================================================
export function calculateLineTotals(
  line: TaxableLineInput,
  defaultTaxRate: number = DEFAULT_TAX_RATE,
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

export function calculateDocumentTotals(
  lines: readonly TaxableLineInput[],
  defaultTaxRate: number = DEFAULT_TAX_RATE,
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
