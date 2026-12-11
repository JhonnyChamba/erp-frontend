<script setup lang="ts">
import { useBranchStore, useListCompanyUserStore } from '@/stores/ListCompanyUser.store'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { getMyProfile, type MyProfile } from '@/services/auth.service'
import { resolveAvatarUrl, handleAvatarError } from '@/utils/avatar'
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from '@/utils/toastr'
import BrandLogo from '@/components/common/BrandLogo.vue'

const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()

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

const companies = ref<Company[]>([])
const companyStore = useListCompanyUserStore()
const branchStore = useBranchStore()

const showBranchesModal = ref(false)
const selectedCompany = ref<Company | null>(null)
const selectedCompanyId = ref<number | null>(null)

// Búsqueda de empresas
const searchInput = ref('')
const appliedSearch = ref('')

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

// ✅ Usamos el estado del store (NO refs duplicadas)
const branches = computed(() => branchStore.branches)
const page = computed(() => branchStore.page)
const total = computed(() => branchStore.total)
const limit = computed(() => branchStore.limit)
const userName = computed(() => authStore.tokenPayload?.user_name || 'Usuario')

// ===============================
// PERFIL DEL USUARIO
// ===============================
const profile = ref<MyProfile | null>(null)
const profileLoading = ref(true)
const profileError = ref(false)

const fetchProfile = async () => {
  profileLoading.value = true
  profileError.value = false
  try {
    profile.value = await getMyProfile()
    if (profile.value?.photo_url) {
      localStorage.setItem('userPhoto', profile.value.photo_url)
    }
  } catch (error) {
    console.error('Error al obtener el perfil', error)
    profileError.value = true
  } finally {
    profileLoading.value = false
  }
}

const profileFullName = computed(() => profile.value?.full_name || userName.value)
const profilePhoto = computed(() => {
  return resolveAvatarUrl(
    profile.value?.photo_url ||
    authStore.tokenPayload?.photo_url ||
    localStorage.getItem('userPhoto')
  )
})

const profileRole = computed(() => profile.value?.role_name || (authStore.tokenPayload?.super_admin ? 'Super Admin' : 'Usuario'))
const isSuperAdmin = computed(() => {
  return Boolean(
    profile.value?.super_admin ||
    authStore.tokenPayload?.super_admin ||
    authStore.tokenPayload?.developer ||
    authStore.accessInfo?.isSuperAdmin
  )
})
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

// ===============================
// EMPRESAS
// ===============================
const fetchError = ref<string | null>(null)
watch(fetchError, (err) => {
  if (err) toast.error(err, 'Empresas')
})
const fetchCompanies = async () => {
  fetchError.value = null
  try {
    await companyStore.fetchCompanies({ page: 1, limit: 100 })
    companies.value = companyStore.companies as Company[]
  } catch (error: any) {
    console.error('Error al obtener empresas', error)
    fetchError.value = error.response?.data?.message || error.message || 'Error al conectar con el servidor'
  }
}

// ===============================
// SUCURSALES
// ===============================
const loadingCompanyId = ref<number | null>(null)

const selectCompany = async (company: Company) => {
  selectedCompany.value = company
  selectedCompanyId.value = company.id
  loadingCompanyId.value = company.id

  try {
    // 1. Validar acceso y suscripción activa antes de continuar
    const access = await authStore.fetchCompanyAccess(company.id)

    if (!access?.hasActiveSubscription) {
      const msg = access?.subscriptionStatus === 'expired'
        ? `La suscripción de la empresa "${company.razon_social}" ha expirado.`
        : `La empresa "${company.razon_social}" no cuenta con una suscripción activa.`

      if (isSuperAdmin.value) {
        toast.warning(`${msg} Por favor, asigna o renueva una suscripción desde la Consola Global para ingresar al ERP.`)
      } else {
        toast.warning(`${msg} Por favor, comunícate con el administrador del sistema.`)
      }
      return
    }

    // 2. Si tiene suscripción activa, continuar con la obtención de sucursales
    const response = await branchStore.fetchBranches({
      companyId: company.id,
      page: 1,
      limit: 10
    })

    const branchList = response?.data || branchStore.branches || []

    if (branchList.length === 0) {
      await selectBranch(null)
      return
    }

    // Si solo tiene una sucursal, se ingresa directo con ella sin pedir selección
    const totalBranches = response?.meta?.total ?? branchList.length
    if (branchList.length === 1 && totalBranches <= 1) {
      await selectBranch(branchList[0])
      return
    }

    // Si tiene varias sucursales, abrir modal para seleccionar
    showBranchesModal.value = true
  } catch (error) {
    console.error('Error al verificar empresa:', error)
    toast.error('Error al verificar el acceso a la empresa.')
  } finally {
    loadingCompanyId.value = null
  }
}

