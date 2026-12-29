import { describe, expect, it } from 'vitest'
import {
  extractApiErrorMessage,
  normalizeInvoicePayments,
  validateInvoicePaymentsSum,
} from '../invoice-payments'

describe('invoice-payments', () => {
  it('genera un único pago por defecto cuando no hay filas de pago', () => {
    const result = normalizeInvoicePayments([], 115.5, '20')
    expect(result).toEqual([{ formaPago: '20', total: 115.5 }])
  })

  it('ajusta automáticamente el monto al total cuando hay una sola forma de pago', () => {
    const result = normalizeInvoicePayments(
      [{ formaPago: '19', total: 10, plazo: 30, unidadTiempo: 'dias' }],
      230,
    )
    expect(result).toEqual([
      { formaPago: '19', total: 230, plazo: 30, unidadTiempo: 'dias' },
    ])
  })

  it('conserva múltiples formas de pago con plazos y valida que sumen el total', () => {
    const normalized = normalizeInvoicePayments(
      [
        { formaPago: '01', total: 100 },
        { formaPago: '19', total: 130, plazo: 60, unidadTiempo: 'dias' },
      ],
      230,
    )
    expect(validateInvoicePaymentsSum(normalized, 230)).toEqual({
      valid: true,
      sum: 230,
      total: 230,
    })

    const mismatch = validateInvoicePaymentsSum(normalized, 250)
    expect(mismatch.valid).toBe(false)
    expect(mismatch.message).toContain('$230.00')
    expect(mismatch.message).toContain('$250.00')
  })

  it('extrae mensajes de validación del backend tanto string como string[]', () => {
    expect(
      extractApiErrorMessage(
        { response: { data: { message: ['Identificación inválida', 'Total supera 50.00'] } } },
        'Error genérico',
      ),
    ).toBe('Identificación inválida. Total supera 50.00')

    expect(
      extractApiErrorMessage(
        { response: { data: { message: 'Consumidor final no puede superar $50.00' } } },
        'Error genérico',
      ),
    ).toBe('Consumidor final no puede superar $50.00')

    expect(extractApiErrorMessage(new Error('Network'), 'Error al emitir la factura')).toBe(
      'Error al emitir la factura',
    )
  })
})
