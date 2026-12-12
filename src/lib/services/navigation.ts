import type { Component } from 'vue'
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  LayoutGrid,
  Package,
  Settings,
  ShoppingCart,
  Trophy,
  Users,
  Wrench,
} from 'lucide-vue-next'

export interface NavSubModule {
  id?: number | string
  code: string
  description: string
  url: string
  url_desc?: string
  icon?: string
}

export interface NavModule {
  id?: number | string
  code: string
  description: string
  url?: string
  icon?: string
  children?: NavSubModule[]
}

export interface SidebarSection {
  label: string
  modules: NavModule[]
}

export function resolveModuleIcon(mod: NavModule): Component {
  const code = (mod.code || '').toUpperCase()
  const desc = (mod.description || '').toLowerCase()
  if (code === 'MOD-001' || desc.includes('venta') || desc.includes('factur')) return FileText
  if (code === 'MOD-002' || desc.includes('compra')) return ShoppingCart
  if (code === 'MOD-003' || desc.includes('inventario')) return Package
  if (code === 'MOD-006' || desc.includes('configuraci')) return Settings
  if (code === 'MOD-007' || desc.includes('reporte')) return BarChart3
  if (code === 'MOD-010' || desc.includes('campeonato')) return Trophy
  if (desc.includes('cita') || desc.includes('agenda')) return Calendar
  if (desc.includes('servicio') || desc.includes('técnic')) return Wrench
  if (desc.includes('contacto') || desc.includes('cliente')) return Users
  if (desc.includes('talento') || desc.includes('emplead') || desc.includes('rrhh')) return Briefcase
  if (desc.includes('empresa') || desc.includes('sucursal')) return Building2
  if (desc.includes('caja') || desc.includes('banco') || desc.includes('pago')) return CreditCard
  return LayoutGrid
}

export const isInventoryMod = (mod: NavModule) =>
  mod.code === 'MOD-003' || mod.description?.toLowerCase().includes('inventario')

export const isPurchasesMod = (mod: NavModule) =>
  mod.code === 'MOD-002' || mod.description?.toLowerCase().includes('compra')

export const isSalesMod = (mod: NavModule) =>
  mod.code === 'MOD-001' ||
  mod.description?.toLowerCase().includes('venta') ||
  Boolean(mod.children?.some((s) => s.url?.toLowerCase().includes('venta')))

export const isCampeonatoMod = (mod: NavModule) =>
  mod.code === 'MOD-010' || mod.description?.toLowerCase().includes('campeonato')

export const isConfigMod = (mod: NavModule) =>
  mod.code === 'MOD-006' || mod.description?.toLowerCase().includes('configura')

export function getInventorySubItems(mod: NavModule): NavSubModule[] {
  return (mod.children || [])
    .filter(
      (s) =>
        !s.description?.toLowerCase().includes('configuraci') &&
        !s.url?.toLowerCase().includes('configuracion'),
    )
    .map((s) => {
      const item = { ...s }
      const low = (item.url || item.description || '').toLowerCase()
      if (low.includes('categor')) item.url = '/inventario?tab=categorias'
      else if (low.includes('bodega')) item.url = '/inventario?tab=bodegas'
      else if (low.includes('kardex')) item.url = '/inventario?tab=kardex'
      else if (low.includes('art')) item.url = '/inventario?tab=articulos'
      else if (low.includes('serv')) item.url = '/inventario?tab=servicios'
      else if (low.includes('subcon')) item.url = '/inventario?tab=subcontratacion'
      return item
    })
}

export function getPurchasesSubItems(mod: NavModule): NavSubModule[] {
  const children = (mod.children || []).map((s) => {
    const item = { ...s }
    if (
      item.url?.toLowerCase().includes('retencion') ||
      item.description?.toLowerCase().includes('retenci')
    ) {
      item.url = '/compras/retenciones'
    } else if (
      item.url?.toLowerCase().includes('liquidacion') ||
      item.description?.toLowerCase().includes('liquidaci')
    ) {
      item.url = '/compras/liquidaciones'
    } else if (!item.url || item.url === '#' || item.url === '/compras') {
      item.url = '/compras'
    }
    return item
  })
  if (!children.some((c) => String(c.url || '').includes('retenciones'))) {
    children.push({
      id: 'compras-retenciones',
      code: 'SUB-COM-RET',
      description: 'Retenciones',
      url: '/compras/retenciones',
    })
  }
  if (!children.some((c) => String(c.url || '').includes('liquidaciones'))) {
    children.push({
      id: 'compras-liquidaciones',
      code: 'SUB-COM-LIQ',
      description: 'Liquidaciones de Compra',
      url: '/compras/liquidaciones',
    })
  }
  return children
}

