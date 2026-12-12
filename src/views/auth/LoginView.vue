<template>
  <div class="min-h-dvh w-full flex items-center justify-center bg-ds-bg p-5">
    <!-- Toast flotante de sesión expirada -->
    <div
      v-if="showSessionExpiredToast"
      role="alert"
      class="fixed top-5 right-5 z-50 w-full max-w-sm rounded-lg border border-ds-border border-l-4 border-l-ds-warning bg-ds-surface p-3.5 shadow-lg"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-sm font-semibold text-ds-text">
          <AlertTriangle class="h-4 w-4 text-ds-warning" />
          <span>Atención</span>
        </span>
        <button
          type="button"
          class="text-ds-text-muted hover:text-ds-text cursor-pointer"
          aria-label="Cerrar aviso"
          @click="showSessionExpiredToast = false"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
      <p class="text-xs text-ds-text-secondary mt-1 mb-0">
        Tu sesión ha expirado. Por favor inicia sesión nuevamente.
      </p>
    </div>

    <!-- Tarjeta dividida en 2 columnas -->
    <div class="w-full max-w-[960px] min-h-[560px] bg-ds-surface border border-ds-border rounded-[14px] overflow-hidden flex shadow-xl">
      <!-- Panel izquierdo: Presentación corporativa -->
      <aside class="hidden md:flex w-1/2 bg-ds-surface-alt border-r border-ds-border p-10 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(37,99,235,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(37,99,235,0.06)_1px,transparent_1px)] bg-[size:32px_32px]"
        />

        <div class="relative z-10">
          <BrandLogo />

          <h1 class="text-2xl font-bold text-ds-text mt-6 mb-0 leading-snug">
            Gestión Integral &amp; Facturación Inteligente
          </h1>
          <p class="text-sm text-ds-text-secondary mt-2 mb-0 leading-relaxed">
            Control total de ventas, compras, clientes, inventario y sucursales en tiempo real.
          </p>

          <div class="mt-6 space-y-3">
            <div
              v-for="item in features"
              :key="item.title"
              class="flex items-center gap-3.5 rounded-[10px] border border-ds-border bg-ds-surface p-3.5"
            >
              <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ds-primary-soft text-ds-primary">
                <component :is="item.icon" class="h-4 w-4" />
              </div>
              <div>
                <p class="text-sm font-semibold text-ds-text mb-0">{{ item.title }}</p>
                <p class="text-xs text-ds-text-secondary mb-0">{{ item.subtitle }}</p>
              </div>
            </div>
          </div>
        </div>

        <footer class="relative z-10 flex items-center justify-between pt-6">
          <span class="text-xs text-ds-text-muted">© 2026 Deskounta ERP</span>
          <Badge variant="primary">v1.3 Enterprise</Badge>
        </footer>
      </aside>

      <!-- Panel derecho: Formulario de acceso -->
      <section class="w-full md:w-1/2 bg-ds-surface p-7 sm:p-10 flex flex-col justify-center relative">
        <button
          type="button"
          class="absolute top-6 right-6 h-9 w-9 rounded-lg border border-ds-border bg-ds-bg text-ds-text-secondary hover:text-ds-text hover:bg-ds-surface-hover inline-flex items-center justify-center cursor-pointer transition-colors"
          :title="themeStore.themeMode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          aria-label="Cambiar tema"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.themeMode === 'dark'" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <div class="md:hidden mb-6">
          <BrandLogo size="sm" />
        </div>

        <div class="flex flex-col gap-1.5 mb-7">
          <h2 class="text-2xl font-bold text-ds-text mb-0">
            Bienvenido a <span class="text-ds-primary">Deskounta</span>
          </h2>
          <p class="text-sm text-ds-text-secondary mb-0">
            Ingresa tus credenciales para acceder al sistema ERP.
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="login">
          <FormField label="Correo electrónico o usuario" html-for="login-email">
            <Input
              id="login-email"
              v-model="email"
              autocomplete="username"
              placeholder="ejemplo@deskounta.ec"
              required
            >
              <template #prefix>
                <Mail class="h-4 w-4" />
              </template>
            </Input>
          </FormField>

          <FormField label="Contraseña" html-for="login-password">
            <Input
              id="login-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="••••••••"
              required
            >
              <template #prefix>
                <Lock class="h-4 w-4" />
              </template>
              <template #suffix>
                <button
                  type="button"
                  class="text-ds-text-muted hover:text-ds-text cursor-pointer"
                  :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" class="h-4 w-4" />
                  <Eye v-else class="h-4 w-4" />
                </button>
              </template>
            </Input>
          </FormField>

          <div class="pt-2">
            <Button type="submit" size="lg" block :loading="loading">
              <LogIn v-if="!loading" class="h-4 w-4" />
              <span>{{ loading ? 'Iniciando sesión...' : 'Iniciar Sesión' }}</span>
            </Button>
          </div>
        </form>

        <div class="mt-5 text-center">
          <button
            type="button"
            class="text-xs text-ds-text-secondary hover:text-ds-text bg-transparent border-0 cursor-pointer transition-colors"
            @click="onForgotPassword"
          >
            ¿Olvidaste tu contraseña? Contacta al administrador del sistema.
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle,
  Boxes,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  LogIn,
  Mail,
  Moon,
  Network,
  Sun,
  X,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useLoadingStore } from '@/stores/loading.store'