const selectBranch = async (branch: any) => {
  if (selectedCompany.value) {
    // Re-verificar que la empresa tenga suscripción activa
    if (!authStore.accessInfo?.hasActiveSubscription) {
      const access = await authStore.fetchCompanyAccess(selectedCompany.value.id)
      if (!access?.hasActiveSubscription) {
        const msg = access?.subscriptionStatus === 'expired'
          ? 'La suscripción de esta empresa ha expirado.'
          : 'Esta empresa no cuenta con una suscripción activa.'
        if (isSuperAdmin.value) {
          toast.warning(`${msg} Asigna o renueva una suscripción desde la Consola Global para ingresar al ERP.`)
        } else {
          toast.warning(`${msg} Comunícate con el administrador del sistema.`)
        }
        return
      }
    }
    localStorage.setItem('selectedCompany', JSON.stringify(selectedCompany.value))
  }
  if (branch) {
    localStorage.setItem('selectedBranch', JSON.stringify(branch))
  } else {
    localStorage.setItem(
      'selectedBranch',
      JSON.stringify({
        id: 0,
        code: '001',
        name: 'Matriz / Principal',
        address: ''
      })
    )
  }
  showBranchesModal.value = false
  window.dispatchEvent(new CustomEvent('deskounta:branch-changed'))
  router.replace('/dashboard')
}

// Paginación
const nextPage = async () => {
  if (!selectedCompanyId.value) return

  await branchStore.fetchBranches({
    companyId: selectedCompanyId.value,
    page: branchStore.page + 1
  })
}

const prevPage = async () => {
  if (!selectedCompanyId.value) return
  if (branchStore.page > 1)
    await branchStore.fetchBranches({
      companyId: selectedCompanyId.value,
      page: branchStore.page - 1
    })
}

onMounted(async () => {
  fetchProfile()
  await fetchCompanies()
})
</script>

