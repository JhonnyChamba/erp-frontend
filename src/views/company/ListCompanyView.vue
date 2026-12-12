<template>
  <div class="min-h-dvh flex flex-col bg-ds-bg text-ds-text">
    <!-- Topbar -->
    <header class="w-full bg-ds-surface border-b border-ds-border px-4 sm:px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-30">
      <BrandLogo />

      <div class="flex items-center gap-2.5 sm:gap-3">
        <!-- 1. Usuario -->
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="relative shrink-0">
            <img
              :src="profilePhoto"
              alt="Foto de perfil"
              class="h-9 w-9 rounded-full object-cover border border-ds-border"
              @error="handleAvatarError"
            />
            <span class="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-ds-success ring-2 ring-ds-surface" />
          </div>
          <div class="hidden sm:block min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-semibold text-ds-text truncate max-w-[140px]">
                {{ profileFullName }}
              </span>
              <Badge variant="primary">{{ profileRole }}</Badge>
            </div>
            <p class="text-[11px] text-ds-text-secondary mb-0 truncate max-w-[220px]">
              {{ profileCompactMeta }}
            </p>
          </div>
        </div>

        <span class="hidden sm:block h-6 w-px bg-ds-border" aria-hidden="true" />

        <!-- 2. Tema -->
        <button
          type="button"
          class="h-9 w-9 rounded-lg border border-ds-border bg-transparent text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text inline-flex items-center justify-center cursor-pointer transition-colors"
          :title="themeStore.themeMode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          aria-label="Cambiar tema"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.themeMode === 'dark'" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <!-- 3. Configuración Global -->
        <Button
          v-if="isSuperAdmin"
          size="md"
          @click="router.push('/configuracion-global')"
        >
          <Settings class="h-4 w-4" />
          <span class="hidden sm:inline">Configuración Global</span>
        </Button>

        <!-- 4. Cerrar sesión -->
        <Button variant="outline" size="md" @click="logout">
          <LogOut class="h-4 w-4" />
          <span class="hidden md:inline">Cerrar sesión</span>
        </Button>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 w-full px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <div class="mb-4">
          <h1 class="text-xl font-bold text-ds-text mb-0.5">Elige una empresa</h1>
          <p class="text-sm text-ds-text-secondary mb-0">
            Selecciona la empresa con la que vas a trabajar.
          </p>
        </div>

        <form @submit.prevent="applySearch">
          <Input
            v-model="searchInput"
            placeholder="Buscar por empresa, RUC o código..."
            @update:model-value="applySearch"
          >
            <template #prefix>
              <Search class="h-4 w-4" />
            </template>
            <template v-if="searchInput" #suffix>
              <button
                type="button"
                class="text-ds-text-secondary hover:text-ds-text transition-colors cursor-pointer"
                title="Limpiar búsqueda"
                @click="clearSearch"
              >
                <X class="h-4 w-4" />
              </button>
            </template>
          </Input>
        </form>
      </Card>

      <!-- Carga -->
      <div v-if="companyStore.loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card v-for="n in 3" :key="n" class="space-y-3">
          <Skeleton height-class="h-6" width-class="w-3/4" />
          <Skeleton height-class="h-4" width-class="w-1/2" />
          <Skeleton height-class="h-9" />
        </Card>
      </div>

      <!-- Error -->
      <Card v-else-if="fetchError" class="text-center py-8">
        <AlertTriangle class="h-10 w-10 text-ds-danger mx-auto mb-2" />
        <p class="text-sm font-bold text-ds-danger mb-1">No se pudieron cargar las empresas</p>
        <p class="text-xs text-ds-text-secondary mb-4">{{ fetchError }}</p>
        <Button variant="outline" @click="fetchCompanies">
          <RefreshCw class="h-4 w-4" />
          <span>Reintentar conexión</span>
        </Button>
      </Card>

      <!-- Vacío -->
      <Card v-else-if="filteredCompanies.length === 0">
        <EmptyState
          title="No se encontraron empresas"
          :description="
            appliedSearch
              ? `No hay coincidencias para &quot;${appliedSearch}&quot;. Intenta con otro término o limpia el filtro.`
              : 'Aún no hay empresas registradas o asociadas a tu cuenta.'
          "
        >
          <template #icon>
            <Building2 class="h-5 w-5" />
          </template>
          <template #action>
            <Button v-if="appliedSearch" variant="outline" @click="clearSearch">
              Limpiar búsqueda
            </Button>
            <Button v-else-if="isSuperAdmin" @click="router.push('/configuracion-global')">
              Ir a Configuración Global
            </Button>
          </template>
        </EmptyState>
      </Card>

      <!-- Grid de Empresas -->
      <section v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card
          v-for="company in filteredCompanies"
          :key="company.id"
          :class="[
            'flex flex-col justify-between gap-4 transition-colors cursor-pointer hover:border-ds-primary/60',
            loadingCompanyId && loadingCompanyId !== company.id ? 'opacity-60 pointer-events-none' : '',
          ]"
          @click="loadingCompanyId ? null : selectCompany(company)"
        >
          <div class="space-y-3">
            <div class="flex items-start gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ds-primary-soft text-ds-primary">
                <Loader2 v-if="loadingCompanyId === company.id" class="h-5 w-5 animate-spin" />
                <Building2 v-else class="h-5 w-5" />
              </div>

              <div class="min-w-0 flex-1">
                <h3 class="text-sm font-bold text-ds-text mb-1.5 leading-snug break-words">
                  {{ company.razon_social }}
                </h3>
                <div class="flex flex-wrap gap-1.5">
                  <Badge :variant="company.sri_environment === '2' ? 'success' : 'warning'">
                    {{ company.sri_environment === '2' ? 'Producción' : 'Pruebas' }}
                  </Badge>
                  <Badge :variant="company.subscription?.hasActiveSubscription ? 'success' : 'danger'">
                    {{
                      company.subscription?.hasActiveSubscription
                        ? `Suscripción Activa${company.subscription.planName ? ` (${company.subscription.planName})` : ''}`
                        : company.subscription?.status === 'expired'
                          ? 'Suscripción Expirada'
                          : 'Sin Suscripción'
                    }}
                  </Badge>
                </div>
              </div>
            </div>

            <div class="space-y-1 text-xs text-ds-text-secondary">
              <div class="flex items-center gap-2">
                <CreditCard class="h-3.5 w-3.5 shrink-0" />
                <span>RUC: {{ company.ruc || 'No registrado' }}</span>
              </div>
              <div
                v-if="company.nombre_comercial || company.city || company.address"
                class="flex items-center gap-2"
              >
                <MapPin class="h-3.5 w-3.5 shrink-0" />
                <span class="truncate">{{ company.nombre_comercial || company.city || company.address }}</span>
              </div>
            </div>
          </div>

          <Button
            block
            :loading="loadingCompanyId === company.id"
            :disabled="Boolean(loadingCompanyId)"
            @click.stop="selectCompany(company)"
          >
            {{ loadingCompanyId === company.id ? 'Ingresando...' : 'Ingresar →' }}
          </Button>
        </Card>
      </section>
    </main>

    <footer class="w-full border-t border-ds-border bg-ds-surface py-3.5 px-6 text-center text-xs text-ds-text-muted">
      © 2026 Deskounta - Todos los derechos reservados
    </footer>

    <BranchSelectModal
      :open="showBranchesModal"
      :company="selectedCompany"
      :branches="branches"
      :loading="branchStore.loading"
      :page="page"
      :limit="limit"
      :total="total"
      @close="showBranchesModal = false"
      @select="selectBranch"
      @prev-page="prevPage"
      @next-page="nextPage"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AlertTriangle,
  Building2,
  CreditCard,
  Loader2,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-vue-next'
