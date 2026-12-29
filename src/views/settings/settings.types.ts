export type SettingsTab = 'companies' | 'users' | 'roles' | 'branches'

export type CompanyFormTab = 'general' | 'fiscal' | 'firma' | 'correo' | 'suscripcion'

export interface CompanyFormState {
  ruc: string
  business_name: string
  trade_name: string
  description: string
  address_matriz: string
  phone: string
  email: string
  obligated_accounting: boolean
  special_taxpayer: string
  retention_agent: string
  tax_regime: string
  sri_environment: string
  auto_send_sri: boolean
  auto_send_email: boolean
  default_establishment: string
  default_emission_point: string
  cert_p12_base64: string
  cert_file_name: string
  cert_password: string
  cert_expires_at: string
  has_certificate: boolean
  remove_certificate: boolean
  smtp_host: string
  smtp_port: number
  smtp_secure: boolean
  smtp_user: string
  smtp_password: string
  has_smtp_password: boolean
  smtp_from_name: string
  smtp_from_email: string
}

export interface UserFormState {
  tipo_documento: string
  num_document: string
  name_user: string
  last_name_user: string
  email: string
  birth_date: string
  password: string
  enabled: boolean
  theme_color: string
  theme_mode: 'light' | 'dark'
  roleId: number | null
  photo_url: string
}

export interface RoleFormState {
  companyId: number
  code: string
  description: string
  enabled: boolean
  moduleAccess: Record<number, boolean>
  subModuleAccess: Record<number, boolean>
}

export interface BranchFormState {
  companyId: number
  code: string
  name: string
  address: string
  phone: string
  email: string
  is_matrix: boolean
  enabled: boolean
}

export const USER_DOC_TYPE_OPTIONS = [
  { value: '05', label: '05 - Cédula' },
  { value: '06', label: '06 - Pasaporte' },
  { value: '08', label: '08 - Identificación del Exterior' },
]

export const TAX_REGIME_OPTIONS = [
  { value: 'GENERAL', label: 'Régimen General' },
  { value: 'RIMPE_EMPRENDEDOR', label: 'RIMPE - Emprendedor' },
  { value: 'RIMPE_NEGOCIO_POPULAR', label: 'RIMPE - Negocio Popular' },
]

export const SRI_ENVIRONMENT_OPTIONS = [
  { value: '1', label: '1 - Pruebas (Certificación)' },
  { value: '2', label: '2 - Producción (Autorizado)' },
]

export interface ThemeColorOption {
  id: string
  name: string
  color: string
}

export const THEME_COLOR_OPTIONS: ThemeColorOption[] = [
  { id: 'BLUE_THEME', name: 'Azul', color: '#0085db' },
  { id: 'AQUA_THEME', name: 'Aqua', color: '#0074ba' },
  { id: 'PURPLE_THEME', name: 'Morado', color: '#763ebd' },
  { id: 'GREEN_THEME', name: 'Verde', color: '#0a7ea4' },
  { id: 'CYAN_THEME', name: 'Cian', color: '#01c0c8' },
  { id: 'ORANGE_THEME', name: 'Naranja', color: '#fa896b' },
]

export function initialCompanyForm(): CompanyFormState {
  return {
    ruc: '',
    business_name: '',
    trade_name: '',
    description: '',
    address_matriz: '',
    phone: '',
    email: '',
    obligated_accounting: false,
    special_taxpayer: '',
    retention_agent: '',
    tax_regime: 'GENERAL',
    sri_environment: '1',
    auto_send_sri: false,
    auto_send_email: true,
    default_establishment: '001',
    default_emission_point: '001',
    cert_p12_base64: '',
    cert_file_name: '',
    cert_password: '',
    cert_expires_at: '',
    has_certificate: false,
    remove_certificate: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: true,
    smtp_user: '',
    smtp_password: '',
    has_smtp_password: false,
    smtp_from_name: '',
    smtp_from_email: '',
  }
}

export function initialUserForm(): UserFormState {
  return {
    tipo_documento: '05',
    num_document: '',
    name_user: '',
    last_name_user: '',
    email: '',
    birth_date: '',
    password: '',
    enabled: true,
    theme_color: 'BLUE_THEME',
    theme_mode: 'dark',
    roleId: null,
    photo_url: '',
  }
}

export function initialRoleForm(companyId = 1): RoleFormState {
  return {
    companyId,
    code: '',
    description: '',
    enabled: true,
    moduleAccess: {},
    subModuleAccess: {},
  }
}

export function initialBranchForm(companyId = 1): BranchFormState {
  return {
    companyId,
    code: '001',
    name: '',
    address: '',
    phone: '',
    email: '',
    is_matrix: false,
    enabled: true,
  }
}

export function getThemeColorHex(themeId?: string): string {
  const found = THEME_COLOR_OPTIONS.find((t) => t.id === themeId)
  return found ? found.color : '#0085db'
}

export function getThemeName(themeId?: string): string {
  const found = THEME_COLOR_OPTIONS.find((t) => t.id === themeId)
  return found ? found.name : 'Azul'
}