import { getBranches } from '@/services/config.service'
import { api } from '@/services/axios'
import { toastService } from '@/lib/services/toast'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import BrandLogo from '@/components/common/BrandLogo.vue'

const features = [
  { icon: FileCheck2, title: 'Facturación Electrónica SRI', subtitle: 'Autorización en tiempo real' },
  { icon: Network, title: 'Multi-Empresa y Sucursales', subtitle: 'Control centralizado' },
  { icon: Boxes, title: 'Inventario & Contabilidad', subtitle: 'Trazabilidad completa' },
]

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const showSessionExpiredToast = ref(false)

watch(errorMessage, (msg) => {
  if (msg) toastService.error(msg, 'Inicio de Sesión')
})

const authStore = useAuthStore()
const themeStore = useThemeStore()
const loadingStore = useLoadingStore()
const route = useRoute()
const router = useRouter()

onMounted(() => {
  const expiredFlag = route.query.expired
  if (expiredFlag === '1' || expiredFlag === 'true') {
    showSessionExpiredToast.value = true
    setTimeout(() => {
      showSessionExpiredToast.value = false
    }, 8000)
  }
})

const onForgotPassword = () => {
  toastService.info(
    'Comunícate con el administrador del sistema para restablecer tus credenciales de acceso.',
    'Recuperación de acceso',
  )
}

const login = async () => {
  if (!email.value || !password.value) {
    errorMessage.value = 'Por favor ingresa usuario y contraseña.'
    return
  }
  loading.value = true
  errorMessage.value = ''
  loadingStore.show('Iniciando sesión...')

  try {
    await authStore.login(email.value, password.value)
    const payload = authStore.tokenPayload

    if (payload?.super_admin || payload?.developer || payload?.multi_company) {
      await router.push('/companies')
      return
    }

    const assignedCompId = payload?.company_id || 1

    try {
      const { data: compData } = await api.get(`/company/${assignedCompId}`)
      localStorage.setItem(
        'selectedCompany',
        JSON.stringify({
          id: assignedCompId,
          ruc: compData.ruc,
          razon_social:
            compData.business_name || compData.trade_name || compData.description || 'Deskounta',
          nombre_comercial: compData.trade_name || compData.business_name || 'Deskounta',
          fiscal: { sri_environment: compData.sri_environment || '1' },
        }),
      )
    } catch {
      localStorage.setItem(
        'selectedCompany',
        JSON.stringify({
          id: assignedCompId,
          razon_social: 'Deskounta',
          nombre_comercial: 'Deskounta',
        }),
      )
    }

    const access = await authStore.fetchCompanyAccess(assignedCompId)

    if (!access || !access.hasActiveSubscription) {
      authStore.logout()
      localStorage.removeItem('selectedCompany')
      localStorage.removeItem('selectedBranch')

      const isExpired = access?.subscriptionStatus === 'expired'
      errorMessage.value = isExpired
        ? 'La suscripción de la empresa ha expirado. Por favor, comunícate con el administrador para renovarla.'
        : 'La empresa no cuenta con una suscripción activa. Por favor, comunícate con el administrador del sistema.'
      return
    }

    localStorage.removeItem('selectedBranch')
    try {
      const res: unknown = await getBranches(assignedCompId, { onlyEnabled: true })
      const list = Array.isArray((res as { data?: unknown[] })?.data)
        ? (res as { data: unknown[] }).data
        : Array.isArray(res)
          ? res
          : []
      if (list.length === 1) localStorage.setItem('selectedBranch', JSON.stringify(list[0]))
    } catch {
      // sin sucursal seleccionada: se continúa al dashboard
    }
    toastService.success('¡Bienvenido al sistema!', 'Sesión Iniciada')
    await router.push('/dashboard')
  } catch (error: unknown) {
    console.error('Error al iniciar sesión:', error)
    errorMessage.value =
      (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
      'Credenciales incorrectas. Verifica tu correo y contraseña.'
  } finally {
    loading.value = false
    loadingStore.hide()
  }
}
</script>
