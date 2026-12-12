<template>
  <header class="w-full sticky top-0 z-30 bg-ds-surface border-b border-ds-border">
    <div class="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <!-- Izquierda: Logo / Toggle + Contexto Empresa + Módulos horizontales -->
      <div class="flex items-center gap-3 min-w-0">
        <router-link
          v-if="topNavMode"
          to="/dashboard"
          class="shrink-0 no-underline"
          title="Ir al Dashboard"
        >
          <BrandLogo size="sm" />
        </router-link>

        <button
          v-else
          type="button"
          class="h-9 w-9 rounded-lg border border-ds-border bg-transparent text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          title="Colapsar / Expandir menú"
          aria-label="Alternar menú"
          @click="emit('toggle-sidebar')"
        >
          <Menu class="h-4 w-4" />
        </button>

        <!-- Píldora de Empresa / Sucursal (antes de los módulos) -->
        <div
          ref="contextRef"
          :class="[
            'relative hidden md:inline-flex items-center rounded-lg border border-ds-border bg-ds-bg text-xs min-w-0',
            topNavMode ? 'max-w-[360px]' : 'max-w-[540px] xl:max-w-[780px]',
          ]"
        >
          <!-- Botón Empresa -->
          <button
            type="button"
            :class="[
              'inline-flex items-center gap-2 px-3 py-1.5 min-w-0 rounded-l-lg transition-colors',
              !hasMultipleBranches ? 'rounded-r-lg' : '',
              authStore.canSwitchCompany
                ? 'cursor-pointer hover:bg-ds-surface-hover'
                : 'cursor-default',
            ]"
            :title="authStore.canSwitchCompany ? 'Clic para cambiar de empresa' : undefined"
            @click="authStore.canSwitchCompany ? toggleCompanyMenu() : undefined"
          >
            <Building2 class="h-4 w-4 text-ds-primary shrink-0" />
            <span class="font-semibold text-ds-text truncate">{{ companyLabel }}</span>
            <Badge :variant="isProduction ? 'success' : 'warning'" class="shrink-0">
              {{ isProduction ? 'PRODUCCIÓN' : 'PRUEBAS' }}
            </Badge>
            <ChevronDown
              v-if="authStore.canSwitchCompany"
              class="h-3.5 w-3.5 text-ds-text-muted shrink-0"
            />
          </button>

          <!-- Botón Sucursal (solo si tiene más de 1 sucursal; siempre clickable) -->
          <template v-if="hasMultipleBranches">
            <span class="h-4 w-px bg-ds-border-strong shrink-0" aria-hidden="true" />
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-r-lg text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text cursor-pointer transition-colors shrink-0"
              title="Clic para cambiar de sucursal"
              @click="toggleBranchMenu"
            >
              <Store class="h-3.5 w-3.5 text-ds-text-secondary shrink-0" />
              <span :class="topNavMode ? 'max-w-[90px] truncate' : 'shrink-0'">
                {{ branchLabel }}
              </span>
              <ChevronDown class="h-3.5 w-3.5 text-ds-text-muted shrink-0" />
            </button>
          </template>

          <!-- Dropdown de Empresa -->
          <div
            v-if="contextOpen && authStore.canSwitchCompany"
            class="absolute left-0 top-full mt-2 w-72 rounded-xl border border-ds-border bg-ds-surface p-2 shadow-lg z-50"
          >
            <div class="px-2.5 py-2 border-b border-ds-border mb-1">
              <p class="text-[11px] text-ds-text-muted mb-0">Empresa activa</p>
              <p class="text-xs font-bold text-ds-text mb-0 truncate">{{ companyLabel }}</p>
              <p v-if="hasMultipleBranches" class="text-[11px] text-ds-text-secondary mb-0">
                {{ branchLabel }}
              </p>
              <p class="text-[11px] text-ds-text-muted mb-0">
                Ambiente: {{ isProduction ? 'Producción' : 'Pruebas' }}
              </p>
            </div>
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ds-text hover:bg-ds-surface-hover cursor-pointer"
              @click="changeCompany"
            >
              <Building2 class="h-4 w-4 text-ds-primary" />
              <span>Cambiar de empresa</span>
            </button>
          </div>

          <!-- Dropdown de Sucursales -->
          <div
            v-if="branchMenuOpen && hasMultipleBranches"
            class="absolute right-0 top-full mt-2 w-64 rounded-xl border border-ds-border bg-ds-surface p-2 shadow-lg z-50"
          >
            <div class="px-2.5 py-1.5 border-b border-ds-border mb-1">
              <p class="text-[11px] font-semibold text-ds-text-secondary mb-0">
                Cambiar de sucursal
              </p>
            </div>
            <div class="max-h-56 overflow-y-auto space-y-0.5">
              <button
                v-for="b in availableBranches"
                :key="b.id"
                type="button"
                class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer"
                :class="
                  Number(selectedBranch?.id) === Number(b.id)
                    ? 'bg-ds-primary-soft text-ds-primary font-semibold'
                    : 'text-ds-text hover:bg-ds-surface-hover'
                "
                @click="selectBranchFromTopbar(b)"
              >
                <span class="truncate">{{ b.name }} ({{ b.code }})</span>
                <Check v-if="Number(selectedBranch?.id) === Number(b.id)" class="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        <span
          v-if="topNavMode && modules.length > 0"
          class="hidden md:block h-6 w-px bg-ds-border shrink-0"
          aria-hidden="true"
        />

        <!-- Pestañas horizontales de módulos -->
        <nav
          v-if="topNavMode && modules.length > 0"
          class="flex items-center gap-1 overflow-x-auto"
          aria-label="Módulos principales"
        >
          <button
            v-for="mod in modules"
            :key="mod.code"
            type="button"
            :class="[
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
              activeModuleCode === mod.code
                ? 'bg-ds-primary-soft text-ds-primary font-semibold'
                : 'text-ds-text-secondary hover:text-ds-text hover:bg-ds-surface-hover',
            ]"
            @click="emit('select-module', mod)"
          >
            <component :is="resolveModuleIcon(mod)" class="h-4 w-4 shrink-0" />
            <span>{{ mod.description }}</span>
          </button>
        </nav>
      </div>

      <!-- Derecha: Tema + Perfil -->
      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          class="h-9 w-9 rounded-lg border border-ds-border bg-transparent text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text inline-flex items-center justify-center cursor-pointer transition-colors"
          :title="themeStore.isDark ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
          aria-label="Cambiar tema"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.isDark" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <div ref="profileRef" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-ds-surface-hover cursor-pointer transition-colors"
            @click="profileOpen = !profileOpen"
          >
            <img
              :src="userPhoto"
              alt="Usuario"
              class="h-8 w-8 rounded-full object-cover border border-ds-border"
              @error="handleAvatarError"
            />
            <div class="hidden sm:block text-left">
              <p class="text-xs font-semibold text-ds-text mb-0 leading-tight">{{ userName }}</p>
              <p class="text-[11px] text-ds-text-secondary mb-0 leading-tight">{{ activeRoleLabel }}</p>
            </div>
            <ChevronDown class="h-3.5 w-3.5 text-ds-text-muted hidden sm:block" />
          </button>

          <div
            v-if="profileOpen"
            class="absolute right-0 mt-2 w-60 rounded-xl border border-ds-border bg-ds-surface p-2 shadow-lg z-50"
          >
            <div class="px-2.5 py-2 border-b border-ds-border mb-1">
              <p class="text-xs font-bold text-ds-text mb-0">{{ userName }}</p>
              <p class="text-[11px] text-ds-text-secondary mb-0">{{ activeRoleLabel }}</p>
            </div>

            <div class="md:hidden px-2.5 py-2 border-b border-ds-border mb-1 space-y-1">
              <p class="text-[11px] text-ds-text-muted mb-0">Empresa activa</p>
              <p class="text-xs font-semibold text-ds-text mb-0 truncate">{{ companyLabel }}</p>
              <p v-if="hasMultipleBranches" class="text-[11px] text-ds-text-secondary mb-0">
                {{ branchLabel }}
              </p>
              <Button
                v-if="authStore.canSwitchCompany"
                variant="outline"
                size="sm"
                block
                class="mt-1"
                @click="changeCompany"
              >
                <Building2 class="h-3.5 w-3.5" />
                <span>Cambiar Empresa</span>
              </Button>
            </div>

            <router-link
              v-if="isSuperAdmin"
              to="/configuracion-global"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ds-text hover:bg-ds-surface-hover no-underline"
              @click="profileOpen = false"
            >
              <Settings class="h-4 w-4 text-ds-primary" />
              <span>Configuración Global</span>
            </router-link>

            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ds-danger hover:bg-ds-danger-soft cursor-pointer"
              @click="logout"
            >
              <LogOut class="h-4 w-4" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Building2, Check, ChevronDown, LogOut, Menu, Moon, Settings, Store, Sun } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { api } from '@/services/axios'
