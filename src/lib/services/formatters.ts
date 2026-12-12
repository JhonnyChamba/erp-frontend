export function formatMoney(value: number | string | null | undefined): string {
  const num = Number(value ?? 0)
  const safe = Number.isFinite(num) ? num : 0
  return `$${safe.toFixed(2)}`
}

export function formatDateShort(value: string | Date | null | undefined): string {
  if (!value) return '-'
  const str = typeof value === 'string' ? value : value.toISOString()
  return str.slice(0, 10)
}

export function formatSequential(
  establishment?: string | null,
  emissionPoint?: string | null,
  sequential?: string | number | null,
): string {
  const est = String(establishment || '001').padStart(3, '0')
  const pto = String(emissionPoint || '001').padStart(3, '0')
  const seq = String(sequential ?? '0').padStart(9, '0')
  return `${est}-${pto}-${seq}`
}
