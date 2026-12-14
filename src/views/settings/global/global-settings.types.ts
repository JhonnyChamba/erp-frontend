export type GlobalTabId =
  | 'companies'
  | 'branches'
  | 'users'
  | 'modules'
  | 'submodules'
  | 'subscriptions'
  | 'taxes'
  | 'document_types'
  | 'company_clean'
  | 'global_players'
  | 'referee_guilds'
  | 'global_referees'
  | 'player_classifications'
  | 'demarcations'
  | 'competition_types'
  | 'competition_laps'
  | 'tie_breaker_criteria'

export type SportsCatalogTabId =
  | 'global_players'
  | 'referee_guilds'
  | 'global_referees'
  | 'player_classifications'
  | 'demarcations'
  | 'competition_types'
  | 'competition_laps'
  | 'tie_breaker_criteria'

export interface GlobalSidebarItem {
  id: GlobalTabId
  label: string
  subtitle: string
}

export const PLATFORM_TABS: GlobalSidebarItem[] = [
  {
    id: 'companies',
    label: 'Empresas',
    subtitle: 'Administración y parametrización de empresas del sistema ERP.',
  },
  {
    id: 'users',
    label: 'Usuarios Globales',
    subtitle: 'Usuarios, accesos, asignación multi-empresa y contraseñas.',
  },
  {
    id: 'modules',
    label: 'Módulos',
    subtitle: 'Catálogo maestro de módulos principales del sistema.',
  },
  {
    id: 'submodules',
    label: 'Submódulos',
    subtitle: 'Vistas y rutas hijas asociadas a cada módulo principal.',
  },
  {
    id: 'subscriptions',
    label: 'Planes SaaS',
    subtitle: 'Planes comerciales, precios, límites de usuarios y módulos autorizados.',
  },
  {
    id: 'taxes',
    label: 'Impuestos',
    subtitle: 'Catálogo oficial de impuestos SRI para facturación electrónica.',
  },
  {
    id: 'document_types',
    label: 'Tipos de Documentos',
    subtitle: 'Tipos de identificación (Cédula, RUC, Pasaporte) y documentos comerciales.',
  },
  {
    id: 'company_clean',
    label: 'Limpiar Empresa',
    subtitle: 'Eliminación controlada de datos transaccionales por empresa con auditoría.',
  },
]

export const SPORTS_TABS: GlobalSidebarItem[] = [
  {
    id: 'global_players',
    label: 'Futbolistas',
    subtitle: 'Base maestra de jugadores compartida para validación de fichajes y carnetización.',
  },
  {
    id: 'referee_guilds',
    label: 'Gremios Arbitrales',
    subtitle: 'Gremios, asociaciones y colegios de árbitros del torneo.',
  },
  {
    id: 'global_referees',
    label: 'Árbitros',
    subtitle: 'Nómina global de árbitros, jueces de línea y credenciales.',
  },
  {
    id: 'player_classifications',
    label: 'Clasif. Futbolistas',
    subtitle: 'Categorización de futbolistas (Libre, Exprofesional, Juvenil, etc.).',
  },
  {
    id: 'demarcations',
    label: 'Demarcaciones',
    subtitle: 'Posiciones en el campo de juego (Arquero, Defensa, Volante, Delantero).',
  },
  {
    id: 'competition_types',
    label: 'Tipos de Competencia',
    subtitle: 'Catálogo global de tipos principales de disputa (Todos contra Todos, Eliminación Directa, Grupos, Suizo).',
  },
  {
    id: 'competition_laps',
    label: 'Vueltas / Modalidad',
    subtitle: 'Catálogo global de modalidades de vueltas (Solo Ida, Ida y Vuelta, 3 Vueltas).',
  },
  {
    id: 'tie_breaker_criteria',
    label: 'Criterios de Desempate',
    subtitle: 'Catálogo global de desempate (Gol Diferencia, Mayor Goles a Favor, Penales, Sorteo).',
  },
]

export function isSportsTab(tab: GlobalTabId): tab is SportsCatalogTabId {
  return SPORTS_TABS.some((s) => s.id === tab)
}

export const BILLING_CYCLE_OPTIONS = [
  { value: 'monthly', label: 'Mensual' },
  { value: 'yearly', label: 'Anual' },
  { value: 'weekly', label: 'Semanal' },
]

export const SUGGESTED_MODULE_ICONS = [
  { value: 'solar:widget-4-line-duotone', label: 'Módulo (Widget)' },
  { value: 'solar:cart-large-2-line-duotone', label: 'Ventas' },
  { value: 'solar:bag-4-line-duotone', label: 'Compras' },
  { value: 'solar:box-minimalistic-line-duotone', label: 'Inventario' },
  { value: 'solar:calculator-line-duotone', label: 'Contabilidad' },
  { value: 'solar:wallet-money-line-duotone', label: 'Tesorería' },
  { value: 'solar:users-group-rounded-line-duotone', label: 'RRHH / Clientes' },
  { value: 'solar:document-text-line-duotone', label: 'Facturación' },
  { value: 'solar:chart-2-line-duotone', label: 'Reportes' },
  { value: 'solar:settings-line-duotone', label: 'Configuración' },
  { value: 'solar:round-alt-arrow-right-line-duotone', label: 'Submódulo (Flecha)' },
]
