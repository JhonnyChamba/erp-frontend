<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-vue-next'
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
  getBranches,
  getCompanies,
  getModules,
  getRoles,
  getSubModules,
  getSubscriptions,
  getUsers,
  setMainBranch,
  type BranchItem,
  type CompanyItem,
  type ModuleItem,
  type RoleItem,
  type SubModuleItem,
  type SubscriptionItem,
  type UserItem,
} from '@/services/config.service'
import { useAuthStore } from '@/stores/auth.store'
import { toastService as toast } from '@/lib/services/toast'
import SettingsBranchForm from './SettingsBranchForm.vue'
import SettingsCompanyForm from './SettingsCompanyForm.vue'
import SettingsRoleForm from './SettingsRoleForm.vue'
import SettingsUserForm from './SettingsUserForm.vue'
import CompanyCleanPanel from './components/CompanyCleanPanel.vue'
import { getThemeColorHex, getThemeName, type SettingsTab } from './settings.types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const activeTab = ref<SettingsTab>('companies')
const loading = ref(false)
const errorMsg = ref('')

// Data lists
const companies = ref<CompanyItem[]>([])
const users = ref<UserItem[]>([])
const roles = ref<RoleItem[]>([])
const branches = ref<BranchItem[]>([])
const modulesList = ref<ModuleItem[]>([])
const allSubModulesList = ref<SubModuleItem[]>([])
const subscriptions = ref<SubscriptionItem[]>([])

// Filters
const filterUserStatus = ref('todos')
const filterUserDocType = ref('todos')
const filterUserSearch = ref('')
const filterRoleStatus = ref('todos')
const filterRoleSearch = ref('')
const filterBranchStatus = ref('todos')
const filterBranchSearch = ref('')

// Form state
const activeForm = ref<'company' | 'user' | 'role' | 'branch' | null>(null)
const isEditing = ref(false)
const isReadOnly = ref(false)
const selectedCompanyItem = ref<CompanyItem | null>(null)
const selectedUserItem = ref<UserItem | null>(null)
const selectedRoleItem = ref<RoleItem | null>(null)
const selectedBranchItem = ref<BranchItem | null>(null)

// Confirm dialog for branch deletion
const branchToDelete = ref<BranchItem | null>(null)
const deletingBranch = ref(false)

const currentCompanyId = computed(() => {
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: number; companyId?: number; company?: { id?: number } }
      const id = Number(parsed?.id || parsed?.companyId || parsed?.company?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {
    // ignore invalid json
  }
  const accessCompId = Number(authStore.accessInfo?.companyId)
  if (!Number.isNaN(accessCompId) && accessCompId > 0) return accessCompId
  const authCompId = Number(authStore.tokenPayload?.company_id)
  if (!Number.isNaN(authCompId) && authCompId > 0) return authCompId
  return 1
})

const activeCompany = computed(() => {
  return (
    companies.value.find((c) => Number(c.id) === Number(currentCompanyId.value)) ||
    companies.value[0] ||
    null
  )
})

const activeCompanyName = computed(
  () => activeCompany.value?.business_name || activeCompany.value?.trade_name || 'Empresa Activa',
)

const isCurrentUserSuperAdmin = computed(() =>
  Boolean(authStore.tokenPayload?.super_admin || authStore.tokenPayload?.developer),
)

const availableTabs = computed(() => {
  const all: { id: SettingsTab; url: string }[] = [
    { id: 'companies', url: '/configuracion?tab=companies' },
    { id: 'users', url: '/configuracion?tab=users' },
    { id: 'roles', url: '/configuracion?tab=roles' },
    { id: 'branches', url: '/configuracion?tab=branches' },
  ]
  if (isCurrentUserSuperAdmin.value) {
    return [...all, { id: 'clean' as SettingsTab, url: '/configuracion?tab=clean' }]
  }
  const allowed = all.filter((t) => authStore.canAccessUrl(t.url))
  return allowed.length > 0 ? allowed : all
})

function syncTabFromRoute() {
  activeForm.value = null
  const qTab = String(route.query.tab || '') as SettingsTab
  const valid = availableTabs.value.some((t) => t.id === qTab)
  if (valid) {
    activeTab.value = qTab
  } else if (availableTabs.value[0]) {
    activeTab.value = availableTabs.value[0].id
  }
}

