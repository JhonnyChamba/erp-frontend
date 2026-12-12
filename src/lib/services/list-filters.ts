export type PeriodFilterValue = 'ALL' | 'THIS_MONTH' | 'LAST_30' | 'THIS_YEAR'

export interface FilterOption {
  value: string
  label: string
}

export const PERIOD_FILTER_OPTIONS: FilterOption[] = [
  { value: 'ALL', label: 'Período: Todos' },
  { value: 'THIS_MONTH', label: 'Este mes' },
  { value: 'LAST_30', label: 'Últimos 30 días' },
  { value: 'THIS_YEAR', label: 'Este año' },
]

export const matchesPeriodFilter = (
  dateValue: string | undefined | null,
  period: string,
  referenceDate: Date = new Date(),
): boolean => {
  if (period === 'ALL' || !dateValue) return true
  const issueDate = new Date(dateValue)
  if (Number.isNaN(issueDate.getTime())) return true

  const currentYear = referenceDate.getFullYear()
  const currentMonth = referenceDate.getMonth()

  if (period === 'THIS_MONTH') {
    return issueDate.getFullYear() === currentYear && issueDate.getMonth() === currentMonth
  }
  if (period === 'THIS_YEAR') {
    return issueDate.getFullYear() === currentYear
  }
  if (period === 'LAST_30') {
    const thirtyDaysAgo = new Date(referenceDate.getTime() - 30 * 24 * 60 * 60 * 1000)
    return issueDate >= thirtyDaysAgo
  }
  return true
}

export const paginateItems = <T>(items: T[], page: number, pageSize: number): T[] => {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  return items.slice(start, start + pageSize)
}
