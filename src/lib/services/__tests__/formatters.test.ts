import { describe, expect, it } from 'vitest'
import { formatDateShort, formatMoney, formatSequential } from '../formatters'

describe('formatters', () => {
  it('formats money with 2 decimals', () => {
    expect(formatMoney(12.5)).toBe('$12.50')
    expect(formatMoney('0')).toBe('$0.00')
    expect(formatMoney(null)).toBe('$0.00')
  })

  it('formats short dates safely', () => {
    expect(formatDateShort('2026-12-11T10:20:30Z')).toBe('2026-12-11')
    expect(formatDateShort(null)).toBe('-')
  })

  it('formats SRI document numbers with zero-padding', () => {
    expect(formatSequential('1', '2', 45)).toBe('001-002-000000045')
  })
})
