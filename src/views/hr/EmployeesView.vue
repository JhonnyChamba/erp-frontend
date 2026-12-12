<template>
  <div class="flex w-full flex-1 flex-col space-y-6">
    <template v-if="!formState.isOpen.value">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            title="Registro de Empleados y Colaboradores"
            subtitle="Administración de colaboradores, especialistas, sucursal y comisiones por servicio"
          >
            <template #actions>
              <Button @click="openCreateEmployee">
                <UserPlus class="h-4 w-4" />
                <span>Nuevo Colaborador</span>
              </Button>
            </template>
          </PageHeader>
        </div>

        <div class="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-6">
          <div class="relative min-w-[220px] flex-1">
            <Search
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              v-model="search"
              placeholder="Buscar colaborador..."
              class="pl-9"
            />
          </div>

          <div class="w-full sm:w-52">
            <SearchableSelect
              v-model="filterCategoryValue"
              :options="filterCategoryOptions"
              placeholder="Cargo..."
              search-placeholder="Buscar cargo..."
            />
          </div>

          <Button
            :variant="filterOnlySpa ? 'primary' : 'outline'"
            size="md"
            @click="filterOnlySpa = !filterOnlySpa"
          >
            <Calendar class="h-4 w-4" />
            <span>{{ filterOnlySpa ? 'Solo Spa / Citas' : 'Filtrar Spa / Citas' }}</span>
          </Button>

          <Button
            v-if="search || filterCategory || filterOnlySpa"
            variant="outline"
            size="md"
            @click="search = ''; filterCategory = null; filterOnlySpa = false"
          >
            <X class="h-4 w-4" />
            <span>Limpiar</span>
          </Button>
        </div>

        <div class="flex flex-1 flex-col justify-between px-5 pb-5 sm:px-6">
          <div class="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <DataTable
              :columns="columns"
              :items="paginatedEmployees"
              :loading="loading"
              empty-title="Sin colaboradores"
              empty-description="No se encontraron colaboradores registrados o coincidentes."
            >
          <template #cell-employee="{ item }">
            <div class="flex items-center gap-3">
              <div
                class="h-9 w-9 rounded-full bg-ds-primary text-white flex items-center justify-center text-xs font-bold shrink-0"
              >
                {{ item.first_name.charAt(0) }}{{ item.last_name.charAt(0) }}
              </div>
              <div class="min-w-0">
                <p class="text-xs font-bold text-ds-text mb-0">
                  {{ item.first_name }} {{ item.last_name }}
                </p>
                <p class="text-[11px] font-mono text-ds-text-secondary mb-1">
                  {{ item.id_number }} · {{ item.phone || 'Sin WhatsApp' }}
                </p>
                <Badge v-if="item.user" variant="success" class="font-mono">
                  {{ item.user.email }} ({{ item.user.role?.description || 'Usuario' }})
                </Badge>
                <Badge v-else variant="neutral" class="font-mono">Sin usuario ERP</Badge>
              </div>
            </div>
          </template>

          <template #cell-category="{ item }">
            <Badge variant="neutral">{{ item.category?.name || 'Sin Cargo' }}</Badge>
          </template>

          <template #cell-branch="{ item }">
            <span class="text-xs text-ds-text-secondary">
              {{ item.branch ? `${item.branch.code} - ${item.branch.name}` : 'Matriz' }}
            </span>
          </template>

          <template #cell-accepts_appointments="{ item }">
            <Badge v-if="item.accepts_appointments" variant="primary">Atiende Citas</Badge>
            <span v-else class="text-xs text-ds-text-muted">No</span>
          </template>

          <template #cell-commission_rate="{ item }">
            <span class="font-mono font-semibold text-ds-text">{{ item.commission_rate }}%</span>
          </template>

          <template #cell-base_salary="{ item }">
            <span class="font-mono font-semibold text-ds-text">
              {{ formatMoney(item.base_salary) }}
            </span>
          </template>

          <template #cell-status="{ item }">
            <StatusPill
              :status="item.status"
              clickable
              @click="onToggleEmployeeStatus(item)"
            />
          </template>

          <template #cell-actions="{ item }">
            <ActionMenu
              :items="[
                { label: 'Ver Detalle', icon: Eye, onClick: () => openViewEmployee(item) },
                { label: 'Editar Colaborador', icon: Pencil, onClick: () => openEditEmployee(item) },
                { divider: true },
                { label: 'Eliminar Colaborador', icon: Trash2, danger: true, onClick: () => (deleteTarget = item) },
              ]"
            />
          </template>
        </DataTable>
          </div>

          <Pagination
            v-if="filteredEmployees.length > 0"
            class="mt-4"
            :page="currentPage"
            :page-size="pageSize"
            :total-items="filteredEmployees.length"
            @update:page="currentPage = $event"
          />
        </div>
      </Card>
    </template>

    <EmployeeForm
      v-else
      :initial-data="employeeForm"
      :is-editing="formState.isEditing.value"
      :is-read-only="formState.isReadOnly.value"
      :saving="formState.saving.value"
      :user-password-required="userPasswordRequired"
      :doc-type-options="docTypeOptions"
      :category-options="categoryOptions"
      :branch-options="branchOptions"
      :role-options="roleOptions"
      :user-options="userOptions"
      @category-change="onCategoryChange"
      @submit="saveEmployee"
      @cancel="formState.close()"
    />

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Eliminar colaborador"
      :message="`¿Estás seguro de eliminar a ${deleteTarget?.first_name || ''} ${deleteTarget?.last_name || ''}?`"
      confirm-label="Eliminar"
      :loading="deleting"
      @confirm="confirmDeleteEmployee"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Calendar, Eye, Pencil, Search, Trash2, UserPlus, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import {
  createEmployee,
  deleteEmployee,
  getEmployeeCategories,
  getEmployees,
  toggleEmployeeStatus,
  updateEmployee,
  type EmployeeCategoryItem,
  type EmployeeItem,
} from '@/services/hr.service'
import {
  getBranches,
  getRoles,
  getUsers,
  type BranchItem,
  type RoleItem,
  type UserItem,
} from '@/services/config.service'
import { getDocumentTypes, type DocumentTypeItem } from '@/services/document-types.service'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { formatMoney } from '@/lib/services/formatters'
import { toastService } from '@/lib/services/toast'
import { useFormState } from '@/composables/useFormState'
import ActionMenu from '@/components/ui/ActionMenu.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Input from '@/components/ui/Input.vue'
import { type SelectOption } from '@/components/ui/Select.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Pagination from '@/components/ui/Pagination.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import EmployeeForm, { type EmployeeFormState } from './components/EmployeeForm.vue'