<template>
  <div class="companies-page-shell">
    <!-- ============================================================ -->
    <!-- 1. CABECERA SUPERIOR LIMPIA (TOPBAR)                         -->
    <!-- ============================================================ -->
    <header class="companies-topbar">
      <div class="companies-topbar-brand">
        <BrandLogo />
      </div>

      <div class="companies-topbar-actions">
        <router-link
          v-if="isSuperAdmin"
          to="/configuracion-global"
          class="btn-global-config"
        >
          <iconify-icon icon="solar:settings-bold-duotone" class="fs-5"></iconify-icon>
          <span class="btn-global-config-label">Configuración Global</span>
        </router-link>

        <span v-if="isSuperAdmin" class="topbar-divider" aria-hidden="true"></span>

        <button
          type="button"
          class="btn-theme-toggle"
          @click="themeStore.toggleTheme"
          :title="themeStore.themeMode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          aria-label="Cambiar tema"
        >
          <iconify-icon
            :icon="themeStore.themeMode === 'dark' ? 'solar:sun-bold-duotone' : 'solar:moon-bold-duotone'"
            class="fs-5"
          ></iconify-icon>
        </button>

        <div class="topbar-user-block">
          <div class="topbar-avatar-wrap">
            <img
              :src="profilePhoto"
              @error="handleAvatarError"
              alt="Foto de perfil"
              class="topbar-avatar"
            />
            <span class="topbar-status-dot" title="Activo"></span>
          </div>
          <div class="topbar-user-info">
            <div class="topbar-user-name-row">
              <span class="topbar-user-name">{{ profileFullName }}</span>
              <span class="topbar-role-badge">{{ profileRole }}</span>
            </div>
            <div class="topbar-user-meta">{{ profileCompactMeta }}</div>
          </div>
        </div>

        <button
          type="button"
          class="btn-logout-discreet"
          @click="logout"
          title="Cerrar sesión"
        >
          <iconify-icon icon="solar:logout-2-line-duotone" class="fs-5"></iconify-icon>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </header>

    <!-- ============================================================ -->
    <!-- 2. CONTENEDOR PRINCIPAL DE ANCHO COMPLETO                    -->
    <!-- ============================================================ -->
    <main class="companies-main">
      <!-- TARJETA DE BÚSQUEDA -->
      <section class="companies-search-card">
        <div class="search-card-header">
          <h1 class="search-card-title">Elige una empresa</h1>
          <p class="search-card-subtitle">Selecciona la empresa con la que vas a trabajar.</p>
        </div>

        <form class="search-bar-row" @submit.prevent="applySearch">
          <div class="search-input-wrap">
            <iconify-icon icon="solar:magnifer-line-duotone" class="search-input-icon"></iconify-icon>
            <input
              v-model="searchInput"
              type="text"
              class="search-input-control"
              placeholder="Buscar por empresa, RUC o código..."
              @input="applySearch"
            />
          </div>

          <div class="search-bar-buttons">
            <button type="submit" class="btn-search-primary">
              <iconify-icon icon="solar:magnifer-linear" class="fs-5"></iconify-icon>
              <span>Buscar</span>
            </button>
            <button
              type="button"
              class="btn-search-clear"
              :disabled="!searchInput && !appliedSearch"
              @click="clearSearch"
            >
              Limpiar
            </button>
          </div>
        </form>
      </section>

      <!-- ESTADO DE CARGA -->
      <div v-if="companyStore.loading" class="companies-state-card">
        <div class="d-flex align-items-center justify-content-center gap-2 mb-2">
          <div class="spinner-grow text-primary" role="status"><span class="visually-hidden">Cargando...</span></div>
          <div class="spinner-grow text-info" role="status"><span class="visually-hidden">Cargando...</span></div>
          <div class="spinner-grow text-secondary" role="status"><span class="visually-hidden">Cargando...</span></div>
        </div>
        <p class="companies-state-subtitle mb-0">Cargando empresas disponibles...</p>
      </div>

      <!-- ESTADO DE ERROR -->
      <div v-else-if="fetchError" class="companies-state-card is-error">
        <iconify-icon icon="solar:danger-triangle-bold-duotone" class="display-5 text-danger mb-2"></iconify-icon>
        <h5 class="text-danger fw-bold">No se pudieron cargar las empresas</h5>
        <p class="companies-state-subtitle mb-3">{{ fetchError }}</p>
        <button type="button" class="btn btn-outline-danger px-4" @click="fetchCompanies">
          <iconify-icon icon="solar:refresh-line-duotone" class="me-1"></iconify-icon>
          Reintentar conexión
        </button>
      </div>

      <!-- ESTADO VACÍO -->
      <div v-else-if="filteredCompanies.length === 0" class="companies-state-card">
        <iconify-icon icon="solar:buildings-2-linear" class="companies-empty-icon mb-3"></iconify-icon>
        <h4 class="companies-state-title">No se encontraron empresas</h4>
        <p class="companies-state-subtitle mb-3">
          {{ appliedSearch
            ? `No hay coincidencias para "${appliedSearch}". Intenta con otro término o limpia el filtro.`
            : 'Aún no hay empresas registradas o asociadas a tu cuenta.' }}
        </p>
        <div class="d-flex flex-wrap justify-content-center gap-2">
          <button v-if="appliedSearch" type="button" class="btn-search-clear" @click="clearSearch">
            Limpiar búsqueda
          </button>
          <button
            v-else-if="isSuperAdmin"
            type="button"
            class="btn-global-config"
            @click="router.push('/configuracion-global')"
          >
            Ir a Configuración Global
          </button>
        </div>
      </div>

      <!-- GRID RESPONSIVO DE TARJETAS DE EMPRESAS -->
      <section v-else class="companies-grid">
        <article
          v-for="company in filteredCompanies"
          :key="company.id"
          class="company-card"
          :class="{ 'is-loading': loadingCompanyId === company.id, 'is-dimmed': loadingCompanyId && loadingCompanyId !== company.id }"
          @click="loadingCompanyId ? null : selectCompany(company)"
        >
          <div class="company-card-top">
            <div class="company-icon-box">
              <div v-if="loadingCompanyId === company.id" class="spinner-border spinner-border-sm text-primary" role="status">
                <span class="visually-hidden">Ingresando...</span>
              </div>
              <iconify-icon v-else icon="solar:buildings-3-line-duotone" class="fs-4"></iconify-icon>
            </div>

            <div class="company-card-info">
              <h3 class="company-card-name">{{ company.razon_social }}</h3>
              <div class="company-badges-row">
                <span
                  class="company-badge"
                  :class="company.sri_environment === '2' ? 'is-success' : 'is-warning'"
                >
                  <iconify-icon
                    :icon="company.sri_environment === '2' ? 'solar:shield-check-bold' : 'solar:test-tube-minimalistic-bold-duotone'"
                  ></iconify-icon>
                  {{ company.sri_environment === '2' ? 'Producción' : 'Pruebas' }}
                </span>

                <span
                  class="company-badge"
                  :class="company.subscription?.hasActiveSubscription ? 'is-success' : 'is-danger'"
                >
                  <iconify-icon
                    :icon="company.subscription?.hasActiveSubscription ? 'solar:shield-check-bold' : 'solar:danger-triangle-bold'"
                  ></iconify-icon>
                  {{
                    company.subscription?.hasActiveSubscription
                      ? `Suscripción Activa${company.subscription.planName ? ` (${company.subscription.planName})` : ''}`
                      : company.subscription?.status === 'expired'
                        ? 'Suscripción Expirada'
                        : 'Sin Suscripción'
                  }}
                </span>
              </div>
            </div>
          </div>

          <div class="company-card-meta">
            <div class="company-meta-item">
              <iconify-icon icon="solar:card-2-line-duotone" class="fs-5"></iconify-icon>
              <span>RUC: {{ company.ruc || 'No registrado' }}</span>
            </div>
            <div v-if="company.nombre_comercial || company.city || company.address" class="company-meta-item">
              <iconify-icon icon="solar:map-point-line-duotone" class="fs-5"></iconify-icon>
              <span>{{ company.nombre_comercial || company.city || company.address }}</span>
            </div>
          </div>

          <div class="company-card-footer">
            <button
              type="button"
              class="btn-enter-company"
              :disabled="Boolean(loadingCompanyId)"
              @click.stop="selectCompany(company)"
            >
              <span>{{ loadingCompanyId === company.id ? 'Ingresando...' : 'Ingresar →' }}</span>
            </button>
          </div>
        </article>
      </section>
    </main>

    <!-- ============================================================ -->
    <!-- 3. FOOTER ANCLADO ABAJO (STICKY FOOTER)                      -->
    <!-- ============================================================ -->
    <footer class="companies-footer">
      <span>© 2026 Deskounta - Todos los derechos reservados</span>
    </footer>
  </div>

  <!-- MODAL DE SELECCIÓN DE SUCURSAL -->
  <Teleport to="body">
    <div
      v-if="showBranchesModal"
      class="modal fade show d-block"
      style="background: var(--bg-backdrop, rgba(0, 0, 0, 0.65)); z-index: 1055;"
      tabindex="-1"
      @click.self="showBranchesModal = false"
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
        <div class="modal-content rounded-4 shadow-lg border-0 app-modal">
          <div class="modal-header app-modal-header companies-modal-header">
            <div>
              <h5 class="modal-title mb-0 app-modal-title">Sucursales Disponibles</h5>
              <small class="companies-modal-subtitle" v-if="selectedCompany">
                {{ selectedCompany.razon_social }} (RUC: {{ selectedCompany.ruc }})
              </small>
            </div>
            <button type="button" class="btn-close" @click="showBranchesModal = false"></button>
          </div>

          <div class="modal-body p-4 app-modal-body">
            <div v-if="branchStore.loading" class="text-center py-5">
              <div class="d-flex align-items-center justify-content-center gap-2 mb-2">
                <div class="spinner-grow text-primary" role="status"><span class="visually-hidden">Cargando...</span></div>
                <div class="spinner-grow text-info" role="status"><span class="visually-hidden">Cargando...</span></div>
                <div class="spinner-grow text-secondary" role="status"><span class="visually-hidden">Cargando...</span></div>
              </div>
              <p class="text-muted mt-2 mb-0">Cargando sucursales...</p>
            </div>

            <div v-else class="table-responsive">
              <table class="table table-hover align-middle mb-0 crud-table app-table">
                <thead>
                  <tr>
                    <th width="15%">Código</th>
                    <th width="40%">Nombre</th>
                    <th width="30%">Dirección</th>
                    <th width="15%" class="text-end">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="branch in branches"
                    :key="branch.id"
                    style="cursor: pointer;"
                    @click="selectBranch(branch)"
                  >
                    <td>
                      <span class="badge bg-primary-subtle text-primary fw-bold">{{ branch.code }}</span>
                    </td>
                    <td class="fw-semibold">{{ branch.name }}</td>
                    <td class="text-muted">{{ branch.address }}</td>
                    <td class="text-end">
                      <button
                        class="btn btn-sm btn-primary px-3"
                        @click.stop="selectBranch(branch)"
                      >
                        Ingresar
                      </button>
                    </td>
                  </tr>
                  <tr v-if="branches.length === 0">
                    <td colspan="4" class="text-center text-muted py-4">
                      No hay sucursales registradas para esta empresa.
                      <div class="mt-2">
                        <button class="btn btn-sm btn-outline-primary" @click="selectBranch(null)">
                          Continuar al Dashboard
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="modal-footer d-flex justify-content-between app-modal-footer">
            <button class="btn btn-outline-secondary" :disabled="page === 1" @click="prevPage">
              Anterior
            </button>
            <span class="fw-semibold text-muted">
              Página {{ page }}
            </span>
            <button class="btn btn-outline-primary" :disabled="page * limit >= total" @click="nextPage">
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* =====================================================================
 * ESTRUCTURA PRINCIPAL Y STICKY FOOTER
 * ===================================================================== */
