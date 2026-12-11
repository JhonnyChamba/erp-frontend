<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useRouter } from 'vue-router'
import { api } from '@/services/axios'
import { getBranches, type BranchItem } from '@/services/config.service'
import { resolveAvatarUrl, handleAvatarError } from '@/utils/avatar'
import { toast } from '@/utils/toastr'
import BrandLogo from '@/components/common/BrandLogo.vue'

const authStore = useAuthStore()
const themeStore = useThemeStore()
const router = useRouter()

const props = withDefaults(
  defineProps<{
    topNavMode?: boolean
    modules?: Array<{ code: string; description: string; icon?: string }>
    activeModuleCode?: string
  }>(),
  {
    topNavMode: false,
    modules: () => [],
    activeModuleCode: '',
  }
)

const emit = defineEmits(['toggle-sidebar', 'open-customizer', 'select-module'])

const selectedCompany = ref<any>(null)
const selectedBranch = ref<any>(null)
const availableBranches = ref<BranchItem[]>([])
const hasMultipleBranches = computed(() => availableBranches.value.length > 1)
const userName = ref('Usuario')
let sessionCheckTimer: any = null
const userPhoto = computed(() => {
  return resolveAvatarUrl(
    authStore.tokenPayload?.photo_url ||
    localStorage.getItem('userPhoto')
  )
})

const activeRoleLabel = computed(() => {
  return authStore.accessInfo?.roleName || (authStore.tokenPayload?.super_admin ? 'Super Admin' : 'Admin')
})

const isSuperAdmin = computed(() => {
  return Boolean(
    authStore.tokenPayload?.super_admin ||
    authStore.tokenPayload?.developer ||
    authStore.accessInfo?.isSuperAdmin
  )
})

onMounted(() => {
  themeStore.initTheme()
  const comp = localStorage.getItem('selectedCompany')
  if (comp) {
    try { selectedCompany.value = JSON.parse(comp) } catch (e) {}
  }
  const branch = localStorage.getItem('selectedBranch')
  if (branch) {
    try { selectedBranch.value = JSON.parse(branch) } catch (e) {}
  }
  const payload = authStore.tokenPayload
  if (payload?.user_name) {
    userName.value = payload.user_name
  }

  // Si la empresa guardada dice 'Deskounta' o falta razón social real, consultar al backend
  const compId = selectedCompany.value?.id || payload?.company_id
  if (compId) {
    getBranches(Number(compId), { onlyEnabled: true })
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        availableBranches.value = list
      })
      .catch(() => {})
  }
  if (compId && (!selectedCompany.value?.razon_social || selectedCompany.value?.razon_social === 'Deskounta')) {
    api.get(`/company/${compId}`).then(({ data }: any) => {
      if (data) {
        selectedCompany.value = {
          ...selectedCompany.value,
          id: data.id,
          ruc: data.ruc,
          razon_social: data.business_name || data.trade_name || data.description || 'Deskounta',
          nombre_comercial: data.trade_name || data.business_name || 'Deskounta',
        }
        localStorage.setItem('selectedCompany', JSON.stringify(selectedCompany.value))
      }
    }).catch(() => {})
  }

  // Sincronizar foto de perfil si no está en localStorage o para refrescar
  if (!localStorage.getItem('userPhoto') || localStorage.getItem('userPhoto')?.includes('localhost')) {
    api.get('/auth/me').then(({ data }: any) => {
      if (data?.photo_url) {
        localStorage.setItem('userPhoto', data.photo_url)
      }
    }).catch(() => {})
  }

  // Verificación proactiva de expiración de sesión (15 horas)
  sessionCheckTimer = setInterval(() => {
    if (authStore.token && authStore.isTokenExpired) {
      clearInterval(sessionCheckTimer)
      authStore.logout()
      try {
        toast.warning('Tu sesión ha expirado (15 horas). Por favor, inicia sesión nuevamente.')
      } catch (_) {}
      router.replace('/login')
    }
  }, 30000)
})

onUnmounted(() => {
  if (sessionCheckTimer) {
    clearInterval(sessionCheckTimer)
    sessionCheckTimer = null
  }
})