import { getBranches, type BranchItem } from '@/services/config.service'
import { resolveAvatarUrl, handleAvatarError } from '@/utils/avatar'
import { toastService } from '@/lib/services/toast'
import { resolveModuleIcon, type NavModule } from '@/lib/services/navigation'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import BrandLogo from '@/components/common/BrandLogo.vue'

interface StoredCompany {
  id?: number
  ruc?: string
  razon_social?: string
  nombre_comercial?: string
  business_name?: string
  trade_name?: string
  description?: string
  sri_environment?: string
  fiscal?: { sri_environment?: string }
}

interface StoredBranch {
  id?: number
  name?: string
  code?: string
}

withDefaults(
  defineProps<{
    topNavMode?: boolean
    modules?: NavModule[]
    activeModuleCode?: string
  }>(),
  {
    topNavMode: false,
    modules: () => [],
    activeModuleCode: '',
  },
)

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
  (e: 'select-module', mod: NavModule): void
}>()

const authStore = useAuthStore()
const themeStore = useThemeStore()
const router = useRouter()

const selectedCompany = ref<StoredCompany | null>(null)
const selectedBranch = ref<StoredBranch | null>(null)
const availableBranches = ref<BranchItem[]>([])
const userName = ref('Usuario')
const contextOpen = ref(false)
const profileOpen = ref(false)
const contextRef = ref<HTMLElement | null>(null)
const profileRef = ref<HTMLElement | null>(null)
let sessionCheckTimer: ReturnType<typeof setInterval> | null = null

