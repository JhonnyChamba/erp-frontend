<template>
  <div class="min-h-dvh w-full flex bg-ds-bg text-ds-text">
    <!-- Backdrop móvil -->
    <div
      v-if="mobileSidebarOpen && !isTopNavMode"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="mobileSidebarOpen = false"
    />

    <!-- Sidebar vertical (visibleModules > 6 o viewport <= 1024px) -->
    <aside
      v-if="!isTopNavMode"
      :class="[
        'fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-dvh shrink-0 bg-ds-surface border-r border-ds-border flex flex-col transition-all duration-200',
        isMiniSidebar ? 'w-[76px]' : 'w-64',
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      ]"
    >
      <div class="h-16 px-4 border-b border-ds-border flex items-center justify-between shrink-0">
        <router-link
          to="/dashboard"
          class="no-underline overflow-hidden"
          title="Ir al Dashboard"
          @click="handleNavClick('/dashboard')"
        >
          <BrandLogo size="sm" />
        </router-link>
        <button
          type="button"
          class="lg:hidden h-8 w-8 rounded-lg inline-flex items-center justify-center text-ds-text-secondary hover:bg-ds-surface-hover cursor-pointer"
          aria-label="Cerrar menú"
          @click="mobileSidebarOpen = false"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <div v-for="section in groupedSidebarSections" :key="section.label" class="space-y-1">
          <p
            v-if="!isMiniSidebar"
            class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ds-text-muted mb-1"
          >
            {{ section.label }}
          </p>

          <div v-for="mod in section.modules" :key="mod.code" class="space-y-0.5">
            <!-- Módulo con submódulos -->
            <template v-if="getModuleChildren(mod).length > 0">
              <button
                type="button"
                :class="[
                  'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                  isModuleActive(mod)
                    ? 'bg-ds-primary-soft text-ds-primary font-semibold'
                    : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text',
                ]"
                @click="toggleModule(mod.code)"
              >
                <component :is="resolveModuleIcon(mod)" class="h-4 w-4 shrink-0" />
                <span v-if="!isMiniSidebar" class="flex-1 text-left truncate">
                  {{ mod.description }}
                </span>
                <ChevronRight
                  v-if="!isMiniSidebar"
                  :class="[
                    'h-3.5 w-3.5 shrink-0 transition-transform',
                    isOpen(mod.code) ? 'rotate-90' : '',
                  ]"
                />
              </button>

              <ul
                v-if="!isMiniSidebar && isOpen(mod.code)"
                class="pl-6 space-y-0.5 list-none m-0"
              >
                <li v-for="sub in getModuleChildren(mod)" :key="sub.code">
                  <router-link
                    :to="sub.url"
                    :class="[
                      'block rounded-lg px-2.5 py-1.5 text-xs no-underline transition-colors',
                      isSubActive(sub.url)
                        ? 'bg-ds-primary-soft text-ds-primary font-semibold'
                        : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text',
                    ]"
                    @click="handleNavClick(sub.url)"
                  >
                    {{ sub.description }}
                  </router-link>
                </li>
              </ul>
            </template>

            <!-- Módulo directo -->
            <router-link
              v-else
              :to="getDirectModuleUrl(mod)"
              :class="[
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium no-underline transition-colors',
                isModuleActive(mod)
                  ? 'bg-ds-primary-soft text-ds-primary font-semibold'
                  : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text',
              ]"
              @click="handleNavClick(getDirectModuleUrl(mod))"
            >
              <component :is="resolveModuleIcon(mod)" class="h-4 w-4 shrink-0" />
              <span v-if="!isMiniSidebar" class="truncate">{{ mod.description }}</span>
            </router-link>
          </div>
        </div>
      </div>
    </aside>

    <!-- Área Principal -->
    <div class="flex-1 min-w-0 flex flex-col min-h-dvh">
      <AppTopbar
        :top-nav-mode="isTopNavMode"
        :modules="visibleModules"
        :active-module-code="activeModule?.code || ''"
        @select-module="handleSelectTopModule"
        @toggle-sidebar="toggleSidebar"
      />

      <!-- Sub-barra continua en modo horizontal -->
      <nav
        v-if="isTopNavMode && activeModuleSubItems.length > 0"
        class="w-full bg-ds-surface border-b border-ds-border px-6 py-2 flex items-center gap-1 overflow-x-auto"
        aria-label="Submódulos"
      >
        <router-link
          v-for="sub in activeModuleSubItems"
          :key="sub.code"
          :to="sub.url"
          :class="[
            'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap no-underline transition-colors',
            isSubActive(sub.url)
              ? 'bg-ds-primary-soft text-ds-primary'
              : 'text-ds-text-secondary hover:bg-ds-surface-hover hover:text-ds-text',
          ]"
          @click="handleNavClick(sub.url)"
        >
          {{ sub.description }}
        </router-link>
      </nav>

      <main class="flex-1 w-full p-4 sm:p-6 flex flex-col">
        <router-view />
      </main>

      <footer class="w-full py-3 px-6 text-center text-xs text-ds-text-muted border-t border-ds-border">
        Deskounta © 2026 - Sistema ERP Multiempresa
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronRight, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import {
  getCampeonatoSubItems,
  getConfigSubItems,
  getDirectModuleUrl,
  getInventorySubItems,
  getPurchasesSubItems,
  getSalesSubItems,
  groupSidebarModules,
  isCampeonatoMod,
  isConfigMod,
  isInventoryMod,
  isPurchasesMod,
  isSalesMod,
  isSubRouteActive,
  resolveModuleIcon,
  type NavModule,
  type NavSubModule,
} from '@/lib/services/navigation'
import BrandLogo from '@/components/common/BrandLogo.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isMiniSidebar = ref(false)
const mobileSidebarOpen = ref(false)
const MAX_TOP_MODULES = 6
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1280)
const openModules = reactive<Record<string, boolean>>({})