watch(
  () => route.query.tab,
  () => {
    syncTabFromRoute()
  },
)

watch(activeForm, async (open) => {
  if (open) {
    await nextTick()
    document.getElementById('form-page')?.scrollIntoView({ block: 'start' })
  }
})

// Role subscription helpers
const companyActiveSubscriptions = computed(() => {
  const now = new Date()
  return subscriptions.value.filter((s) => {
    if (s.enabled === false) return false
    if (!s.end_date) return true
    const end = new Date(s.end_date)
    if (Number.isNaN(end.getTime())) return true
    end.setHours(23, 59, 59, 999)
    return end >= now
  })
})

const companyAccessibleModules = computed(() => {
  if (companyActiveSubscriptions.value.length === 0) return []
  const modIds = new Set<number>()
  for (const s of companyActiveSubscriptions.value) {
    for (const mId of s.moduleIds || []) modIds.add(Number(mId))
  }
  return modulesList.value.filter((m) => m.enabled !== false && modIds.has(Number(m.id)))
})

function getCompanyAccessibleSubModules(modId: number): SubModuleItem[] {
  if (companyActiveSubscriptions.value.length === 0) return []
  const subIds = new Set<number>()
  for (const s of companyActiveSubscriptions.value) {
    for (const smId of s.subModuleIds || []) subIds.add(Number(smId))
  }
  return allSubModulesList.value.filter(
    (sm) => Number(sm.moduleId) === Number(modId) && sm.enabled !== false && subIds.has(Number(sm.id)),
  )
}

function getModuleNameById(modId: number): string {
  return modulesList.value.find((m) => Number(m.id) === Number(modId))?.description || `Módulo #${modId}`
}

function getRoleSubscribedModuleIds(role: RoleItem): number[] {
  if (companyActiveSubscriptions.value.length === 0) return []
  const subscribed = new Set<number>()
  for (const s of companyActiveSubscriptions.value) {
    for (const mId of s.moduleIds || []) subscribed.add(Number(mId))
  }
  return (role.moduleIds || []).filter((id) => subscribed.has(Number(id)))
}

function getRoleSubscribedSubModuleCount(role: RoleItem): number {
  if (companyActiveSubscriptions.value.length === 0) return 0
  const subscribed = new Set<number>()
  for (const s of companyActiveSubscriptions.value) {
    for (const smId of s.subModuleIds || []) subscribed.add(Number(smId))
  }
  return (role.subModuleIds || []).filter((id) => subscribed.has(Number(id))).length
}

function getCompanyNameById(compId: number): string {
  const c = companies.value.find((item) => Number(item.id) === Number(compId))
  return c?.trade_name || c?.business_name || `Empresa #${compId}`
}

function getUserDocType(user: UserItem): string {
  const docType = (user as UserItem & { tipo_documento?: string }).tipo_documento
  if (docType) return docType
  return String(user.num_document || '').length === 10 ? '05' : '08'
}

function getUserDocTypeBadge(user: UserItem): string {
  const docType = getUserDocType(user)
  if (docType === '05') return 'Cédula'
  if (docType === '06') return 'Pasaporte'
  if (docType === '08') return 'Ext.'
  return docType || 'Doc.'
}

// Filtered computed lists
const filteredUsers = computed(() => {
  return users.value.filter((u) => {
    if (filterUserStatus.value === 'activo' && u.enabled === false) return false
    if (filterUserStatus.value === 'inactivo' && u.enabled !== false) return false
    if (filterUserDocType.value !== 'todos' && getUserDocType(u) !== filterUserDocType.value) return false
    const q = filterUserSearch.value.trim().toLowerCase()
    if (!q) return true
    return (
      String(u.num_document || '').toLowerCase().includes(q) ||
      String(u.name_user || '').toLowerCase().includes(q) ||
      String(u.last_name_user || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q)
    )
  })
})

const filteredRoles = computed(() => {
  return roles.value.filter((r) => {
    if (filterRoleStatus.value === 'activo' && r.enabled === false) return false
    if (filterRoleStatus.value === 'inactivo' && r.enabled !== false) return false
    const q = filterRoleSearch.value.trim().toLowerCase()
    if (!q) return true
    return (
      String(r.code || '').toLowerCase().includes(q) ||
      String(r.description || '').toLowerCase().includes(q)
    )
  })
})