import { useBranchStore, useListCompanyUserStore } from '@/stores/ListCompanyUser.store'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { getMyProfile, type MyProfile } from '@/services/auth.service'
import { resolveAvatarUrl, handleAvatarError } from '@/utils/avatar'
import { toastService } from '@/lib/services/toast'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import BrandLogo from '@/components/common/BrandLogo.vue'
import BranchSelectModal from './components/BranchSelectModal.vue'

interface Company {
  id: number
  razon_social: string
  ruc: string
  nombre_comercial: string
  code?: string
  address?: string
  city?: string
  sri_environment?: string
  subscription?: {
    hasActiveSubscription?: boolean
    status?: string
    planName?: string
  }
}

interface BranchRow {
  id: number
  code: string
  name: string
  address?: string
}

const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const companyStore = useListCompanyUserStore()
const branchStore = useBranchStore()

const companies = ref<Company[]>([])
const showBranchesModal = ref(false)
const selectedCompany = ref<Company | null>(null)
const selectedCompanyId = ref<number | null>(null)
const searchInput = ref('')
const appliedSearch = ref('')
const loadingCompanyId = ref<number | null>(null)
const profile = ref<MyProfile | null>(null)
const fetchError = ref<string | null>(null)

const applySearch = () => {
  appliedSearch.value = searchInput.value.trim()
}

const clearSearch = () => {
  searchInput.value = ''
  appliedSearch.value = ''
}

const filteredCompanies = computed(() => {
  const term = appliedSearch.value.toLowerCase()
  if (!term) return companies.value
  return companies.value.filter((c) => {
    const razon = (c.razon_social || '').toLowerCase()
    const comercial = (c.nombre_comercial || '').toLowerCase()
    const ruc = (c.ruc || '').toLowerCase()
    const code = String(c.code || c.id || '').toLowerCase()
    return razon.includes(term) || comercial.includes(term) || ruc.includes(term) || code.includes(term)
  })
})

const branches = computed(() => branchStore.branches as BranchRow[])
const page = computed(() => branchStore.page)
const total = computed(() => branchStore.total)
const limit = computed(() => branchStore.limit)
const userName = computed(() => authStore.tokenPayload?.user_name || 'Usuario')

const fetchProfile = async () => {
  try {
    profile.value = await getMyProfile()
    if (profile.value?.photo_url) {
      localStorage.setItem('userPhoto', profile.value.photo_url)
    }
  } catch (error) {
    console.error('Error al obtener el perfil', error)
  }
}