const authStore = useAuthStore()
const formState = useFormState<number>()

const loading = ref(false)
const deleting = ref(false)
const deleteTarget = ref<EmployeeItem | null>(null)

const employeesList = ref<EmployeeItem[]>([])
const categoriesList = ref<EmployeeCategoryItem[]>([])
const branchesList = ref<BranchItem[]>([])
const docTypesList = ref<DocumentTypeItem[]>([])
const usersList = ref<UserItem[]>([])
const rolesList = ref<RoleItem[]>([])

const search = ref('')
const filterCategory = ref<number | null>(null)
const filterOnlySpa = ref(false)
const currentPage = ref(1)
const pageSize = 10

const columns: DataTableColumn[] = [
  { key: 'employee', label: 'Colaborador' },
  { key: 'category', label: 'Cargo / Especialidad' },
  { key: 'branch', label: 'Sucursal' },
  { key: 'accepts_appointments', label: 'Agenda / Spa', align: 'center' },
  { key: 'commission_rate', label: 'Comisión (%)', align: 'center' },
  { key: 'base_salary', label: 'Sueldo Base', align: 'right' },
  { key: 'status', label: 'Estado', align: 'center' },
  { key: 'actions', label: 'Acciones', align: 'right', width: '70px' },
]

const employeeForm = ref<EmployeeFormState>({
  first_name: '',
  last_name: '',
  id_type: '05',
  id_number: '',
  birth_date: '',
  gender: 'Femenino',
  phone: '',
  email: '',
  address: '',
  branch_id: null,
  category_id: null,
  hire_date: new Date().toISOString().split('T')[0] || '',
  contract_type: 'INDEFINIDO',
  base_salary: 460,
  payment_frequency: 'MENSUAL',
  bank_name: '',
  bank_account_type: 'AHORROS',
  bank_account_number: '',
  iess_affiliation_code: '',
  accepts_appointments: true,
  calendar_color: '#ec4899',
  commission_rate: 40,
  status: 'ACTIVO',
  enable_system_user: false,
  user_mode: 'create',
  user_id: null,
  user_email: '',
  user_password: '',
  user_role_id: null,
})

