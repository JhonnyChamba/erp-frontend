<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowUpDown,
  Building2,
  CreditCard,
  Eye,
  LogOut,
  Menu,
  Moon,
  Pencil,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
} from 'lucide-vue-next'
import BrandLogo from '@/components/common/BrandLogo.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  deleteBranch,
  deleteSubModule,
  getBranches,
  getCompanies,
  getModules,
  getPlans,
  getSubModules,
  getUsers,
  setMainBranch,
  type BranchItem,
  type CompanyItem,
  type ModuleItem,
  type PlanItem,
  type SubModuleItem,
  type UserItem,
} from '@/services/config.service'
import { deleteTax, getTaxes, toggleTaxStatus, type TaxItem } from '@/services/taxes.service'
import {
  deleteDocumentType,
  getDocumentTypes,
  toggleDocumentTypeStatus,
  type DocumentTypeItem,
} from '@/services/document-types.service'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { toastService as toast } from '@/lib/services/toast'
import SettingsBranchForm from './SettingsBranchForm.vue'
import SettingsCompanyForm from './SettingsCompanyForm.vue'
import GlobalTournamentCatalogs from './components/GlobalTournamentCatalogs.vue'
import CompanyCleanPanel from './components/CompanyCleanPanel.vue'
import GlobalCatalogForms, { type GlobalCatalogFormKind } from './global/GlobalCatalogForms.vue'
import GlobalCompanySubscriptionForm from './global/GlobalCompanySubscriptionForm.vue'
import GlobalPlanForm from './global/GlobalPlanForm.vue'
import GlobalUserForm from './global/GlobalUserForm.vue'
import {
  isSportsTab,
  PLATFORM_TABS,
  SPORTS_TABS,
  type GlobalTabId,
} from './global/global-settings.types'

const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()

const activeTab = ref<GlobalTabId>('companies')
const sidebarCollapsed = ref(false)
const mobileSidebarOpen = ref(false)
const loading = ref(false)

// Lists
const companies = ref<CompanyItem[]>([])
const branches = ref<BranchItem[]>([])
const users = ref<UserItem[]>([])
const modulesList = ref<ModuleItem[]>([])
const subModulesList = ref<SubModuleItem[]>([])
const plans = ref<PlanItem[]>([])
const taxes = ref<TaxItem[]>([])
const docTypes = ref<DocumentTypeItem[]>([])

// Filters
const branchCompanyId = ref<number>(1)
const userFilterCompanyId = ref<string>('')
const userSearch = ref('')
const filterModuleId = ref<string>('')
const taxSearch = ref('')
const docTypeSearch = ref('')

// Active Form
type ActiveFormKind =
  | 'company'
  | 'company-branches'
  | 'subscription'
  | 'branch'
  | 'user'
  | 'plan'
  | GlobalCatalogFormKind
  | null
const activeForm = ref<ActiveFormKind>(null)
const returnToCompanyBranches = ref(false)
const isEditing = ref(false)
const isReadOnly = ref(false)
const selectedCompany = ref<CompanyItem | null>(null)
const selectedBranch = ref<BranchItem | null>(null)
const selectedUser = ref<UserItem | null>(null)
const selectedPlan = ref<PlanItem | null>(null)
const selectedModule = ref<ModuleItem | null>(null)
const selectedSubModule = ref<SubModuleItem | null>(null)
const selectedTax = ref<TaxItem | null>(null)
const selectedDocType = ref<DocumentTypeItem | null>(null)

// Confirm Delete
const confirmDeleteTarget = ref<{
  kind: 'branch' | 'submodule' | 'tax' | 'docType'
  id: number
  label: string
} | null>(null)
const deleting = ref(false)

const currentSubmoduleMeta = computed(
  () =>
    [...PLATFORM_TABS, ...SPORTS_TABS].find((t) => t.id === activeTab.value) || PLATFORM_TABS[0]!,
)

function extractArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[]
  const obj = res as { data?: unknown }
  return Array.isArray(obj?.data) ? (obj.data as T[]) : []
}