const profileFullName = computed(() => profile.value?.full_name || userName.value)
const profilePhoto = computed(() =>
  resolveAvatarUrl(
    profile.value?.photo_url ||
      authStore.tokenPayload?.photo_url ||
      localStorage.getItem('userPhoto'),
  ),
)
const profileRole = computed(
  () => profile.value?.role_name || (authStore.tokenPayload?.super_admin ? 'Super Admin' : 'Usuario'),
)
const isSuperAdmin = computed(() =>
  Boolean(
    profile.value?.super_admin ||
      authStore.tokenPayload?.super_admin ||
      authStore.tokenPayload?.developer ||
      authStore.accessInfo?.isSuperAdmin,
  ),
)
const profileType = computed(() => {
  const p = profile.value
  const superAdmin = p ? p.super_admin : Boolean(authStore.tokenPayload?.super_admin)
  const multi = p ? p.multi_company : Boolean(authStore.tokenPayload?.multi_company)
  return superAdmin ? 'Super administrador' : multi ? 'Multiempresa' : 'Usuario de empresa'
})
const profileCompactMeta = computed(() => {
  const parts: string[] = []
  if (profile.value?.email) parts.push(profile.value.email)
  if (profileType.value) parts.push(profileType.value)
  return parts.join(' • ') || 'Perfil activo'
})

const logout = () => {
  authStore.logout()
  router.replace('/login')
}

watch(fetchError, (err) => {
  if (err) toastService.error(err, 'Empresas')
})

const fetchCompanies = async () => {
  fetchError.value = null
  try {
    await companyStore.fetchCompanies({ page: 1, limit: 100 })
    companies.value = companyStore.companies as Company[]
  } catch (error: unknown) {
    console.error('Error al obtener empresas', error)
    const errObj = error as { response?: { data?: { message?: string } }; message?: string }
    fetchError.value = errObj.response?.data?.message || errObj.message || 'Error al conectar con el servidor'
  }
}

const selectCompany = async (company: Company) => {
  selectedCompany.value = company
  selectedCompanyId.value = company.id
  loadingCompanyId.value = company.id

  try {
    const access = await authStore.fetchCompanyAccess(company.id)
    if (!access?.hasActiveSubscription) {
      const msg =
        access?.subscriptionStatus === 'expired'
          ? `La suscripción de la empresa "${company.razon_social}" ha expirado.`
          : `La empresa "${company.razon_social}" no cuenta con una suscripción activa.`
      toastService.warning(
        isSuperAdmin.value
          ? `${msg} Por favor, asigna o renueva una suscripción desde la Consola Global para ingresar al ERP.`
          : `${msg} Por favor, comunícate con el administrador del sistema.`,
      )
      return
    }

    const response = await branchStore.fetchBranches({ companyId: company.id, page: 1, limit: 10 })
    const branchList = (response?.data || branchStore.branches || []) as BranchRow[]

    if (branchList.length === 0) {
      await selectBranch(null)
      return
    }

    const totalBranches = response?.meta?.total ?? branchList.length
    if (branchList.length === 1 && totalBranches <= 1) {
      await selectBranch(branchList[0] ?? null)
      return
    }

    showBranchesModal.value = true
  } catch (error) {
    console.error('Error al verificar empresa:', error)
    toastService.error('Error al verificar el acceso a la empresa.')
  } finally {
    loadingCompanyId.value = null
  }
}

const selectBranch = async (branch: BranchRow | null) => {
  if (selectedCompany.value) {
    if (!authStore.accessInfo?.hasActiveSubscription) {
      const access = await authStore.fetchCompanyAccess(selectedCompany.value.id)
      if (!access?.hasActiveSubscription) {
        const msg =
          access?.subscriptionStatus === 'expired'
            ? 'La suscripción de esta empresa ha expirado.'
            : 'Esta empresa no cuenta con una suscripción activa.'
        toastService.warning(
          isSuperAdmin.value
            ? `${msg} Asigna o renueva una suscripción desde la Consola Global para ingresar al ERP.`
            : `${msg} Comunícate con el administrador del sistema.`,
        )
        return
      }
    }
    localStorage.setItem('selectedCompany', JSON.stringify(selectedCompany.value))
  }

  localStorage.setItem(
    'selectedBranch',
    JSON.stringify(branch ?? { id: 0, code: '001', name: 'Matriz / Principal', address: '' }),
  )
  showBranchesModal.value = false
  window.dispatchEvent(new CustomEvent('deskounta:branch-changed'))
  router.replace('/dashboard')
}

const nextPage = async () => {
  if (!selectedCompanyId.value) return
  await branchStore.fetchBranches({ companyId: selectedCompanyId.value, page: branchStore.page + 1 })
}

const prevPage = async () => {
  if (!selectedCompanyId.value || branchStore.page <= 1) return
  await branchStore.fetchBranches({ companyId: selectedCompanyId.value, page: branchStore.page - 1 })
}

onMounted(async () => {
  fetchProfile()
  await fetchCompanies()
})
</script>
