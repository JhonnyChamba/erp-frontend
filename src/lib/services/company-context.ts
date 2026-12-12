export function getActiveCompanyId(fallbackCompanyId?: number | string | null): number {
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      const companyObj = parsed?.company as Record<string, unknown> | undefined
      const id = Number(parsed?.companyId || companyObj?.id || parsed?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {
    // ignore storage parse error
  }
  const fallback = Number(fallbackCompanyId)
  return !Number.isNaN(fallback) && fallback > 0 ? fallback : 1
}

export function getActiveBranchId(): number | null {
  try {
    const raw = localStorage.getItem('selectedBranch')
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      const id = Number(parsed?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {
    // ignore storage parse error
  }
  return null
}