const activeCompanyId = () =>
  getActiveCompanyId(authStore.accessInfo?.companyId || authStore.tokenPayload?.company_id)

const userPasswordRequired = computed(() => {
  if (!formState.isEditing.value) return true
  const current = employeesList.value.find((e) => e.id === formState.editingId.value)
  return !(current?.user_id || current?.user?.id)
})

const loadData = async () => {
  loading.value = true
  const companyId = activeCompanyId()
  try {
    const [emp, cats, brs, dts, usrs, rls] = await Promise.all([
      getEmployees(companyId).catch(() => []),
      getEmployeeCategories(companyId).catch(() => []),
      getBranches(companyId).catch(() => []),
      getDocumentTypes({ active: true }).catch(() => []),
      getUsers(companyId).catch(() => []),
      getRoles(companyId).catch(() => []),
    ])
    employeesList.value = emp
    categoriesList.value = cats
    branchesList.value = Array.isArray(brs) ? brs : (brs as { data?: BranchItem[] })?.data || []
    docTypesList.value = dts
    usersList.value = Array.isArray((usrs as { data?: UserItem[] })?.data)
      ? (usrs as { data: UserItem[] }).data
      : Array.isArray(usrs)
        ? usrs
        : []
    rolesList.value = Array.isArray((rls as { data?: RoleItem[] })?.data)
      ? (rls as { data: RoleItem[] }).data
      : Array.isArray(rls)
        ? rls
        : []
  } catch {
    toastService.error('Error al cargar datos de Talento Humano')
  } finally {
    loading.value = false
  }
}

const filterCategoryOptions = computed<SelectOption[]>(() => [
  { value: '', label: 'Todos los cargos' },
  ...categoriesList.value.map((c) => ({ value: c.id, label: c.name })),
])

const filterCategoryValue = computed({
  get: () => (filterCategory.value ? String(filterCategory.value) : ''),
  set: (v: string) => {
    filterCategory.value = v ? Number(v) : null
  },
})

const categoryOptions = computed<SelectOption[]>(() => [
  { value: '', label: '-- Seleccionar Cargo / Especialidad --' },
  ...categoriesList.value
    .filter((c) => c.active)
    .map((c) => ({ value: c.id, label: `${c.name} (${c.default_commission_rate}% com.)` })),
])

const branchOptions = computed<SelectOption[]>(() => [
  { value: '', label: '-- Sucursal Principal (Matriz) --' },
  ...branchesList.value.map((b) => ({ value: b.id, label: `${b.code} - ${b.name}` })),
])

const docTypeOptions = computed<SelectOption[]>(() => {
  if (docTypesList.value.length === 0) {
    return [
      { value: '05', label: 'Cédula de Identidad (05)' },
      { value: '04', label: 'RUC (04)' },
      { value: '06', label: 'Pasaporte (06)' },
    ]
  }
  return docTypesList.value.map((dt) => ({ value: dt.code, label: `${dt.name} (${dt.code})` }))
})

const roleOptions = computed<SelectOption[]>(() =>
  rolesList.value.map((r) => ({ value: r.id, label: r.description })),
)

const userOptions = computed<SelectOption[]>(() =>
  usersList.value.map((u) => ({
    value: u.id,
    label: `${u.name_user} ${u.last_name_user} (${u.email})`,
  })),
)

const paginatedEmployees = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredEmployees.value.slice(start, start + pageSize)
})

watch([search, filterCategory, filterOnlySpa], () => {
  currentPage.value = 1
})