const filteredBranches = computed(() => {
  return branches.value.filter((b) => {
    if (filterBranchStatus.value === 'activo' && !b.enabled) return false
    if (filterBranchStatus.value === 'inactivo' && b.enabled) return false
    const q = filterBranchSearch.value.trim().toLowerCase()
    if (!q) return true
    return (
      String(b.code || '').toLowerCase().includes(q) ||
      String(b.name || '').toLowerCase().includes(q) ||
      String(b.address || '').toLowerCase().includes(q)
    )
  })
})

function extractArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[]
  const obj = res as { data?: unknown }
  return Array.isArray(obj?.data) ? (obj.data as T[]) : []
}

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  try {
    const cid = currentCompanyId.value
    const [compRes, usersRes, rolesRes, branchesRes, modsRes, subModsRes, subsRes] =
      await Promise.all([
        getCompanies({ page: 1, limit: 100 }),
        getUsers(cid, { page: 1, limit: 200 }),
        getRoles(cid, { page: 1, limit: 100 }),
        getBranches(cid),
        getModules({ page: 1, limit: 100 }),
        getSubModules({ page: 1, limit: 200 }),
        getSubscriptions(cid, { page: 1, limit: 100 }),
      ])
    companies.value = extractArray<CompanyItem>(compRes)
    users.value = extractArray<UserItem>(usersRes)
    roles.value = extractArray<RoleItem>(rolesRes)
    branches.value = extractArray<BranchItem>(branchesRes)
    modulesList.value = extractArray<ModuleItem>(modsRes)
    allSubModulesList.value = extractArray<SubModuleItem>(subModsRes)
    subscriptions.value = extractArray<SubscriptionItem>(subsRes)
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al cargar la configuración.'
    errorMsg.value = msg
    toast.error(msg)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  syncTabFromRoute()
  loadData()
})

// Form openers
function openViewCompany(comp: CompanyItem) {
  selectedCompanyItem.value = comp
  isEditing.value = true
  isReadOnly.value = true
  activeForm.value = 'company'
}

function openEditCompany(comp: CompanyItem) {
  selectedCompanyItem.value = comp
  isEditing.value = true
  isReadOnly.value = false
  activeForm.value = 'company'
}

function openCreateUser() {
  selectedUserItem.value = null
  isEditing.value = false
  isReadOnly.value = false
  activeForm.value = 'user'
}

function openViewUser(user: UserItem) {
  selectedUserItem.value = user
  isEditing.value = true
  isReadOnly.value = true
  activeForm.value = 'user'
}

function openEditUser(user: UserItem) {
  selectedUserItem.value = user
  isEditing.value = true
  isReadOnly.value = false
  activeForm.value = 'user'
}

function openCreateRole() {
  selectedRoleItem.value = null
  isEditing.value = false
  isReadOnly.value = false
  activeForm.value = 'role'
}

function openViewRole(role: RoleItem) {
  selectedRoleItem.value = role
  isEditing.value = true
  isReadOnly.value = true
  activeForm.value = 'role'
}

function openEditRole(role: RoleItem) {
  selectedRoleItem.value = role
  isEditing.value = true
  isReadOnly.value = false
  activeForm.value = 'role'
}

function openCreateBranch() {
  selectedBranchItem.value = null
  isEditing.value = false
  isReadOnly.value = false
  activeForm.value = 'branch'
}

function openViewBranch(branch: BranchItem) {
  selectedBranchItem.value = branch
  isEditing.value = true
  isReadOnly.value = true
  activeForm.value = 'branch'
}

function openEditBranch(branch: BranchItem) {
  selectedBranchItem.value = branch
  isEditing.value = true
  isReadOnly.value = false
  activeForm.value = 'branch'
}

async function handleFormSaved() {
  activeForm.value = null
  await loadData()
}

async function handleMarkAsMatrix(branch: BranchItem) {
  try {
    await setMainBranch(currentCompanyId.value, branch.id)
    toast.success(`"${branch.name}" marcada como matriz.`)
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo marcar como matriz.'
    toast.error(msg)
  }
}