async function loadTabData() {
  loading.value = true
  try {
    const compRes = await getCompanies({ page: 1, limit: 100 })
    companies.value = extractArray<CompanyItem>(compRes)
    if (
      companies.value.length > 0 &&
      !companies.value.some((c) => Number(c.id) === Number(branchCompanyId.value))
    ) {
      branchCompanyId.value = companies.value[0]!.id
    }

    if (activeTab.value === 'branches') {
      const bRes = await getBranches(branchCompanyId.value)
      branches.value = extractArray<BranchItem>(bRes)
    } else if (activeTab.value === 'users') {
      const uRes = await getUsers(undefined, { page: 1, limit: 200 })
      users.value = extractArray<UserItem>(uRes)
    } else if (activeTab.value === 'modules' || activeTab.value === 'submodules') {
      const [mRes, smRes] = await Promise.all([
        getModules({ page: 1, limit: 100 }),
        getSubModules({
          moduleId: filterModuleId.value ? Number(filterModuleId.value) : undefined,
          page: 1,
          limit: 300,
        }),
      ])
      modulesList.value = extractArray<ModuleItem>(mRes)
      subModulesList.value = extractArray<SubModuleItem>(smRes)
    } else if (activeTab.value === 'subscriptions' || activeTab.value === 'companies') {
      const [pRes, mRes, smRes] = await Promise.all([
        getPlans({ page: 1, limit: 100 }),
        getModules({ page: 1, limit: 100 }),
        getSubModules({ page: 1, limit: 300 }),
      ])
      plans.value = extractArray<PlanItem>(pRes)
      modulesList.value = extractArray<ModuleItem>(mRes)
      subModulesList.value = extractArray<SubModuleItem>(smRes)
    } else if (activeTab.value === 'taxes') {
      const tRes = await getTaxes()
      taxes.value = Array.isArray(tRes) ? tRes : []
    } else if (activeTab.value === 'document_types') {
      const dRes = await getDocumentTypes()
      docTypes.value = Array.isArray(dRes) ? dRes : []
    }
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al cargar datos.'
    toast.error(msg)
  } finally {
    loading.value = false
  }
}

onMounted(loadTabData)

function switchTab(tab: GlobalTabId) {
  activeForm.value = null
  activeTab.value = tab
  mobileSidebarOpen.value = false
  if (!isSportsTab(tab)) {
    loadTabData()
  }
}

function logout() {
  authStore.logout()
  router.push('/login')
}

// Computed filters
const companyFilterOptions = computed(() =>
  companies.value.map((c) => ({
    value: String(c.id),
    label: `${c.ruc} - ${c.business_name || c.trade_name || ''}`,
  })),
)

const branchCompanyValue = computed({
  get: () => String(branchCompanyId.value),
  set: (v: string | number | null | undefined) => {
    const n = Number(v)
    if (!Number.isNaN(n) && n > 0) {
      branchCompanyId.value = n
      loadTabData()
    }
  },
})

const userCompanyOptions = computed(() => [
  { value: '', label: 'Todas las empresas' },
  ...companyFilterOptions.value,
])

const moduleFilterOptions = computed(() => [
  { value: '', label: 'Todos los módulos' },
  ...modulesList.value.map((m) => ({ value: String(m.id), label: `${m.code} - ${m.description}` })),
])

const filteredUsers = computed(() => {
  const q = userSearch.value.trim().toLowerCase()
  return users.value.filter((u) => {
    if (userFilterCompanyId.value) {
      const cid = Number(userFilterCompanyId.value)
      const inComp =
        Number(u.companyId || u.company_id) === cid ||
        (u.companyIds || []).map(Number).includes(cid)
      if (!inComp) return false
    }
    if (!q) return true
    return (
      String(u.num_document || '').toLowerCase().includes(q) ||
      String(u.name_user || '').toLowerCase().includes(q) ||
      String(u.last_name_user || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q)
    )
  })
})

const filteredTaxes = computed(() => {
  const q = taxSearch.value.trim().toLowerCase()
  if (!q) return taxes.value
  return taxes.value.filter(
    (t) =>
      t.code.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      String(t.percentage).includes(q),
  )
})

const filteredDocTypes = computed(() => {
  const q = docTypeSearch.value.trim().toLowerCase()
  if (!q) return docTypes.value
  return docTypes.value.filter(
    (dt) =>
      dt.name.toLowerCase().includes(q) ||
      dt.code.toLowerCase().includes(q) ||
      dt.type.toLowerCase().includes(q),
  )
})

function getModuleName(modId?: number): string {
  if (!modId) return '—'
  return modulesList.value.find((m) => Number(m.id) === Number(modId))?.description || `#${modId}`
}

// Form openers
function openCompany(comp: CompanyItem | null, readonly: boolean) {
  selectedCompany.value = comp
  isEditing.value = Boolean(comp)
  isReadOnly.value = readonly
  activeForm.value = 'company'
}

function openSubscription(comp: CompanyItem) {
  selectedCompany.value = comp
  activeForm.value = 'subscription'
}

function openBranch(b: BranchItem | null, readonly: boolean, fromCompanyBranches = false) {
  selectedBranch.value = b
  isEditing.value = Boolean(b)
  isReadOnly.value = readonly
  returnToCompanyBranches.value = fromCompanyBranches
  activeForm.value = 'branch'
}

function openUser(u: UserItem | null, readonly: boolean) {
  selectedUser.value = u
  isEditing.value = Boolean(u)
  isReadOnly.value = readonly
  activeForm.value = 'user'
}

function openPlan(p: PlanItem | null, readonly: boolean) {
  selectedPlan.value = p
  isEditing.value = Boolean(p)
  isReadOnly.value = readonly
  activeForm.value = 'plan'
}

function openModule(m: ModuleItem | null, readonly: boolean) {
  selectedModule.value = m
  isEditing.value = Boolean(m)
  isReadOnly.value = readonly
  activeForm.value = 'module'
}

