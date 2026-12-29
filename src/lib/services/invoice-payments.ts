export interface InvoicePaymentDraft {
  formaPago: string
  total: number
  plazo?: number | null
  unidadTiempo?: string | null
}

export interface NormalizedInvoicePayment {
  formaPago: string
  total: number
  plazo?: number
  unidadTiempo?: string
}

export function normalizeInvoicePayments(
  payments: InvoicePaymentDraft[],
  invoiceTotal: number,
  fallbackPaymentMethod = '01',
): NormalizedInvoicePayment[] {
  const roundedTotal = Number(Number(invoiceTotal || 0).toFixed(2))
  if (!Array.isArray(payments) || payments.length === 0) {
    return [{ formaPago: fallbackPaymentMethod || '01', total: roundedTotal }]
  }

  return payments.map((p, idx) => ({
    formaPago: p.formaPago || fallbackPaymentMethod || '01',
    total:
      payments.length === 1 && idx === 0
        ? roundedTotal
        : Number(Number(p.total || 0).toFixed(2)),
    ...(Number(p.plazo || 0) > 0
      ? { plazo: Math.round(Number(p.plazo)), unidadTiempo: p.unidadTiempo || 'dias' }
      : {}),
  }))
}

export function validateInvoicePaymentsSum(
  payments: Array<{ total: number }>,
  invoiceTotal: number,
): { valid: boolean; sum: number; total: number; message?: string } {
  const sum = Number(payments.reduce((acc, p) => acc + Number(p.total || 0), 0).toFixed(2))
  const total = Number(Number(invoiceTotal || 0).toFixed(2))
  if (Math.abs(sum - total) > 0.01) {
    return {
      valid: false,
      sum,
      total,
      message: `La suma de las formas de pago ($${sum.toFixed(2)}) debe coincidir con el total ($${total.toFixed(2)}).`,
    }
  }
  return { valid: true, sum, total }
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
  const msg = apiErr?.response?.data?.message
  if (Array.isArray(msg)) {
    const joined = msg.filter(Boolean).join('. ').trim()
    if (joined) return joined
  } else if (typeof msg === 'string' && msg.trim()) {
    return msg.trim()
  }
  return fallback
}