const logout = () => {
  authStore.logout()
  localStorage.removeItem('selectedCompany')
  localStorage.removeItem('selectedBranch')
  router.replace('/login')
}

const companyLabel = computed(() => {
  const comp = selectedCompany.value
  if (comp?.razon_social && comp.razon_social !== 'Deskounta') return comp.razon_social
  if (comp?.nombre_comercial && comp.nombre_comercial !== 'Deskounta') return comp.nombre_comercial
  if (comp?.business_name) return comp.business_name
  if (comp?.trade_name) return comp.trade_name
  if (comp?.description && comp.description !== 'Deskounta') return comp.description
  return comp?.razon_social || comp?.nombre_comercial || 'Deskounta'
})
const branchLabel = computed(() => (selectedBranch.value?.name ? `${selectedBranch.value.name} (${selectedBranch.value.code})` : 'Sucursal General'))
const isProduction = computed(() => selectedCompany.value?.fiscal?.sri_environment === '2' || selectedCompany.value?.sri_environment === '2')

const changeCompany = () => {
  router.push({ path: '/companies', query: { cambiar: 'true' } })
}
</script>

<template>
  <header class="topbar sticky-top" :class="{ 'topbar-horizontal': topNavMode }">
    <div class="with-vertical">
      <nav class="navbar navbar-expand-lg p-0 d-flex align-items-center justify-content-between gap-2">
        
        <!-- LADO IZQUIERDO: LOGO (MODO HORIZONTAL) O TOGGLER (MODO SIDEBAR) + MÓDULOS / EMPRESA -->
        <div class="d-flex align-items-center gap-2 flex-shrink-1" style="min-width: 0;">
          <router-link
            v-if="topNavMode"
            to="/dashboard"
            class="text-nowrap logo-img d-flex align-items-center text-decoration-none me-2 flex-shrink-0"
            title="Ir al Dashboard"
          >
            <BrandLogo size="sm" />
          </router-link>

          <ul v-if="!topNavMode" class="navbar-nav me-2">
            <li class="nav-item nav-icon-hover-bg rounded-circle">
              <a
                class="nav-link sidebartoggler cursor-pointer"
                id="headerCollapse"
                href="javascript:void(0)"
                @click="emit('toggle-sidebar')"
                title="Colapsar / Expandir menú"
              >
                <iconify-icon icon="solar:list-bold-duotone" class="fs-7"></iconify-icon>
              </a>
            </li>
          </ul>

          <!-- Empresa / sucursal activa y ambiente SRI (siempre antes de los módulos) -->
          <div class="dropdown d-none d-md-block" style="min-width: 0;">
            <div
              id="dropContext"
              class="context-pill d-flex align-items-center flex-nowrap gap-2 px-3 py-1 rounded-pill border"
              :class="{ 'cursor-pointer context-pill-action': authStore.canSwitchCompany }"
              :role="authStore.canSwitchCompany ? 'button' : undefined"
              :data-bs-toggle="authStore.canSwitchCompany ? 'dropdown' : undefined"
              :aria-expanded="authStore.canSwitchCompany ? 'false' : undefined"
              :title="authStore.canSwitchCompany ? 'Clic para cambiar de empresa' : undefined"
              style="background-color: var(--bs-subtle-bg); border-color: var(--bs-border-color) !important;"
            >
              <iconify-icon icon="solar:buildings-3-line-duotone" class="text-primary fs-5"></iconify-icon>
              <span class="company-name fw-semibold fs-3" style="color: var(--bs-text-title);">{{ companyLabel }}</span>
              <span
                v-if="isProduction"
                class="env-badge badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0 fs-1 d-inline-flex align-items-center gap-1"
                title="Ambiente SRI: Producción"
              >
                <iconify-icon icon="solar:shield-check-bold"></iconify-icon>
                PRODUCCIÓN
              </span>
              <span
                v-else
                class="env-badge badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill px-2 py-0 fs-1 d-inline-flex align-items-center gap-1"
                title="Ambiente SRI: Pruebas"
              >
                <iconify-icon icon="solar:test-tube-minimalistic-bold-duotone"></iconify-icon>
                PRUEBAS
              </span>
              <template v-if="hasMultipleBranches">
                <span class="text-muted mx-1">|</span>
                <iconify-icon icon="solar:shop-2-line-duotone" class="text-info fs-5"></iconify-icon>
                <span class="branch-name text-info fs-2">{{ branchLabel }}</span>
              </template>
              <iconify-icon v-if="authStore.canSwitchCompany" icon="solar:alt-arrow-down-line-duotone" class="text-muted fs-4 flex-shrink-0"></iconify-icon>
            </div>

            <div
              v-if="authStore.canSwitchCompany"
              class="dropdown-menu shadow-lg rounded-3 py-2 border-0 app-dropdown-menu"
              aria-labelledby="dropContext"
              style="min-width: 270px;"
            >
              <div class="px-3 py-2 border-bottom" style="border-color: var(--bs-border-color) !important;">
                <small class="text-muted d-block">Empresa activa</small>
                <span class="d-block fw-bold fs-3" style="color: var(--bs-text-title);">{{ companyLabel }}</span>
                <small v-if="hasMultipleBranches" class="text-info d-block">{{ branchLabel }}</small>
                <small class="text-muted">Ambiente: {{ isProduction ? 'Producción' : 'Pruebas' }}</small>
              </div>
              <a class="dropdown-item py-2" href="javascript:void(0)" @click="changeCompany">
                <iconify-icon icon="solar:buildings-3-line-duotone" class="fs-5 text-primary"></iconify-icon>
                <span>Cambiar de empresa / sucursal</span>
              </a>
            </div>
          </div>

          <div
            v-if="topNavMode && modules.length > 0"
            class="topbar-context-divider d-none d-md-block"
            aria-hidden="true"
          ></div>

          <!-- PESTAÑAS HORIZONTALES DE MÓDULOS (CUANDO visibleModules <= 6 Y > 1024px) -->
          <nav v-if="topNavMode && modules.length > 0" class="top-nav-tabs d-flex align-items-center gap-1" aria-label="Módulos principales">
            <button
              v-for="mod in modules"
              :key="mod.code"
              type="button"
              class="top-nav-tab"
              :class="{ active: activeModuleCode === mod.code }"
              @click="emit('select-module', mod)"
            >
              <iconify-icon :icon="mod.icon || 'solar:widget-4-line-duotone'" class="fs-5"></iconify-icon>
              <span>{{ mod.description }}</span>
            </button>
          </nav>
        </div>

        <!-- LADO DERECHO: ACCIONES + MODO OSCURO + PERFIL DE USUARIO + SALIR -->
        <ul class="navbar-nav flex-row ms-auto align-items-center justify-content-end gap-1 mb-0">
          
          <!-- MODO OSCURO / CLARO (SPIKE MODEL) -->
          <li class="nav-item nav-icon-hover-bg rounded-circle">
            <a
              class="nav-link moon dark-layout cursor-pointer"
              href="javascript:void(0)"
              v-if="!themeStore.isDark"
              @click="themeStore.toggleTheme"
              title="Cambiar a Modo Oscuro"
            >
              <iconify-icon icon="solar:moon-line-duotone" class="moon fs-6"></iconify-icon>
            </a>
            <a
              class="nav-link sun light-layout cursor-pointer text-warning"
              href="javascript:void(0)"
              v-else
              @click="themeStore.toggleTheme"
              title="Cambiar a Modo Claro"
            >
              <iconify-icon icon="solar:sun-2-line-duotone" class="sun fs-6"></iconify-icon>
            </a>
          </li>

          <!-- PERFIL DE USUARIO (SPIKE PROFILE ITEM) -->
          <li class="nav-item dropdown">
            <a
              class="nav-link position-relative ms-2 cursor-pointer p-0"
              href="javascript:void(0)"
              id="dropProfile"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <div class="d-flex align-items-center flex-shrink-0">
                <div class="user-profile me-sm-2 me-1">
                  <img
                    :src="userPhoto"
                    @error="handleAvatarError"
                    width="38"
                    height="38"
                    class="rounded-circle border border-primary border-2"
                    style="object-fit: cover;"
                    alt="user"
                  />
                </div>
                <div class="d-none d-sm-block text-start">
                  <h6 class="fs-3 mb-0 profile-name">{{ userName }}</h6>
                  <p class="fs-2 lh-base mb-0 profile-subtext">{{ activeRoleLabel }}</p>
                </div>
                <span class="ms-1 text-muted d-none d-sm-inline">
                  <iconify-icon icon="solar:alt-arrow-down-line-duotone" class="fs-4"></iconify-icon>
                </span>
              </div>
            </a>

            <!-- MENÚ DESPLEGABLE DE PERFIL -->
            <div
              class="dropdown-menu dropdown-menu-end shadow-lg rounded-3 py-2 border-0 app-dropdown-menu"
              aria-labelledby="dropProfile"
              style="min-width: 210px;"
            >
              <div class="px-3 py-2 border-bottom" style="border-color: var(--bs-border-color) !important;">
                <span class="d-block fw-bold fs-3" style="color: var(--bs-text-title);">{{ userName }}</span>
                <small class="text-muted">{{ activeRoleLabel }}</small>
              </div>

              <!-- Contexto de empresa en vista móvil -->
              <div class="d-md-none px-3 py-2 border-bottom" style="border-color: var(--bs-border-color) !important;">
                <small class="text-muted d-block">Empresa activa</small>
                <span class="d-block fw-bold fs-3 text-truncate" style="color: var(--bs-text-title); max-width: 220px;">{{ companyLabel }}</span>
                <small class="text-info d-block">{{ branchLabel }}</small>
                <small class="text-muted d-block mb-1">Ambiente: {{ isProduction ? 'Producción' : 'Pruebas' }}</small>
                <button
                  v-if="authStore.canSwitchCompany"
                  type="button"
                  class="btn btn-sm btn-outline-primary rounded-pill mt-1 w-100 d-flex align-items-center justify-content-center gap-1"
                  @click="changeCompany"
                >
                  <iconify-icon icon="solar:buildings-3-line-duotone"></iconify-icon>
                  <span>Cambiar Empresa</span>
                </button>
              </div>
              <router-link
                v-if="isSuperAdmin"
                to="/configuracion-global"
                class="dropdown-item py-2 d-flex align-items-center gap-2 text-primary fw-semibold"
              >
                <iconify-icon icon="solar:settings-bold-duotone" class="fs-5"></iconify-icon>
                <span>Configuración Global</span>
              </router-link>
              <div v-if="isSuperAdmin" class="dropdown-divider my-1"></div>
              <a class="dropdown-item py-2 text-danger" href="javascript:void(0)" @click="logout">
                <iconify-icon icon="solar:logout-2-line-duotone" class="fs-5"></iconify-icon>
                <span>Cerrar Sesión</span>
              </a>
            </div>
          </li>

        </ul>
      </nav>
    </div>
  </header>