function openSubModule(sm: SubModuleItem | null, readonly: boolean) {
  selectedSubModule.value = sm
  isEditing.value = Boolean(sm)
  isReadOnly.value = readonly
  activeForm.value = 'submodule'
}

function openReorderSubModules(m: ModuleItem) {
  selectedModule.value = m
  isEditing.value = true
  isReadOnly.value = false
  activeForm.value = 'reorder-submodules'
}

function openTax(t: TaxItem | null, readonly: boolean) {
  selectedTax.value = t
  isEditing.value = Boolean(t)
  isReadOnly.value = readonly
  activeForm.value = 'tax'
}

function openDocType(dt: DocumentTypeItem | null, readonly: boolean) {
  selectedDocType.value = dt
  isEditing.value = Boolean(dt)
  isReadOnly.value = readonly
  activeForm.value = 'document-type'
}

async function loadCompanyBranches(companyId: number) {
  loading.value = true
  try {
    const res = await getBranches(companyId)
    branches.value = Array.isArray(res) ? res : res?.data || []
  } catch {
    toast.error('No se pudieron cargar las sucursales de la empresa.')
  } finally {
    loading.value = false
  }
}

async function handleFormSaved() {
  if (activeForm.value === 'branch' && returnToCompanyBranches.value && selectedCompany.value) {
    returnToCompanyBranches.value = false
    activeForm.value = 'company-branches'
    await loadCompanyBranches(selectedCompany.value.id)
    return
  }
  activeForm.value = null
  await loadTabData()
}

function handleBranchBack() {
  if (returnToCompanyBranches.value && selectedCompany.value) {
    returnToCompanyBranches.value = false
    activeForm.value = 'company-branches'
    return
  }
  activeForm.value = null
}

async function handleConfirmDelete() {
  if (!confirmDeleteTarget.value) return
  deleting.value = true
  try {
    const { kind, id } = confirmDeleteTarget.value
    if (kind === 'branch') await deleteBranch(branchCompanyId.value, id)
    else if (kind === 'submodule') await deleteSubModule(id)
    else if (kind === 'tax') await deleteTax(id)
    else if (kind === 'docType') await deleteDocumentType(id)
    toast.success('Registro eliminado correctamente.')
    confirmDeleteTarget.value = null
    if (activeForm.value === 'company-branches' && selectedCompany.value) {
      await loadCompanyBranches(selectedCompany.value.id)
    } else {
      await loadTabData()
    }
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo eliminar el registro.'
    toast.error(msg)
  } finally {
    deleting.value = false
  }
}

async function handleMarkMatrix(b: BranchItem) {
  try {
    await setMainBranch(branchCompanyId.value, b.id)
    toast.success(`"${b.name}" marcada como matriz.`)
    if (activeForm.value === 'company-branches' && selectedCompany.value) {
      await loadCompanyBranches(selectedCompany.value.id)
    } else {
      await loadTabData()
    }
  } catch {
    toast.error('No se pudo marcar como matriz.')
  }
}

async function handleToggleTax(t: TaxItem) {
  try {
    await toggleTaxStatus(t.id)
    t.status = t.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO'
    toast.success(`Estado actualizado a ${t.status}.`)
  } catch {
    toast.error('Error al cambiar estado del impuesto.')
  }
}

async function handleToggleDocType(dt: DocumentTypeItem) {
  try {
    await toggleDocumentTypeStatus(dt.id)
    dt.status = dt.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO'
    toast.success(`Estado actualizado a ${dt.status}.`)
  } catch {
    toast.error('Error al cambiar estado del tipo de documento.')
  }
}

async function openCompanyBranches(c: CompanyItem) {
  selectedCompany.value = c
  branchCompanyId.value = c.id
  activeForm.value = 'company-branches'
  await loadCompanyBranches(c.id)
}

// ActionMenus
function companyMenu(c: CompanyItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openCompany(c, true) },
    { label: 'Editar Empresa', icon: Pencil, onClick: () => openCompany(c, false) },
    { label: 'Sucursales', icon: Building2, onClick: () => openCompanyBranches(c) },
    { label: 'Gestionar Suscripción', icon: CreditCard, onClick: () => openSubscription(c) },
  ]
}

function branchMenu(b: BranchItem, fromCompanyBranches = false): UiActionMenuItem[] {
  const items: UiActionMenuItem[] = [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openBranch(b, true, fromCompanyBranches) },
    { label: 'Editar', icon: Pencil, onClick: () => openBranch(b, false, fromCompanyBranches) },
  ]
  if (!b.isMatrix) {
    items.push({ label: 'Marcar como matriz', icon: Star, onClick: () => handleMarkMatrix(b) })
    items.push({ divider: true })
    items.push({
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        confirmDeleteTarget.value = { kind: 'branch', id: b.id, label: b.name }
      },
    })
  }
  return items
}

function userMenu(u: UserItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openUser(u, true) },
    { label: 'Editar Usuario', icon: Pencil, onClick: () => openUser(u, false) },
  ]
}