const getActiveBranchId = (): number | null => {
  try {
    const raw = localStorage.getItem('selectedBranch')
    if (raw) {
      const b = JSON.parse(raw) as { id?: number }
      if (b?.id && Number(b.id) > 0) return Number(b.id)
    }
  } catch {
    // ignore
  }
  return null
}

const filteredEmployees = computed(() => {
  const activeBranchId = getActiveBranchId()
  return employeesList.value.filter((e) => {
    if (activeBranchId && e.branch_id && e.branch_id !== activeBranchId) return false
    if (filterOnlySpa.value && !e.accepts_appointments) return false
    if (filterCategory.value && e.category_id !== filterCategory.value) return false
    if (search.value.trim()) {
      const term = search.value.toLowerCase().trim()
      const fullName = `${e.first_name} ${e.last_name}`.toLowerCase()
      const doc = (e.id_number || '').toLowerCase()
      const catName = (e.category?.name || '').toLowerCase()
      return fullName.includes(term) || doc.includes(term) || catName.includes(term)
    }
    return true
  })
})

const onCategoryChange = (newId: number | null) => {
  employeeForm.value.category_id = newId
  if (newId && !formState.isEditing.value) {
    const cat = categoriesList.value.find((c) => c.id === newId)
    if (cat && cat.default_commission_rate > 0) {
      employeeForm.value.commission_rate = cat.default_commission_rate
    }
  }
}

const openCreateEmployee = () => {
  employeeForm.value = {
    first_name: '',
    last_name: '',
    id_type: '05',
    id_number: '',
    birth_date: '',
    gender: 'Femenino',
    phone: '',
    email: '',
    address: '',
    branch_id: branchesList.value[0]?.id || null,
    category_id: categoriesList.value[0]?.id || null,
    hire_date: new Date().toISOString().split('T')[0] || '',
    contract_type: 'INDEFINIDO',
    base_salary: 460,
    payment_frequency: 'MENSUAL',
    bank_name: '',
    bank_account_type: 'AHORROS',
    bank_account_number: '',
    iess_affiliation_code: '',
    accepts_appointments: true,
    calendar_color: '#ec4899',
    commission_rate: categoriesList.value[0]?.default_commission_rate || 40,
    status: 'ACTIVO',
    enable_system_user: false,
    user_mode: 'create',
    user_id: null,
    user_email: '',
    user_password: '',
    user_role_id: rolesList.value[0]?.id || null,
  }
  formState.openCreate()
}

const populateEmployeeForm = (emp: EmployeeItem) => {
  employeeForm.value = {
    first_name: emp.first_name,
    last_name: emp.last_name,
    id_type: emp.id_type || '05',
    id_number: emp.id_number,
    birth_date: emp.birth_date ? String(emp.birth_date).split('T')[0] || '' : '',
    gender: emp.gender || 'Femenino',
    phone: emp.phone || '',
    email: emp.email || '',
    address: emp.address || '',
    branch_id: emp.branch_id || null,
    category_id: emp.category_id || null,
    hire_date: emp.hire_date
      ? String(emp.hire_date).split('T')[0] || ''
      : new Date().toISOString().split('T')[0] || '',
    contract_type: emp.contract_type || 'INDEFINIDO',
    base_salary: Number(emp.base_salary || 0),
    payment_frequency: emp.payment_frequency || 'MENSUAL',
    bank_name: emp.bank_name || '',
    bank_account_type: emp.bank_account_type || 'AHORROS',
    bank_account_number: emp.bank_account_number || '',
    iess_affiliation_code: emp.iess_affiliation_code || '',
    accepts_appointments: emp.accepts_appointments,
    calendar_color: emp.calendar_color || '#ec4899',
    commission_rate: Number(emp.commission_rate || 0),
    status: emp.status || 'ACTIVO',
    enable_system_user: Boolean(emp.user_id || emp.user),
    user_mode: emp.user_id ? 'link' : 'create',
    user_id: emp.user_id || emp.user?.id || null,
    user_email: emp.user?.email || emp.email || '',
    user_password: '',
    user_role_id: emp.user?.role?.id || rolesList.value[0]?.id || null,
  }
}

const openEditEmployee = (emp: EmployeeItem) => {
  populateEmployeeForm(emp)
  formState.openEdit(emp.id)
}