export function getSalesSubItems(mod: NavModule): NavSubModule[] {
  return (mod.children || [])
    .filter(
      (s) =>
        !s.description?.toLowerCase().includes('reporte') &&
        !s.url?.toLowerCase().includes('reporte'),
    )
    .map((s) => {
      const item = { ...s }
      const low = (item.url || item.description || '').toLowerCase()
      if (low.includes('puntos-emision') || low.includes('punto de emisi')) {
        item.url = '/ventas/puntos-emision'
      } else if (low.includes('notas-credito') || low.includes('nota de cr')) {
        item.url = '/ventas/notas-credito'
      } else if (low.includes('factura')) {
        item.url = '/ventas/facturas'
      }
      return item
    })
}

export function getConfigSubItems(mod: NavModule): NavSubModule[] {
  return (mod.children || []).map((s) => {
    const item = { ...s }
    const low = (item.url || item.description || '').toLowerCase()
    if (low.includes('empresa')) item.url = '/configuracion?tab=companies'
    else if (low.includes('usuario')) item.url = '/configuracion?tab=users'
    else if (low.includes('rol')) item.url = '/configuracion?tab=roles'
    else if (low.includes('sucursal') || low.includes('establecimiento')) {
      item.url = '/configuracion?tab=branches'
    }
    return item
  })
}

export function getCampeonatoSubItems(
  mod: NavModule,
  isSuper: boolean,
  allowedUrlsInput: string[],
): NavSubModule[] {
  const children = mod.children || []
  const operationalSubItems = [
    { code: 'SUB-CAMP-007', description: 'Inscripción de Equipos', url: '/campeonato?tab=teamRegistrations', tab: 'teamRegistrations' },
    { code: 'SUB-CAMP-008', description: 'Inscripción y Carnets', url: '/campeonato?tab=playerRegistrations', tab: 'playerRegistrations' },
    { code: 'SUB-CAMP-021', description: 'Transferencias de Jugadores', url: '/campeonato?tab=playerTransfers', tab: 'playerTransfers', hint: 'transferencias' },
    { code: 'SUB-CAMP-011', description: 'Partidos y Encuentros', url: '/campeonato?tab=matches', tab: 'matches' },
    { code: 'SUB-CAMP-017', description: 'Tabla de Posiciones & Goleadores', url: '/campeonato?tab=standings', tab: 'standings' },
    { code: 'SUB-CAMP-012', description: 'Sanciones y Disciplina', url: '/campeonato?tab=sanctions', tab: 'sanctions' },
    { code: 'SUB-CAMP-013', description: 'Pagos y Finanzas', url: '/campeonato?tab=payments', tab: 'payments' },
    { code: 'SUB-CAMP-018', description: 'Configuraciones', url: '/campeonato?tab=configuracion', tab: 'configuracion' },
  ]
  const configCodes = [
    'SUB-CAMP-001', 'SUB-CAMP-002', 'SUB-CAMP-003', 'SUB-CAMP-004', 'SUB-CAMP-005',
    'SUB-CAMP-006', 'SUB-CAMP-009', 'SUB-CAMP-010', 'SUB-CAMP-015', 'SUB-CAMP-016', 'SUB-CAMP-018',
  ]

  type OpItem = (typeof operationalSubItems)[number]
  const getChildOrderPos = (item: OpItem) => {
    if (children.length === 0) return Number.MAX_SAFE_INTEGER
    if (item.tab === 'configuracion') {
      const idx18 = children.findIndex((c) => c.code === 'SUB-CAMP-018')
      if (idx18 !== -1) return idx18
      const cfgIdx = children.findIndex((c) => configCodes.includes(c.code))
      return cfgIdx === -1 ? Number.MAX_SAFE_INTEGER : cfgIdx
    }
    const idx = children.findIndex(
      (c) =>
        c.code === item.code ||
        (c.url || '').toLowerCase().includes(item.tab.toLowerCase()) ||
        (item.hint ? (c.url || '').toLowerCase().includes(item.hint) : false),
    )
    return idx === -1 ? Number.MAX_SAFE_INTEGER : idx
  }

  if (isSuper || children.length === 0) {
    return [...operationalSubItems]
      .sort((a, b) => getChildOrderPos(a) - getChildOrderPos(b))
      .map(({ tab: _t, hint: _h, ...rest }) => rest)
  }

  const allowedCodes = children.map((c) => c.code)
  const allowedUrls = allowedUrlsInput
    .concat(children.map((c) => c.url_desc || c.url || ''))
    .map((u) => u.toLowerCase())

  return operationalSubItems
    .filter((item) => {
      if (item.tab === 'configuracion') {
        return (
          configCodes.some((code) => allowedCodes.includes(code)) ||
          allowedUrls.some((u) => u.includes('configuracion') || u.includes('campeonato')) ||
          allowedCodes.some((code) => code.startsWith('SUB-CAMP-'))
        )
      }
      return (
        allowedCodes.includes(item.code) ||
        allowedUrls.some(
          (u) =>
            u.includes(item.tab.toLowerCase()) ||
            (item.code && u.includes(item.code.toLowerCase())) ||
            (item.hint ? u.includes(item.hint) : false),
        )
      )
    })
    .sort((a, b) => getChildOrderPos(a) - getChildOrderPos(b))
    .map(({ tab: _t, hint: _h, ...rest }) => rest)
}