const hasMultipleBranches = computed(() => availableBranches.value.length > 1)
const userPhoto = computed(() =>
  resolveAvatarUrl(authStore.tokenPayload?.photo_url || localStorage.getItem('userPhoto')),
)
const activeRoleLabel = computed(
  () => authStore.accessInfo?.roleName || (authStore.tokenPayload?.super_admin ? 'Super Admin' : 'Admin'),
)
const isSuperAdmin = computed(() =>
  Boolean(
    authStore.tokenPayload?.super_admin ||
      authStore.tokenPayload?.developer ||
      authStore.accessInfo?.isSuperAdmin,
  ),
)

const companyLabel = computed(() => {
  const comp = selectedCompany.value
  if (comp?.razon_social && comp.razon_social !== 'Deskounta') return comp.razon_social
  if (comp?.nombre_comercial && comp.nombre_comercial !== 'Deskounta') return comp.nombre_comercial
  if (comp?.business_name) return comp.business_name
  if (comp?.trade_name) return comp.trade_name
  if (comp?.description && comp.description !== 'Deskounta') return comp.description
  return comp?.razon_social || comp?.nombre_comercial || 'Deskounta'
})

const branchLabel = computed(() =>
  selectedBranch.value?.name
    ? `${selectedBranch.value.name} (${selectedBranch.value.code})`
    : 'Sucursal General',
)

const isProduction = computed(
  () =>
    selectedCompany.value?.fiscal?.sri_environment === '2' ||
    selectedCompany.value?.sri_environment === '2',
)

const onDocClick = (e: MouseEvent) => {
  const target = e.target as Node
  if ((contextOpen.value || branchMenuOpen.value) && !contextRef.value?.contains(target)) {
    contextOpen.value = false
    branchMenuOpen.value = false
  }
  if (profileOpen.value && !profileRef.value?.contains(target)) profileOpen.value = false
}

const branchMenuOpen = ref(false)

const toggleCompanyMenu = () => {
  branchMenuOpen.value = false
  contextOpen.value = !contextOpen.value
}

const toggleBranchMenu = () => {
  contextOpen.value = false
  branchMenuOpen.value = !branchMenuOpen.value
}

const selectBranchFromTopbar = (branch: BranchItem) => {
  selectedBranch.value = branch
  localStorage.setItem('selectedBranch', JSON.stringify(branch))
  window.dispatchEvent(new CustomEvent('deskounta:branch-changed'))
  branchMenuOpen.value = false
  toastService.success(`Sucursal activa: ${branch.name} (${branch.code})`)
}

const changeCompany = () => {
  contextOpen.value = false
  profileOpen.value = false
  router.push({ path: '/companies', query: { cambiar: 'true' } })
}

const logout = () => {
  authStore.logout()
  localStorage.removeItem('selectedCompany')
  localStorage.removeItem('selectedBranch')
  router.replace('/login')
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  themeStore.initTheme()

  try {
    const comp = localStorage.getItem('selectedCompany')
    if (comp) selectedCompany.value = JSON.parse(comp) as StoredCompany
    const branch = localStorage.getItem('selectedBranch')
    if (branch) selectedBranch.value = JSON.parse(branch) as StoredBranch
  } catch {
    // ignore storage errors
  }

  const payload = authStore.tokenPayload
  if (payload?.user_name) userName.value = payload.user_name

  const compId = selectedCompany.value?.id || payload?.company_id
  if (compId) {
    getBranches(Number(compId), { onlyEnabled: true })
      .then((res: unknown) => {
        const list = Array.isArray((res as { data?: BranchItem[] })?.data)
          ? (res as { data: BranchItem[] }).data
          : Array.isArray(res)
            ? (res as BranchItem[])
            : []
        availableBranches.value = list
      })
      .catch(() => {})
  }

  if (
    compId &&
    (!selectedCompany.value?.razon_social || selectedCompany.value?.razon_social === 'Deskounta')
  ) {
    api
      .get(`/company/${compId}`)
      .then(({ data }) => {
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
      })
      .catch(() => {})
  }

  if (!localStorage.getItem('userPhoto') || localStorage.getItem('userPhoto')?.includes('localhost')) {
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (data?.photo_url) localStorage.setItem('userPhoto', data.photo_url)
      })
      .catch(() => {})
  }

  sessionCheckTimer = setInterval(() => {
    if (authStore.token && authStore.isTokenExpired) {
      if (sessionCheckTimer) clearInterval(sessionCheckTimer)
      authStore.logout()
      toastService.warning('Tu sesión ha expirado (15 horas). Por favor, inicia sesión nuevamente.')
      router.replace('/login')
    }
  }, 30000)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
  if (sessionCheckTimer) {
    clearInterval(sessionCheckTimer)
    sessionCheckTimer = null
  }
})
</script>