.companies-page-shell {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  width: 100%;
  background: var(--bg-app);
  color: var(--text-primary);
}

/* 1. Topbar Limpia */
.companies-topbar {
  width: 100%;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-subtle);
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.companies-topbar-brand {
  display: flex;
  align-items: center;
  min-width: 0;
}

.companies-topbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.topbar-divider {
  width: 1px;
  height: 24px;
  background: var(--border-subtle);
  flex-shrink: 0;
}

.btn-theme-toggle {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-app);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}

.btn-theme-toggle:hover {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.topbar-user-block {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.topbar-avatar-wrap {
  position: relative;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
}

.topbar-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
}

.topbar-status-dot {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--color-success, #10b981);
  border: 2px solid var(--bg-surface);
}

.topbar-user-info {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  min-width: 0;
}

.topbar-user-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.topbar-user-name {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.topbar-role-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 0.6875rem;
  font-weight: 600;
  white-space: nowrap;
}

.topbar-user-meta {
  font-size: 0.75rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 240px;
}

.btn-logout-discreet {
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.8125rem;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}

.btn-logout-discreet:hover {
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-color: var(--color-danger);
}

/* 2. Contenedor Principal de Ancho Completo */
.companies-main {
  flex: 1 0 auto;
  width: 100%;
  max-width: 100%;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-sizing: border-box;
}

.btn-global-config {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 0;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 150ms ease, transform 150ms ease;
  white-space: nowrap;
}

.btn-global-config:hover {
  background: var(--color-primary-hover);
  color: #ffffff;
}

/* Tarjeta de Búsqueda */
.companies-search-card {
  width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 20px 24px;
}

.search-card-header {
  margin-bottom: 14px;
}

.search-card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.search-card-subtitle {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin: 0;
}

.search-bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.search-input-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
}