async function confirmDeleteBranch() {
  if (!branchToDelete.value) return
  deletingBranch.value = true
  try {
    await deleteBranch(currentCompanyId.value, branchToDelete.value.id)
    toast.success('Sucursal eliminada correctamente.')
    branchToDelete.value = null
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo eliminar la sucursal.'
    toast.error(msg)
  } finally {
    deletingBranch.value = false
  }
}

function companyMenuItems(comp: CompanyItem): UiActionMenuItem[] {
  const items: UiActionMenuItem[] = [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openViewCompany(comp) },
    { label: 'Editar Empresa', icon: Pencil, onClick: () => openEditCompany(comp) },
  ]
  if (availableTabs.value.some((t) => t.id === 'branches')) {
    items.push({
      label: 'Sucursales',
      icon: Building2,
      onClick: () => {
        void router.push({ path: route.path, query: { ...route.query, tab: 'branches' } })
      },
    })
  }
  return items
}

function userMenuItems(user: UserItem): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openViewUser(user) },
    { label: 'Editar Usuario', icon: Pencil, onClick: () => openEditUser(user) },
  ]
}

function roleMenuItems(role: RoleItem): UiActionMenuItem[] {
  if (role.is_company_admin) {
    return [{ label: 'Permisos Automáticos (Suscripción)', disabled: true }]
  }
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openViewRole(role) },
    { label: 'Editar Permisos del Rol', icon: Pencil, onClick: () => openEditRole(role) },
  ]
}

function branchMenuItems(branch: BranchItem): UiActionMenuItem[] {
  const items: UiActionMenuItem[] = [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openViewBranch(branch) },
    { label: 'Editar', icon: Pencil, onClick: () => openEditBranch(branch) },
  ]
  if (!branch.isMatrix) {
    items.push({
      label: 'Marcar como matriz',
      icon: Star,
      onClick: () => handleMarkAsMatrix(branch),
    })
    items.push({ divider: true })
    items.push({
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        branchToDelete.value = branch
      },
    })
  }
  return items
}

const statusFilterOptions = [
  { value: 'todos', label: 'Estado: Todos' },
  { value: 'activo', label: 'Activo' },
  { value: 'inactivo', label: 'Inactivo' },
]

const docTypeFilterOptions = [
  { value: 'todos', label: 'Documento: Todos' },
  { value: '05', label: 'Cédula' },
  { value: '06', label: 'Pasaporte' },
  { value: '08', label: 'Exterior' },
]