const handleNavClick = (url?: string) => {
  mobileSidebarOpen.value = false
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('deskounta:reset-view', { detail: { url } }))
  }
}

const getModuleChildren = (mod: NavModule): NavSubModule[] => {
  const isSuper = Boolean(authStore.tokenPayload?.super_admin || authStore.accessInfo?.isSuperAdmin)
  const allowedUrls = authStore.accessInfo?.allowedUrls || []
  if (isConfigMod(mod)) return getConfigSubItems(mod)
  if (isCampeonatoMod(mod)) return getCampeonatoSubItems(mod, isSuper, allowedUrls)
  if (isInventoryMod(mod)) return getInventorySubItems(mod)
  if (isPurchasesMod(mod)) return getPurchasesSubItems(mod)
  if (isSalesMod(mod)) return getSalesSubItems(mod)
  return mod.children || []
}

const operationalModules = computed<NavModule[]>(() => {
  const menu = (authStore.accessInfo?.menu || []) as NavModule[]
  return menu.filter((m) => {
    if (m.code === 'MOD-006' || m.description?.toLowerCase().includes('configuraci')) return false
    if (m.children && m.children.length > 0) {
      return getModuleChildren(m).length > 0
    }
    return m.code === 'MOD-007' || Boolean(m.url)
  })
})

const systemModules = computed<NavModule[]>(() => {
  const menu = (authStore.accessInfo?.menu || []) as NavModule[]
  return menu.filter(
    (m) =>
      (m.code === 'MOD-006' || m.description?.toLowerCase().includes('configuraci')) &&
      Boolean(m.children && m.children.length > 0),
  )
})

const visibleModules = computed(() => [...operationalModules.value, ...systemModules.value])

const isTopNavMode = computed(
  () =>
    visibleModules.value.length > 0 &&
    visibleModules.value.length <= MAX_TOP_MODULES &&
    viewportWidth.value > 1024,
)

const isSubActive = (subUrl: string) =>
  isSubRouteActive(subUrl, route.path, route.query as Record<string, unknown>)

const isModuleActive = (mod: NavModule): boolean => {
  const children = getModuleChildren(mod)
  if (children.length > 0) {
    return children.some((sub) => isSubActive(sub.url))
  }
  const directUrl = getDirectModuleUrl(mod).toLowerCase()
  const currentPath = route.path.toLowerCase()
  return currentPath === directUrl || currentPath.startsWith(`${directUrl}/`)
}

const activeModule = computed(() => visibleModules.value.find((m) => isModuleActive(m)) || null)
const activeModuleSubItems = computed(() =>
  activeModule.value ? getModuleChildren(activeModule.value) : [],
)

const groupedSidebarSections = computed(() => groupSidebarModules(visibleModules.value))

const handleSelectTopModule = (mod: NavModule) => {
  const children = getModuleChildren(mod)
  const targetUrl = children.length > 0 && children[0] ? children[0].url : getDirectModuleUrl(mod)
  if (targetUrl) {
    handleNavClick(targetUrl)
    router.push(targetUrl)
  }
}

const toggleModule = (code: string) => {
  openModules[code] = !openModules[code]
}

const isOpen = (code: string) => Boolean(openModules[code])

const toggleSidebar = () => {
  if (viewportWidth.value <= 1024) {
    mobileSidebarOpen.value = !mobileSidebarOpen.value
  } else {
    isMiniSidebar.value = !isMiniSidebar.value
  }
}

const onResize = () => {
  viewportWidth.value = window.innerWidth
  if (viewportWidth.value > 1024) mobileSidebarOpen.value = false
}

watch(
  () => route.fullPath,
  () => {
    for (const mod of visibleModules.value) {
      if (isModuleActive(mod)) {
        openModules[mod.code] = true
      }
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})
</script>