export function getDirectModuleUrl(mod: NavModule): string {
  if (mod.code === 'MOD-007' || mod.description?.toLowerCase().includes('reporte')) {
    return '/reportes'
  }
  return mod.url || (mod.children && mod.children[0]?.url) || '/dashboard'
}

export function isSubRouteActive(
  subUrl: string,
  currentPathInput: string,
  currentQuery: Record<string, unknown>,
): boolean {
  if (!subUrl) return false
  const parts = subUrl.split('?')
  const subPath = (parts[0] || '').toLowerCase()
  const subQuery = parts[1]
  const currentPath = currentPathInput.toLowerCase()

  if (currentPath !== subPath) return false

  if (subQuery) {
    const searchParams = new URLSearchParams(subQuery)
    const expectedTab = searchParams.get('tab')
    const currentTab =
      (currentQuery.tab as string) || (currentPath === '/configuracion' ? 'companies' : '')
    if (expectedTab && currentTab) {
      if (expectedTab.toLowerCase() === 'configuracion') {
        const configTabs = [
          'configuracion', 'teams', 'players', 'categories', 'categoryeditions',
          'stages', 'scenaries', 'referees', 'vocals', 'demarcations',
        ]
        if (configTabs.includes(currentTab.toLowerCase())) return true
      }
      return expectedTab.toLowerCase() === currentTab.toLowerCase()
    }
    for (const [key, val] of searchParams.entries()) {
      if (String(currentQuery[key] || '').toLowerCase() !== val.toLowerCase()) {
        return false
      }
    }
    return true
  }

  if (currentPath === '/configuracion' && currentQuery.tab && currentQuery.tab !== 'companies') {
    return false
  }
  return true
}

export function groupSidebarModules(modules: NavModule[]): SidebarSection[] {
  const principal: NavModule[] = []
  const operations: NavModule[] = []
  const management: NavModule[] = []
  const system: NavModule[] = []

  for (const mod of modules) {
    const desc = (mod.description || '').toLowerCase()
    if (mod.code === 'MOD-006' || desc.includes('configuraci')) {
      system.push(mod)
    } else if (
      mod.code === 'MOD-007' ||
      desc.includes('reporte') ||
      desc.includes('dashboard') ||
      desc.includes('inicio')
    ) {
      principal.push(mod)
    } else if (
      mod.code === 'MOD-HR' ||
      desc.includes('talento') ||
      desc.includes('rrhh') ||
      desc.includes('emplead') ||
      desc.includes('contab') ||
      desc.includes('finanz')
    ) {
      management.push(mod)
    } else {
      operations.push(mod)
    }
  }

  return [
    { label: 'PRINCIPAL', modules: principal },
    { label: 'OPERACIONES', modules: operations },
    { label: 'GESTIÓN & FINANZAS', modules: management },
    { label: 'SISTEMA', modules: system },
  ].filter((sec) => sec.modules.length > 0)
}