function moduleMenu(m: ModuleItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openModule(m, true) },
    { label: 'Editar Módulo', icon: Pencil, onClick: () => openModule(m, false) },
    {
      label: 'Ordenar Submódulos',
      icon: ArrowUpDown,
      onClick: () => openReorderSubModules(m),
    },
  ]
}

function subModuleMenu(sm: SubModuleItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openSubModule(sm, true) },
    { label: 'Editar Submódulo', icon: Pencil, onClick: () => openSubModule(sm, false) },
    { divider: true },
    {
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        confirmDeleteTarget.value = { kind: 'submodule', id: sm.id, label: sm.description }
      },
    },
  ]
}

function planMenu(p: PlanItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openPlan(p, true) },
    { label: 'Editar Plan SaaS', icon: Pencil, onClick: () => openPlan(p, false) },
  ]
}

function taxMenu(t: TaxItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openTax(t, true) },
    { label: 'Editar', icon: Pencil, onClick: () => openTax(t, false) },
    { label: t.status === 'ACTIVO' ? 'Desactivar' : 'Activar', onClick: () => handleToggleTax(t) },
    { divider: true },
    {
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        confirmDeleteTarget.value = { kind: 'tax', id: t.id, label: t.description }
      },
    },
  ]
}

function docTypeMenu(dt: DocumentTypeItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openDocType(dt, true) },
    { label: 'Editar', icon: Pencil, onClick: () => openDocType(dt, false) },
    {
      label: dt.status === 'ACTIVO' ? 'Desactivar' : 'Activar',
      onClick: () => handleToggleDocType(dt),
    },
    { divider: true },
    {
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        confirmDeleteTarget.value = { kind: 'docType', id: dt.id, label: dt.name }
      },
    },
  ]
}
const companyCols: DataTableColumn[] = [
  { key: 'ruc', label: 'RUC' },
  { key: 'business_name', label: 'Razón Social' },
  { key: 'trade_name', label: 'Nombre Comercial' },
  { key: 'sri_environment', label: 'Ambiente SRI' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const branchCols: DataTableColumn[] = [
  { key: 'code', label: 'Estab.' },
  { key: 'name', label: 'Nombre' },
  { key: 'address', label: 'Dirección' },
  { key: 'isMatrix', label: 'Tipo' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const userCols: DataTableColumn[] = [
  { key: 'name_user', label: 'Nombre Completo' },
  { key: 'num_document', label: 'Documento' },
  { key: 'email', label: 'Correo' },
  { key: 'access', label: 'Tipo / Acceso' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const moduleCols: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'description', label: 'Descripción' },
  { key: 'order_index', label: 'Orden' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const subModuleCols: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'description', label: 'Descripción' },
  { key: 'moduleId', label: 'Módulo' },
  { key: 'url_desc', label: 'Ruta' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const planCols: DataTableColumn[] = [
  { key: 'description', label: 'Nombre del Plan' },
  { key: 'price', label: 'Precio' },
  { key: 'limits', label: 'Límites' },
  { key: 'modules', label: 'Módulos' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const taxCols: DataTableColumn[] = [
  { key: 'type', label: 'Tipo' },
  { key: 'code', label: 'Código SRI' },
  { key: 'percentage', label: 'Tarifa' },
  { key: 'description', label: 'Descripción' },
  { key: 'status', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const docTypeCols: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nombre' },
  { key: 'type', label: 'Aplica a' },
  { key: 'status', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]
</script>

<template>
  <div class="flex min-h-screen bg-app text-text-primary">
    <!-- Mobile Backdrop -->
    <div
      v-if="mobileSidebarOpen"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="mobileSidebarOpen = false"
    />

    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border-subtle bg-surface transition-all duration-200 lg:static"
      :class="[
        sidebarCollapsed ? 'w-18' : 'w-64',
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      ]"
    >
      <div class="flex h-16 shrink-0 items-center justify-between border-b border-border-subtle px-4">
        <router-link to="/companies?cambiar=true" class="flex items-center">
          <BrandLogo v-if="!sidebarCollapsed" size="sm" />
          <Building2 v-else class="h-6 w-6 text-primary" />
        </router-link>
      </div>

      <nav class="flex-1 space-y-1 overflow-y-auto p-3">
        <div
          v-if="!sidebarCollapsed"
          class="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary"
        >
          Plataforma & SaaS
        </div>
        <button
          v-for="tab in PLATFORM_TABS"
          :key="tab.id"
          type="button"
          class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors"
          :class="
            activeTab === tab.id
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-text-secondary hover:bg-app hover:text-text-primary'
          "
          :title="sidebarCollapsed ? tab.label : undefined"
          @click="switchTab(tab.id)"
        >
          <span class="truncate">{{ sidebarCollapsed ? tab.label.slice(0, 2) : tab.label }}</span>
        </button>

        <div
          v-if="!sidebarCollapsed"
          class="px-2.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-text-secondary"
        >
          Catálogos Deportivos
        </div>
        <button
          v-for="tab in SPORTS_TABS"
          :key="tab.id"
          type="button"
          class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors"
          :class="
            activeTab === tab.id
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-text-secondary hover:bg-app hover:text-text-primary'
          "
          :title="sidebarCollapsed ? tab.label : undefined"
          @click="switchTab(tab.id)"
        >
          <span class="truncate">{{ sidebarCollapsed ? tab.label.slice(0, 2) : tab.label }}</span>
        </button>
      </nav>

      <div class="border-t border-border-subtle p-3">
        <Button variant="outline" class="w-full" @click="logout">
          <LogOut class="h-4 w-4 text-danger" />
          <span v-if="!sidebarCollapsed">Cerrar Sesión</span>
        </Button>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Full-width Topbar -->
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-6 py-3.5">
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-app text-text-secondary hover:text-text-primary lg:hidden"
            @click="mobileSidebarOpen = !mobileSidebarOpen"
          >
            <Menu class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="hidden h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-app text-text-secondary hover:text-text-primary lg:inline-flex"
            @click="sidebarCollapsed = !sidebarCollapsed"
          >
            <Menu class="h-4 w-4" />
          </button>
          <div>
            <h1 class="text-base font-bold text-text-primary">Configuración General del Sistema</h1>
            <p class="text-xs text-text-secondary">
              Administración maestra independiente de empresas del ERP
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-transparent text-text-secondary hover:bg-app hover:text-text-primary"
            @click="themeStore.toggleTheme"
          >
            <Sun v-if="themeStore.themeMode === 'dark'" class="h-4 w-4" />
            <Moon v-else class="h-4 w-4" />
          </button>
          <router-link
            to="/companies?cambiar=true"
            class="inline-flex h-9.5 items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-medium text-text-primary hover:bg-app"
          >
            <ArrowLeft class="h-4 w-4" />
            <span>Volver a Empresas</span>
          </router-link>
        </div>
      </header>

      <main class="flex-1 p-6">
        <!-- ACTIVE FORMS -->
        <SettingsCompanyForm
          v-if="activeForm === 'company'"
          :company="selectedCompany"
          :is-editing="isEditing"
          :is-read-only="isReadOnly"
          :current-company-id="selectedCompany?.id || 1"
          @back="activeForm = null"
          @saved="handleFormSaved"
        />

        <GlobalCompanySubscriptionForm
          v-else-if="activeForm === 'subscription' && selectedCompany"
          :company="selectedCompany"
          :plans="plans"
          :modules="modulesList"
          :sub-modules="subModulesList"
          @back="activeForm = null"
          @saved="loadTabData"
        />

        <div
          v-else-if="activeForm === 'company-branches' && selectedCompany"
          class="rounded-xl border border-border-subtle bg-surface p-6 space-y-5"
        >
          <PageHeader
            :title="`Sucursales — ${selectedCompany.business_name || selectedCompany.trade_name}`"
            :subtitle="`RUC: ${selectedCompany.ruc} • Establecimientos y puntos físicos registrados`"
          >
            <template #actions>
              <Button variant="outline" @click="activeForm = null">
                <ArrowLeft class="h-4 w-4" />
                <span>Volver</span>
              </Button>
              <Button @click="openBranch(null, false, true)">
                <Plus class="h-4 w-4" />
                <span>Nueva Sucursal</span>
              </Button>
            </template>
          </PageHeader>

          <DataTable
            :columns="branchCols"
            :items="branches"
            :loading="loading"
            empty-title="Sin sucursales"
            empty-description="Esta empresa aún no tiene sucursales registradas."
          >
            <template #cell-code="{ item: b }">
              <span class="font-mono font-semibold text-text-primary">{{ b.code }}</span>
            </template>
            <template #cell-name="{ item: b }">
              <span class="font-medium text-text-primary">{{ b.name }}</span>
            </template>
            <template #cell-address="{ item: b }">
              <span class="text-text-secondary">{{ b.address }}</span>
            </template>
            <template #cell-isMatrix="{ item: b }">
              <Badge :variant="b.isMatrix ? 'warning' : 'neutral'">
                {{ b.isMatrix ? 'Matriz' : 'Sucursal' }}
              </Badge>
            </template>
            <template #cell-enabled="{ item: b }">
              <Badge :variant="b.enabled ? 'success' : 'danger'">
                {{ b.enabled ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: b }">
              <ActionMenu :items="branchMenu(b, true)" />
            </template>
          </DataTable>
        </div>

        <SettingsBranchForm
          v-else-if="activeForm === 'branch'"
          :branch="selectedBranch"
          :is-editing="isEditing"
          :is-read-only="isReadOnly"
          :current-company-id="branchCompanyId"
          :companies="companies"
          :branches="branches"
          @back="handleBranchBack"
          @saved="handleFormSaved"
        />

        <GlobalUserForm
          v-else-if="activeForm === 'user'"
          :user="selectedUser"
          :is-editing="isEditing"
          :is-read-only="isReadOnly"
          :companies="companies"
          :default-company-id="companies[0]?.id || 1"
          @back="activeForm = null"
          @saved="handleFormSaved"
        />

        <GlobalPlanForm
          v-else-if="activeForm === 'plan'"
          :plan="selectedPlan"
          :is-read-only="isReadOnly"
          :modules="modulesList"
          :sub-modules="subModulesList"
          @back="activeForm = null"
          @saved="handleFormSaved"
        />

        <GlobalCatalogForms
          v-else-if="
            activeForm === 'module' ||
            activeForm === 'submodule' ||
            activeForm === 'reorder-submodules' ||
            activeForm === 'tax' ||
            activeForm === 'document-type'
          "
          :kind="activeForm"
          :is-editing="isEditing"
          :is-read-only="isReadOnly"
          :module-item="selectedModule"
          :sub-module-item="selectedSubModule"
          :tax-item="selectedTax"
          :doc-type-item="selectedDocType"
          :modules="modulesList"
          :sub-modules="subModulesList"
          :default-module-id="filterModuleId ? Number(filterModuleId) : undefined"
          @back="activeForm = null"
          @saved="handleFormSaved"
        />

        <!-- SPORTS CATALOGS -->
        <GlobalTournamentCatalogs
          v-else-if="isSportsTab(activeTab)"
          :tab="activeTab"
        />

        <!-- COMPANY CLEAN (SUPERADMIN) -->
        <div
          v-else-if="activeTab === 'company_clean'"
          class="rounded-xl border border-border-subtle bg-surface p-6 space-y-5"
        >
          <div>
            <h2 class="text-lg font-bold text-text-primary">{{ currentSubmoduleMeta.label }}</h2>
            <p class="text-xs text-text-secondary">{{ currentSubmoduleMeta.subtitle }}</p>
          </div>
          <CompanyCleanPanel :companies="companies" />
        </div>

        <!-- PLATFORM TABLES -->
        <div v-else class="rounded-xl border border-border-subtle bg-surface p-6 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-text-primary">{{ currentSubmoduleMeta.label }}</h2>
              <p class="text-xs text-text-secondary">{{ currentSubmoduleMeta.subtitle }}</p>
            </div>
            <Button
              v-if="activeTab === 'companies'"
              @click="openCompany(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nueva Empresa</span>
            </Button>
            <Button
              v-else-if="activeTab === 'branches'"
              @click="openBranch(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nueva Sucursal</span>
            </Button>
            <Button
              v-else-if="activeTab === 'users'"
              @click="openUser(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Usuario</span>
            </Button>
            <Button
              v-else-if="activeTab === 'modules'"
              @click="openModule(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Módulo</span>
            </Button>
            <Button
              v-else-if="activeTab === 'submodules'"
              @click="openSubModule(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Submódulo</span>
            </Button>
            <Button
              v-else-if="activeTab === 'subscriptions'"
              @click="openPlan(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Plan SaaS</span>
            </Button>
            <Button
              v-else-if="activeTab === 'taxes'"
              @click="openTax(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Impuesto</span>
            </Button>
            <Button
              v-else-if="activeTab === 'document_types'"
              @click="openDocType(null, false)"
            >
              <Plus class="h-4 w-4" />
              <span>Nuevo Tipo de Documento</span>
            </Button>
          </div>

          <!-- Contextual Filters -->
          <div v-if="activeTab === 'branches'" class="flex flex-wrap items-center gap-3">
            <div class="w-full sm:w-80">
              <SearchableSelect
                v-model="branchCompanyValue"
                :options="companyFilterOptions"
                placeholder="Empresa..."
                search-placeholder="Buscar empresa..."
              />
            </div>
          </div>
          <div v-else-if="activeTab === 'users'" class="flex flex-wrap items-center gap-3">
            <div class="min-w-60 flex-1">
              <Input v-model="userSearch" placeholder="Buscar por cédula, nombre o correo..." />
            </div>
            <div class="w-full sm:w-64">
              <SearchableSelect
                v-model="userFilterCompanyId"
                :options="userCompanyOptions"
                placeholder="Empresa..."
                search-placeholder="Buscar empresa..."
              />
            </div>
          </div>
          <div v-else-if="activeTab === 'submodules'" class="flex flex-wrap items-center gap-3">
            <div class="w-full sm:w-72">
              <SearchableSelect
                v-model="filterModuleId"
                :options="moduleFilterOptions"
                placeholder="Módulo..."
                search-placeholder="Buscar módulo..."
                @update:model-value="loadTabData"
              />
            </div>
          </div>
          <div v-else-if="activeTab === 'taxes'" class="flex flex-wrap items-center gap-3">
            <div class="min-w-60 flex-1">
              <Input v-model="taxSearch" placeholder="Buscar impuesto por código o descripción..." />
            </div>
          </div>
          <div v-else-if="activeTab === 'document_types'" class="flex flex-wrap items-center gap-3">
            <div class="min-w-60 flex-1">
              <Input v-model="docTypeSearch" placeholder="Buscar por código o nombre..." />
            </div>
          </div>

          <!-- COMPANIES TABLE -->
          <DataTable
            v-if="activeTab === 'companies'"
            :columns="companyCols"
            :items="companies"
            empty-title="Sin empresas"
            empty-description="No hay empresas registradas."
          >
            <template #cell-ruc="{ item: comp }">
              <span class="font-mono font-medium text-text-primary">{{ comp.ruc }}</span>
            </template>
            <template #cell-business_name="{ item: comp }">
              <span class="text-text-primary">{{ comp.business_name }}</span>
            </template>
            <template #cell-trade_name="{ item: comp }">
              <span class="text-text-secondary">{{ comp.trade_name }}</span>
            </template>
            <template #cell-sri_environment="{ item: comp }">
              <Badge :variant="comp.fiscal?.sri_environment === '2' ? 'success' : 'warning'">
                {{ comp.fiscal?.sri_environment === '2' ? 'Producción' : 'Pruebas' }}
              </Badge>
            </template>
            <template #cell-enabled="{ item: comp }">
              <Badge :variant="comp.enabled !== false ? 'success' : 'danger'">
                {{ comp.enabled !== false ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: comp }">
              <ActionMenu :items="companyMenu(comp)" />
            </template>
          </DataTable>

          <!-- BRANCHES TABLE -->
          <DataTable
            v-else-if="activeTab === 'branches'"
            :columns="branchCols"
            :items="branches"
            empty-title="Sin sucursales"
            empty-description="No hay sucursales registradas."
          >
            <template #cell-code="{ item: b }">
              <span class="font-mono font-semibold text-text-primary">{{ b.code }}</span>
            </template>
            <template #cell-name="{ item: b }">
              <span class="font-medium text-text-primary">{{ b.name }}</span>
            </template>
            <template #cell-address="{ item: b }">
              <span class="text-text-secondary">{{ b.address }}</span>
            </template>
            <template #cell-isMatrix="{ item: b }">
              <Badge :variant="b.isMatrix ? 'warning' : 'neutral'">
                {{ b.isMatrix ? 'Matriz' : 'Sucursal' }}
              </Badge>
            </template>
            <template #cell-enabled="{ item: b }">
              <Badge :variant="b.enabled ? 'success' : 'danger'">
                {{ b.enabled ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: b }">
              <ActionMenu :items="branchMenu(b)" />
            </template>
          </DataTable>

          <!-- USERS TABLE -->
          <DataTable
            v-else-if="activeTab === 'users'"
            :columns="userCols"
            :items="filteredUsers"
            empty-title="Sin usuarios"
            empty-description="No hay usuarios registrados."
          >
            <template #cell-name_user="{ item: u }">
              <span class="font-medium text-text-primary">{{ u.name_user }} {{ u.last_name_user }}</span>
            </template>
            <template #cell-num_document="{ item: u }">
              <span class="font-mono text-xs text-text-primary">{{ u.num_document || 'S/D' }}</span>
            </template>
            <template #cell-email="{ item: u }">
              <span class="text-text-secondary">{{ u.email }}</span>
            </template>
            <template #cell-access="{ item: u }">
              <Badge v-if="u.super_admin || u.developer" variant="danger">Super Admin</Badge>
              <Badge v-else-if="u.multi_company" variant="warning">Multi-Empresa</Badge>
              <Badge v-else variant="info">{{ u.roleName || 'Estándar' }}</Badge>
            </template>
            <template #cell-enabled="{ item: u }">
              <Badge :variant="u.enabled !== false ? 'success' : 'danger'">
                {{ u.enabled !== false ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: u }">
              <ActionMenu :items="userMenu(u)" />
            </template>
          </DataTable>

          <!-- MODULES TABLE -->
          <DataTable
            v-else-if="activeTab === 'modules'"
            :columns="moduleCols"
            :items="modulesList"
            empty-title="Sin módulos"
            empty-description="No hay módulos registrados."
          >
            <template #cell-code="{ item: m }">
              <span class="font-mono font-semibold text-text-primary">{{ m.code }}</span>
            </template>
            <template #cell-description="{ item: m }">
              <span class="font-medium text-text-primary">{{ m.description }}</span>
            </template>
            <template #cell-order_index="{ item: m }">
              <span class="text-text-secondary">{{ m.order_index ?? 0 }}</span>
            </template>
            <template #cell-enabled="{ item: m }">
              <Badge :variant="m.enabled !== false ? 'success' : 'danger'">
                {{ m.enabled !== false ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: m }">
              <ActionMenu :items="moduleMenu(m)" />
            </template>
          </DataTable>

          <!-- SUBMODULES TABLE -->
          <DataTable
            v-else-if="activeTab === 'submodules'"
            :columns="subModuleCols"
            :items="subModulesList"
            empty-title="Sin submódulos"
            empty-description="No hay submódulos registrados."
          >
            <template #cell-code="{ item: sm }">
              <span class="font-mono text-xs text-text-primary">{{ sm.code }}</span>
            </template>
            <template #cell-description="{ item: sm }">
              <span class="font-medium text-text-primary">{{ sm.description }}</span>
            </template>
            <template #cell-moduleId="{ item: sm }">
              <span class="text-text-secondary">{{ getModuleName(sm.moduleId) }}</span>
            </template>
            <template #cell-url_desc="{ item: sm }">
              <span class="font-mono text-xs text-text-secondary">{{ sm.url_desc }}</span>
            </template>
            <template #cell-enabled="{ item: sm }">
              <Badge :variant="sm.enabled !== false ? 'success' : 'danger'">
                {{ sm.enabled !== false ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: sm }">
              <ActionMenu :items="subModuleMenu(sm)" />
            </template>
          </DataTable>

          <!-- PLANS TABLE -->
          <DataTable
            v-else-if="activeTab === 'subscriptions'"
            :columns="planCols"
            :items="plans"
            empty-title="Sin planes"
            empty-description="No hay planes SaaS registrados."
          >
            <template #cell-description="{ item: p }">
              <span class="font-medium text-text-primary">{{ p.description }}</span>
            </template>
            <template #cell-price="{ item: p }">
              <span class="font-semibold text-text-primary">
                ${{ p.price }} <span class="text-xs font-normal text-text-secondary">({{ p.billing_cycle }})</span>
              </span>
            </template>
            <template #cell-limits="{ item: p }">
              <span class="text-xs text-text-secondary">
                {{ p.max_users }} usuarios · {{ p.max_branches }} sucursales
              </span>
            </template>
            <template #cell-modules="{ item: p }">
              <span class="text-xs text-text-secondary">
                {{ (p.moduleIds || []).length }} módulos · {{ (p.subModuleIds || []).length }} submódulos
              </span>
            </template>
            <template #cell-enabled="{ item: p }">
              <Badge :variant="p.enabled !== false ? 'success' : 'danger'">
                {{ p.enabled !== false ? 'Activo' : 'Inactivo' }}
              </Badge>
            </template>
            <template #cell-actions="{ item: p }">
              <ActionMenu :items="planMenu(p)" />
            </template>
          </DataTable>

          <!-- TAXES TABLE -->
          <DataTable
            v-else-if="activeTab === 'taxes'"
            :columns="taxCols"
            :items="filteredTaxes"
            empty-title="Sin impuestos"
            empty-description="No hay impuestos registrados."
          >
            <template #cell-type="{ item: t }">
              <Badge variant="neutral">{{ t.type }}</Badge>
            </template>
            <template #cell-code="{ item: t }">
              <span class="font-mono font-semibold text-text-primary">{{ t.sri_tax_code }}-{{ t.sri_percentage_code }}</span>
            </template>
            <template #cell-percentage="{ item: t }">
              <span class="font-mono text-text-primary">
                {{
                  t.calculation_method === 'SPECIFIC_PER_UNIT'
                    ? `$${Number(t.unit_amount || 0).toFixed(4)} / u`
                    : `${Number(t.percentage || 0)}%`
                }}
              </span>
            </template>
            <template #cell-description="{ item: t }">
              <div class="inline-flex flex-wrap items-center gap-2 text-text-primary">
                <span>{{ t.description }}</span>
                <Badge v-if="t.is_default" variant="info">Por defecto</Badge>
                <Badge v-if="t.base_type === 'UNITS'" variant="neutral">Base: Unidades</Badge>
                <Badge v-if="t.verified === false" variant="warning">Sin verificar</Badge>
              </div>
            </template>
            <template #cell-status="{ item: t }">
              <Badge :variant="t.status === 'ACTIVO' ? 'success' : 'danger'">
                {{ t.status }}
              </Badge>
            </template>
            <template #cell-actions="{ item: t }">
              <ActionMenu :items="taxMenu(t)" />
            </template>
          </DataTable>

          <!-- DOCUMENT TYPES TABLE -->
          <DataTable
            v-else-if="activeTab === 'document_types'"
            :columns="docTypeCols"
            :items="filteredDocTypes"
            empty-title="Sin tipos de documento"
            empty-description="No hay tipos de documento registrados."
          >
            <template #cell-code="{ item: dt }">
              <span class="font-mono font-semibold text-text-primary">{{ dt.code }}</span>
            </template>
            <template #cell-name="{ item: dt }">
              <span class="font-medium text-text-primary">{{ dt.name }}</span>
            </template>
            <template #cell-type="{ item: dt }">
              <span class="text-text-secondary">{{ dt.type }}</span>
            </template>
            <template #cell-status="{ item: dt }">
              <Badge :variant="dt.status === 'ACTIVO' ? 'success' : 'danger'">
                {{ dt.status }}
              </Badge>
            </template>
            <template #cell-actions="{ item: dt }">
              <ActionMenu :items="docTypeMenu(dt)" />
            </template>
          </DataTable>
        </div>
      </main>
    </div>

    <ConfirmDialog
      :open="Boolean(confirmDeleteTarget)"
      title="Eliminar registro"
      :message="`¿Estás seguro de eliminar '${confirmDeleteTarget?.label || ''}'?`"
      confirm-label="Eliminar"
      :loading="deleting"
      @cancel="confirmDeleteTarget = null"
      @confirm="handleConfirmDelete"
    />
  </div>
</template>