</template>

<style scoped>
/* El estilo base del tema fuerza .badge a 40x40 px (círculo): en la barra se ajusta al contenido */
.env-badge {
  width: auto !important;
  height: auto !important;
  display: inline-flex !important;
  align-items: center;
  flex-shrink: 0;
  padding: 0.2rem 0.55rem !important;
  line-height: 1.2;
  white-space: nowrap;
  letter-spacing: 0.02em;
}
/* Textos largos (razón social, sucursal) no ensanchan la barra: se recortan con puntos suspensivos */
.context-pill {
  min-width: 0;
  max-width: 100%;
}
.context-pill-action:hover {
  border-color: var(--bs-primary) !important;
}
.company-name,
.branch-name {
  min-width: 0;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cursor-pointer {
  cursor: pointer;
}
.btn-xs {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
}

.topbar-context-divider {
  width: 1px;
  height: 22px;
  background: var(--border-subtle);
  flex-shrink: 0;
  margin: 0 4px;
}

.topbar-horizontal {
  width: 100%;
  background: var(--bg-surface) !important;
  border-bottom: 1px solid var(--border-subtle) !important;
  border-radius: 0 !important;
  padding: 0 24px;
}

.top-nav-tabs {
  overflow-x: auto;
  scrollbar-width: none;
}

.top-nav-tabs::-webkit-scrollbar {
  display: none;
}

.top-nav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.84rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}

.top-nav-tab:hover {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
}

.top-nav-tab.active {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-weight: 600;
}
</style>