const openViewEmployee = (emp: EmployeeItem) => {
  populateEmployeeForm(emp)
  formState.openView(emp.id)
}

const saveEmployee = async (formVal: EmployeeFormState) => {
  if (formState.isReadOnly.value) return
  if (!formVal.first_name || !formVal.last_name || !formVal.id_number) {
    toastService.warning(
      'Por favor completa los nombres, apellidos y número de identificación.',
      'Campos Requeridos',
    )
    return
  }
  if (!formVal.category_id) {
    toastService.warning('Debes seleccionar un cargo o especialidad para el colaborador.', 'Cargo Requerido')
    return
  }

  if (formVal.enable_system_user) {
    if (formVal.user_mode === 'create') {
      if (!formVal.user_email || !formVal.user_email.includes('@')) {
        toastService.warning('Debes ingresar un correo electrónico válido para crear el usuario de acceso.')
        return
      }
      const typedPassword = formVal.user_password || ''
      if ((userPasswordRequired.value || typedPassword.length > 0) && typedPassword.length < 4) {
        toastService.warning('Debes asignar una contraseña de acceso de al menos 4 caracteres.')
        return
      }
    } else if (!formVal.user_id) {
      toastService.warning('Debes seleccionar un usuario del sistema existente para homologar.')
      return
    }
  }

  formState.saving.value = true
  const companyId = activeCompanyId()
  try {
    const {
      enable_system_user: _e,
      user_mode: _m,
      user_id: _uid,
      user_email: _ue,
      user_password: _up,
      user_role_id: _ur,
      ...employeeFields
    } = formVal

    const payload: Record<string, unknown> = {
      ...employeeFields,
      email: employeeFields.email.trim() || null,
      birth_date: employeeFields.birth_date || null,
      base_salary: Number(formVal.base_salary || 0),
      commission_rate: Number(formVal.commission_rate || 0),
    }
    if (!payload.hire_date) delete payload.hire_date

    if (formVal.enable_system_user) {
      if (formVal.user_mode === 'create') {
        payload.create_user_account = true
        payload.user_email = formVal.user_email.trim()
        if (formVal.user_password) payload.user_password = formVal.user_password
        if (formVal.user_role_id) payload.user_role_id = formVal.user_role_id
      } else {
        payload.create_user_account = false
        payload.user_id = Number(formVal.user_id)
      }
    } else {
      payload.create_user_account = false
      payload.user_id = null
    }

    if (formState.isEditing.value && formState.editingId.value) {
      await updateEmployee(formState.editingId.value, payload as Partial<EmployeeItem>, companyId)
      toastService.success('Colaborador actualizado exitosamente.', 'Talento Humano')
    } else {
      await createEmployee(payload as Partial<EmployeeItem>, companyId)
      toastService.success('Colaborador registrado exitosamente.', 'Talento Humano')
    }
    formState.close()
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el colaborador'
    toastService.error(msg)
  } finally {
    formState.saving.value = false
  }
}

const onToggleEmployeeStatus = async (emp: EmployeeItem) => {
  try {
    await toggleEmployeeStatus(emp.id, activeCompanyId())
    emp.status = emp.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO'
    toastService.success(`Estado de ${emp.first_name} ${emp.last_name} actualizado a ${emp.status}.`)
  } catch {
    toastService.error('Error al cambiar estado del colaborador.')
  }
}

const confirmDeleteEmployee = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteEmployee(deleteTarget.value.id, activeCompanyId())
    toastService.success('Colaborador eliminado del registro.')
    deleteTarget.value = null
    await loadData()
  } catch {
    toastService.error('Error al eliminar colaborador.')
  } finally {
    deleting.value = false
  }
}

const closeForm = () => formState.close()
const handleBranchChanged = () => loadData()

onMounted(() => {
  loadData()
  window.addEventListener('deskounta:reset-view', closeForm)
  window.addEventListener('deskounta:branch-changed', handleBranchChanged)
  window.addEventListener('storage', handleBranchChanged)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeForm)
  window.removeEventListener('deskounta:branch-changed', handleBranchChanged)
  window.removeEventListener('storage', handleBranchChanged)
})
</script>