.search-input-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  font-size: 1.1rem;
  pointer-events: none;
}

.search-input-control {
  width: 100%;
  height: 40px;
  padding: 0 14px 0 40px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-app);
  color: var(--text-primary);
  font-size: 0.875rem;
  outline: none;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.search-input-control::placeholder {
  color: var(--text-muted);
}

.search-input-control:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.search-bar-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-search-primary {
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 0;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.btn-search-primary:hover {
  background: var(--color-primary-hover);
}

.btn-search-clear {
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}

.btn-search-clear:hover:not(:disabled) {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.btn-search-clear:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Estados de carga / error / vacío */
.companies-state-card {
  width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 40px 24px;
  text-align: center;
}

.companies-empty-icon {
  font-size: 3rem;
  color: var(--text-muted);
}

.companies-state-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 6px;
}

.companies-state-subtitle {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* Grid Responsivo de Tarjetas de Empresas */
.companies-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 18px;
  width: 100%;
}

.company-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  cursor: pointer;
  transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
}

.company-card:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm, 0 8px 24px rgba(0, 0, 0, 0.14));
}

.company-card.is-loading {
  cursor: wait;
  border-color: var(--color-primary);
}

.company-card.is-dimmed {
  opacity: 0.6;
}

.company-card-top {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.company-icon-box {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.company-card-info {
  min-width: 0;
  flex: 1 1 auto;
}

.company-card-name {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  line-height: 1.35;
  word-break: break-word;
}

.company-badges-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.company-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.725rem;
  font-weight: 600;
}

.company-badge.is-success {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.company-badge.is-warning {
  background: var(--color-warning-bg);
  color: var(--color-warning);
}

.company-badge.is-danger {
  background: var(--color-danger-bg);
  color: var(--color-danger);
}

.company-card-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.company-meta-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  min-width: 0;
}

.company-meta-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.company-card-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: auto;
}