const companyColumns: DataTableColumn[] = [
  { key: 'ruc', label: 'RUC' },
  { key: 'business_name', label: 'Razón Social' },
  { key: 'trade_name', label: 'Nombre Comercial' },
  { key: 'sri_environment', label: 'Ambiente SRI' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const userColumns: DataTableColumn[] = [
  { key: 'name_user', label: 'Nombre Completo' },
  { key: 'num_document', label: 'Documento' },
  { key: 'email', label: 'Correo Electrónico' },
  { key: 'role', label: 'Rol / Permiso' },
  { key: 'theme', label: 'Tema' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const roleColumns: DataTableColumn[] = [
  { key: 'code', label: 'Código' },
  { key: 'description', label: 'Descripción del Rol' },
  { key: 'access', label: 'Accesos Activos' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]

const branchColumns: DataTableColumn[] = [
  { key: 'code', label: 'Estab.' },
  { key: 'name', label: 'Nombre' },
  { key: 'address', label: 'Dirección' },
  { key: 'contact', label: 'Contacto' },
  { key: 'isMatrix', label: 'Tipo' },
  { key: 'enabled', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]
</script>

<template>
  <div class="space-y-6">
    <!-- FORM VIEW -->
    <SettingsCompanyForm
      v-if="activeForm === 'company'"
      :company="selectedCompanyItem"
      :is-editing="isEditing"
      :is-read-only="isReadOnly"
      :current-company-id="currentCompanyId"
      @back="activeForm = null"
      @saved="handleFormSaved"
    />

    <SettingsUserForm
      v-else-if="activeForm === 'user'"
      :user="selectedUserItem"
      :is-editing="isEditing"
      :is-read-only="isReadOnly"
      :current-company-id="currentCompanyId"
      :company-name="activeCompanyName"
      :roles="roles"
      @back="activeForm = null"
      @saved="handleFormSaved"
    />

    <SettingsRoleForm
      v-else-if="activeForm === 'role'"
      :role="selectedRoleItem"
      :is-editing="isEditing"
      :is-read-only="isReadOnly"
      :current-company-id="currentCompanyId"
      :company-name="activeCompanyName"
      :roles="roles"
      :accessible-modules="companyAccessibleModules"
      :get-accessible-sub-modules="getCompanyAccessibleSubModules"
      @back="activeForm = null"
      @saved="handleFormSaved"
    />

    <SettingsBranchForm
      v-else-if="activeForm === 'branch'"
      :branch="selectedBranchItem"
      :is-editing="isEditing"
      :is-read-only="isReadOnly"
      :current-company-id="currentCompanyId"
      :companies="companies"
      :branches="branches"
      @back="activeForm = null"
      @saved="handleFormSaved"
    />

    <!-- LIST VIEW -->
    <template v-else>
      <PageHeader
        title="Configuración de Empresa"
        subtitle="Configuración fiscal, firma electrónica (.p12), usuarios, roles y sucursales"
      >
        <template v-if="isCurrentUserSuperAdmin" #actions>
          <Button
            v-if="activeTab !== 'clean'"
            variant="outline"
            @click="router.push('/configuracion?tab=clean')"
          >
            <Trash2 class="h-4 w-4" />
            <span>Limpiar Empresa</span>
          </Button>
          <Button
            v-else
            variant="outline"
            @click="router.push('/configuracion?tab=companies')"
          >
            <span>Volver a Empresa</span>
          </Button>
        </template>
      </PageHeader>

      <div
        v-if="errorMsg"
        class="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        {{ errorMsg }}
      </div>

      <!-- TAB: EMPRESAS -->
      <div v-if="activeTab === 'companies'" class="rounded-xl border border-border-subtle bg-surface p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-semibold text-text-primary">Empresa Activa y Perfil Fiscal</h3>
            <p class="text-xs text-text-secondary">
              Datos tributarios, logotipo institucional, certificado .p12 y servidor SMTP
            </p>
          </div>
        </div>

        <DataTable
          :columns="companyColumns"
          :items="activeCompany ? [activeCompany] : companies"
          empty-title="Sin empresas"
          empty-description="No hay empresas registradas aún."
        >
          <template #cell-ruc="{ item: comp }">
            <span class="font-mono font-medium text-text-primary">{{ comp.ruc }}</span>
          </template>
          <template #cell-business_name="{ item: comp }">
            <div class="flex items-center gap-2 text-text-primary">
              <img
                v-if="comp.logo_url || comp.fiscal?.logo_url"
                :src="(comp.logo_url || comp.fiscal?.logo_url) || ''"
                alt="Logo"
                class="h-7 w-7 rounded border border-border-subtle bg-app object-contain"
              />
              <span>{{ comp.business_name }}</span>
            </div>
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
            <ActionMenu :items="companyMenuItems(comp)" />
          </template>
        </DataTable>
      </div>

      <!-- TAB: USUARIOS -->
      <div v-if="activeTab === 'users'" class="rounded-xl border border-border-subtle bg-surface p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-semibold text-text-primary">Usuarios del Sistema</h3>
            <p class="text-xs text-text-secondary">Gestión de usuarios y credenciales de acceso</p>
          </div>
          <Button @click="openCreateUser">
            <Plus class="h-4 w-4" />
            <span>Nuevo</span>
          </Button>
        </div>

        <div class="mb-4 flex flex-wrap items-center gap-3">
          <div class="relative min-w-60 flex-1">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <Input
              v-model="filterUserSearch"
              placeholder="Buscar por documento, nombre o correo..."
              class="pl-9"
            />
          </div>
          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filterUserStatus"
              :options="statusFilterOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>
          <div class="w-full sm:w-48">
            <SearchableSelect
              v-model="filterUserDocType"
              :options="docTypeFilterOptions"
              placeholder="Documento..."
              search-placeholder="Buscar tipo..."
            />
          </div>
          <Button variant="outline" :disabled="loading" @click="loadData">
            <Search class="h-4 w-4" />
            <span>Actualizar</span>
          </Button>
        </div>

        <DataTable
          :columns="userColumns"
          :items="filteredUsers"
          empty-title="Sin usuarios"
          empty-description="No hay usuarios registrados para esta empresa."
        >
          <template #cell-name_user="{ item: user }">
            <span class="font-medium text-text-primary">
              {{ user.name_user }} {{ user.last_name_user }}
            </span>
          </template>
          <template #cell-num_document="{ item: user }">
            <div class="inline-flex items-center gap-1.5">
              <Badge variant="neutral">{{ getUserDocTypeBadge(user) }}</Badge>
              <span class="font-mono text-xs text-text-primary">{{ user.num_document || 'S/D' }}</span>
            </div>
          </template>
          <template #cell-email="{ item: user }">
            <span class="text-text-secondary">{{ user.email }}</span>
          </template>
          <template #cell-role="{ item: user }">
            <Badge v-if="user.super_admin || user.developer" variant="danger">Super Admin</Badge>
            <template v-else-if="user.multi_company">
              <Badge variant="warning">Multi-Empresa</Badge>
              <div v-if="user.companyRoles?.length" class="mt-1 flex flex-wrap gap-1 md:justify-start justify-end">
                <Badge v-for="cr in user.companyRoles" :key="cr.companyId" variant="neutral">
                  {{ getCompanyNameById(cr.companyId) }}: {{ cr.roleName || 'Sin rol' }}
                </Badge>
              </div>
            </template>
            <Badge v-else-if="user.roleName" variant="info">{{ user.roleName }}</Badge>
            <Badge v-else variant="neutral">Sin rol asignado</Badge>
          </template>
          <template #cell-theme="{ item: user }">
            <div class="inline-flex items-center gap-1.5 text-xs text-text-secondary">
              <span
                class="h-3 w-3 rounded-full"
                :style="{ backgroundColor: getThemeColorHex(user.theme_color) }"
              />
              <span>{{ getThemeName(user.theme_color) }}</span>
              <span>• {{ user.theme_mode === 'light' ? 'Claro' : 'Oscuro' }}</span>
            </div>
          </template>
          <template #cell-enabled="{ item: user }">
            <Badge :variant="user.enabled !== false ? 'success' : 'danger'">
              {{ user.enabled !== false ? 'Activo' : 'Inactivo' }}
            </Badge>
          </template>
          <template #cell-actions="{ item: user }">
            <ActionMenu :items="userMenuItems(user)" />
          </template>
        </DataTable>
      </div>

      <!-- TAB: ROLES -->
      <div v-if="activeTab === 'roles'" class="rounded-xl border border-border-subtle bg-surface p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-semibold text-text-primary">
              Roles de Usuario ({{ activeCompanyName }})
            </h3>
            <p class="text-xs text-text-secondary">
              Definición de roles y matriz de acceso a módulos y submódulos
            </p>
          </div>
          <Button @click="openCreateRole">
            <Plus class="h-4 w-4" />
            <span>Nuevo</span>
          </Button>
        </div>

        <div class="mb-4 flex flex-wrap items-center gap-3">
          <div class="relative min-w-60 flex-1">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <Input
              v-model="filterRoleSearch"
              placeholder="Código o descripción del rol..."
              class="pl-9"
            />
          </div>
          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filterRoleStatus"
              :options="statusFilterOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>
          <Button variant="outline" :disabled="loading" @click="loadData">
            <Search class="h-4 w-4" />
            <span>Actualizar</span>
          </Button>
        </div>

        <DataTable
          :columns="roleColumns"
          :items="filteredRoles"
          empty-title="Sin roles"
          empty-description="No hay roles creados para esta empresa."
        >
          <template #cell-code="{ item: role }">
            <span class="font-mono font-semibold text-text-primary">{{ role.code }}</span>
          </template>
          <template #cell-description="{ item: role }">
            <div class="flex flex-wrap items-center gap-2 font-medium text-text-primary">
              <span>{{ role.description }}</span>
              <Badge v-if="role.is_company_admin" variant="info">
                Administrador Predeterminado
              </Badge>
            </div>
          </template>
          <template #cell-access="{ item: role }">
            <div
              v-if="getRoleSubscribedModuleIds(role).length > 0 || getRoleSubscribedSubModuleCount(role) > 0"
              class="flex flex-wrap gap-1 md:justify-start justify-end"
            >
              <Badge
                v-for="modId in getRoleSubscribedModuleIds(role)"
                :key="modId"
                variant="info"
              >
                {{ getModuleNameById(modId) }}
              </Badge>
              <Badge v-if="getRoleSubscribedSubModuleCount(role) > 0" variant="neutral">
                +{{ getRoleSubscribedSubModuleCount(role) }} submódulo(s)
              </Badge>
            </div>
            <span v-else class="text-xs italic text-text-secondary">Sin módulos activos</span>
          </template>
          <template #cell-enabled="{ item: role }">
            <Badge :variant="role.enabled !== false ? 'success' : 'danger'">
              {{ role.enabled !== false ? 'Activo' : 'Inactivo' }}
            </Badge>
          </template>
          <template #cell-actions="{ item: role }">
            <ActionMenu :items="roleMenuItems(role)" />
          </template>
        </DataTable>
      </div>

      <!-- TAB: SUCURSALES -->
      <div v-if="activeTab === 'branches'" class="rounded-xl border border-border-subtle bg-surface p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-semibold text-text-primary">
              Sucursales de {{ activeCompanyName }}
            </h3>
            <p class="text-xs text-text-secondary">
              Establecimientos y puntos de emisión con los que se factura
            </p>
          </div>
          <Button @click="openCreateBranch">
            <Plus class="h-4 w-4" />
            <span>Nuevo</span>
          </Button>
        </div>

        <div class="mb-4 flex flex-wrap items-center gap-3">
          <div class="relative min-w-60 flex-1">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <Input
              v-model="filterBranchSearch"
              placeholder="Buscar por código, nombre o dirección..."
              class="pl-9"
            />
          </div>
          <div class="w-full sm:w-44">
            <SearchableSelect
              v-model="filterBranchStatus"
              :options="statusFilterOptions"
              placeholder="Estado..."
              search-placeholder="Buscar estado..."
            />
          </div>
          <Button variant="outline" :disabled="loading" @click="loadData">
            <Search class="h-4 w-4" />
            <span>Actualizar</span>
          </Button>
        </div>

        <DataTable
          :columns="branchColumns"
          :items="filteredBranches"
          empty-title="Sin sucursales"
          empty-description="Esta empresa aún no tiene sucursales registradas."
        >
          <template #cell-code="{ item: b }">
            <span class="font-mono font-semibold text-text-primary">{{ b.code }}</span>
          </template>
          <template #cell-name="{ item: b }">
            <div class="flex items-center gap-2 font-medium text-text-primary">
              <img
                v-if="b.logo_url"
                :src="b.logo_url || ''"
                alt="Logo"
                class="h-7 w-7 rounded border border-border-subtle bg-app object-contain"
              />
              <span>{{ b.name }}</span>
            </div>
          </template>
          <template #cell-address="{ item: b }">
            <span class="text-text-secondary">{{ b.address }}</span>
          </template>
          <template #cell-contact="{ item: b }">
            <div class="text-xs text-text-secondary">
              <div v-if="b.phone">{{ b.phone }}</div>
              <div v-if="b.email">{{ b.email }}</div>
              <span v-if="!b.phone && !b.email">—</span>
            </div>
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
            <ActionMenu :items="branchMenuItems(b)" />
          </template>
        </DataTable>
      </div>

      <!-- TAB: LIMPIAR EMPRESA (SOLO SUPERADMIN) -->
      <div
        v-if="activeTab === 'clean' && isCurrentUserSuperAdmin"
        class="rounded-xl border border-border-subtle bg-surface p-6 space-y-4"
      >
        <div>
          <h2 class="text-base font-bold text-text-primary">Limpiar Empresa ({{ activeCompanyName }})</h2>
          <p class="text-xs text-text-secondary">
            Eliminación controlada de datos transaccionales de esta empresa con auditoría permanente.
          </p>
        </div>
        <CompanyCleanPanel :companies="companies" :fixed-company-id="currentCompanyId" />
      </div>
    </template>

    <ConfirmDialog
      :open="Boolean(branchToDelete)"
      title="Eliminar sucursal"
      :message="`¿Estás seguro de eliminar la sucursal '${branchToDelete?.name || ''}'?`"
      confirm-label="Eliminar"
      :loading="deletingBranch"
      @cancel="branchToDelete = null"
      @confirm="confirmDeleteBranch"
    />
  </div>
</template>