.btn-enter-company {
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 0;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 0.8125rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.btn-enter-company:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.btn-enter-company:disabled {
  opacity: 0.7;
  cursor: wait;
}

/* 3. Sticky Footer */
.companies-footer {
  margin-top: auto;
  padding: 16px 24px;
  border-top: 1px solid var(--border-subtle);
  font-size: 0.75rem;
  color: var(--text-muted);
  background: var(--bg-surface);
}

/* Modal de Sucursales */
.companies-modal-header {
  background: var(--bg-surface);
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-subtle);
}

.companies-modal-subtitle {
  color: var(--text-secondary);
}

/* =====================================================================
 * RESPONSIVO MÓVIL (<= 768px)
 * ===================================================================== */
@media (max-width: 768px) {
  .companies-topbar {
    padding: 10px 16px;
  }

  .companies-topbar-actions {
    gap: 8px;
  }

  .topbar-user-meta,
  .topbar-role-badge,
  .topbar-divider {
    display: none;
  }

  .btn-global-config-label,
  .btn-logout-discreet span {
    display: none;
  }

  .btn-global-config,
  .btn-logout-discreet {
    width: 36px;
    height: 36px;
    padding: 0;
    justify-content: center;
  }
}

@media (max-width: 640px) {
  .companies-main {
    padding: 16px;
    gap: 16px;
  }

  .companies-search-card {
    padding: 16px;
  }

  .search-bar-row {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input-control {
    font-size: 16px;
  }

  .search-bar-buttons {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .btn-search-primary,
  .btn-search-clear {
    width: 100%;
  }

  .companies-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .company-card {
    padding: 16px;
  }

  .company-card-footer {
    justify-content: stretch;
  }

  .btn-enter-company {
    width: 100%;
    min-height: 40px;
  }

  .companies-footer {
    padding: 14px 16px;
    text-align: center;
  }
}
</style>
