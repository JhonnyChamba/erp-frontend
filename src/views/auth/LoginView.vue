<script setup lang="ts">
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useLoadingStore } from '@/stores/loading.store'
import { getBranches } from '@/services/config.service'
import { api } from '@/services/axios'
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from '@/utils/toastr'
import BrandLogo from '@/components/common/BrandLogo.vue'

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const showSessionExpiredToast = ref(false)

watch(errorMessage, (msg) => {
  if (msg) toast.error(msg, 'Inicio de Sesión')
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
  toast.info(
    'Comunícate con el administrador del sistema para restablecer tus credenciales de acceso.',
    'Recuperación de acceso'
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

    if (payload?.super_admin || payload?.developer) {
      await router.push('/companies')
      return
    }

    if (payload?.multi_company) {
      await router.push('/companies')
      return
    }

    // Usuario regular o administrador de una única empresa
    const assignedCompId = payload?.company_id || 1

    // 1. Cargar datos de la empresa asignada
    try {
      const { data: compData } = await api.get(`/company/${assignedCompId}`)
      localStorage.setItem(
        'selectedCompany',
        JSON.stringify({
          id: assignedCompId,
          ruc: compData.ruc,
          razon_social: compData.business_name || compData.trade_name || compData.description || 'Deskounta',
          nombre_comercial: compData.trade_name || compData.business_name || 'Deskounta',
          fiscal: {
            sri_environment: compData.sri_environment || '1',
          },
        })
      )
    } catch {
      localStorage.setItem(
        'selectedCompany',
        JSON.stringify({
          id: assignedCompId,
          razon_social: 'Deskounta',
          nombre_comercial: 'Deskounta',
        })
      )
    }

    // 2. Verificar suscripción y permisos de la empresa
    const access = await authStore.fetchCompanyAccess(assignedCompId)

    if (!access || !access.hasActiveSubscription) {
      // Bloquear ingreso: la empresa no tiene suscripción activa o vigente
      authStore.logout()
      localStorage.removeItem('selectedCompany')
      localStorage.removeItem('selectedBranch')

      const isExpired = access?.subscriptionStatus === 'expired'
      errorMessage.value = isExpired
        ? 'La suscripción de la empresa ha expirado. Por favor, comunícate con el administrador para renovarla.'
        : 'La empresa no cuenta con una suscripción activa. Por favor, comunícate con el administrador del sistema.'

      return
    }

    // 3. Si tiene suscripción activa, continuar con sucursales e ingresar al dashboard
    localStorage.removeItem('selectedBranch')
    try {
      const res: any = await getBranches(assignedCompId, { onlyEnabled: true })
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
      if (list.length === 1) localStorage.setItem('selectedBranch', JSON.stringify(list[0]))
    } catch {
      // sin sucursal seleccionada: se continúa al dashboard
    }
    toast.success('¡Bienvenido al sistema!', 'Sesión Iniciada')
    await router.push('/dashboard')
  } catch (error: any) {
    console.error('Error al iniciar sesión:', error)
    errorMessage.value =
      error.response?.data?.message || 'Credenciales incorrectas. Verifica tu correo y contraseña.'
  } finally {
    loading.value = false
    loadingStore.hide()
  }
}
</script>

<template>
  <div class="login-page">
    <!-- Notificación flotante de sesión expirada -->
    <div v-if="showSessionExpiredToast" class="session-expired-toast" role="alert">
      <div class="session-toast-header">
        <span class="session-toast-title">
          <iconify-icon icon="lucide:alert-triangle" class="session-toast-icon"></iconify-icon>
          <span>Atención</span>
        </span>
        <button
          type="button"
          class="session-toast-close"
          aria-label="Cerrar aviso"
          @click="showSessionExpiredToast = false"
        >
          <iconify-icon icon="lucide:x"></iconify-icon>
        </button>
      </div>
      <p class="session-toast-body">
        Tu sesión ha expirado. Por favor inicia sesión nuevamente.
      </p>
    </div>

    <!-- Tarjeta central dividida en 2 columnas -->
    <div class="login-split-card">
      <!-- PANEL IZQUIERDO: PRESENTACIÓN CORPORATIVA (50%) -->
      <aside class="login-brand-panel">
        <div class="brand-grid-texture" aria-hidden="true"></div>
        <svg
          class="brand-waves-texture"
          viewBox="0 0 480 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M0 170 C 120 120, 220 205, 340 145 C 405 112, 445 118, 480 135"
            stroke="currentColor"
            stroke-width="1.25"
          />
          <path
            d="M0 195 C 130 145, 240 220, 360 165 C 415 140, 450 148, 480 162"
            stroke="currentColor"
            stroke-width="1"
          />
        </svg>

        <div class="brand-content-top">
          <!-- Logotipo geométrico Deskounta -->
          <div class="brand-logo-row">
            <BrandLogo />
          </div>

          <h1 class="brand-title">Gestión Integral &amp; Facturación Inteligente</h1>
          <p class="brand-subtitle">
            Control total de ventas, compras, clientes, inventario y sucursales en tiempo real.
          </p>

          <!-- 3 Tarjetas de Pilares -->
          <div class="feature-cards-list">
            <div class="feature-card">
              <div class="feature-icon-wrap">
                <iconify-icon icon="lucide:file-check-2" class="feature-icon"></iconify-icon>
              </div>
              <div class="feature-text">
                <div class="feature-title">Facturación Electrónica SRI</div>
                <div class="feature-sub">Autorización en tiempo real</div>
              </div>
            </div>

            <div class="feature-card">
              <div class="feature-icon-wrap">
                <iconify-icon icon="lucide:network" class="feature-icon"></iconify-icon>
              </div>
              <div class="feature-text">
                <div class="feature-title">Multi-Empresa y Sucursales</div>
                <div class="feature-sub">Control centralizado</div>
              </div>
            </div>

            <div class="feature-card">
              <div class="feature-icon-wrap">
                <iconify-icon icon="lucide:boxes" class="feature-icon"></iconify-icon>
              </div>
              <div class="feature-text">
                <div class="feature-title">Inventario &amp; Contabilidad</div>
                <div class="feature-sub">Trazabilidad completa</div>
              </div>
            </div>
          </div>
        </div>

        <footer class="brand-footer">
          <span class="brand-copyright">© 2026 Deskounta ERP</span>
          <span class="brand-version-badge">v1.3 Enterprise</span>
        </footer>
      </aside>

      <!-- PANEL DERECHO: FORMULARIO DE ACCESO (50%) -->
      <section class="login-form-panel">
        <!-- Botón de tema arriba a la derecha -->
        <button
          type="button"
          class="theme-toggle-btn"
          @click="themeStore.toggleTheme"
          :title="themeStore.themeMode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          aria-label="Cambiar tema"
        >
          <iconify-icon
            :icon="themeStore.themeMode === 'dark' ? 'lucide:sun' : 'lucide:moon'"
            class="theme-toggle-icon"
          ></iconify-icon>
        </button>

        <!-- Marca compacta visible solo en móvil (<= 768px) -->
        <div class="mobile-brand-header">
          <BrandLogo size="sm" />
        </div>

        <div class="login-form-header">
          <h2 class="form-title">
            Bienvenido a <span class="form-title-accent">Deskounta</span>
          </h2>
          <p class="form-subtitle">Ingresa tus credenciales para acceder al sistema ERP.</p>
        </div>

        <form class="login-form" @submit.prevent="login">
          <!-- Campo Email / Usuario (una pieza) -->
          <div class="field-group">
            <label for="login-email" class="field-label">Correo electrónico o usuario</label>
            <div class="input-wrapper">
              <iconify-icon icon="lucide:mail" class="input-icon-left"></iconify-icon>
              <input
                id="login-email"
                v-model="email"
                type="text"
                autocomplete="username"
                class="field-input"
                placeholder="ejemplo@deskounta.ec"
                required
              />
            </div>
          </div>

          <!-- Campo Contraseña (una pieza con icono y ojo integrados) -->
          <div class="field-group">
            <label for="login-password" class="field-label">Contraseña</label>
            <div class="input-wrapper">
              <iconify-icon icon="lucide:lock" class="input-icon-left"></iconify-icon>
              <input
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                class="field-input field-input-password"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                class="password-toggle-btn"
                @click="showPassword = !showPassword"
                :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                title="Mostrar/Ocultar contraseña"
              >
                <iconify-icon :icon="showPassword ? 'lucide:eye-off' : 'lucide:eye'"></iconify-icon>
              </button>
            </div>
          </div>

          <button type="submit" class="submit-btn" :disabled="loading">
            <span v-if="loading" class="btn-spinner" aria-hidden="true"></span>
            <iconify-icon v-else icon="lucide:log-in" class="submit-btn-icon"></iconify-icon>
            <span>{{ loading ? 'Iniciando sesión...' : 'Iniciar Sesión' }}</span>
          </button>
        </form>

        <div class="form-footer">
          <button type="button" class="forgot-link" @click="onForgotPassword">
            ¿Olvidaste tu contraseña? Contacta al administrador del sistema.
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* =========================================================
   LOGIN EJECUTIVO DIVIDIDO EN 2 COLUMNAS (100% THEME.CSS)
   ========================================================= */
.login-page {
  min-height: 100dvh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-app);
  padding: 20px;
  box-sizing: border-box;
}

.login-split-card {
  width: 100%;
  max-width: 960px;
  min-height: 560px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  box-shadow: var(--shadow-lg, 0 20px 40px rgba(0, 0, 0, 0.08));
}

/* =========================================================
   PANEL IZQUIERDO: PRESENTACIÓN CORPORATIVA (50%)
   ========================================================= */
.login-brand-panel {
  width: 50%;
  background: var(--bg-left-panel, var(--bg-surface-alt, var(--bg-app)));
  border-right: 1px solid var(--border-subtle);
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
}

.brand-grid-texture {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(37, 99, 235, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(37, 99, 235, 0.06) 1px, transparent 1px);
  background-size: 32px 32px;
}

.brand-waves-texture {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: auto;
  pointer-events: none;
  color: rgba(37, 99, 235, 0.08);
}

.brand-content-top {
  position: relative;
  z-index: 1;
}

.brand-logo-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-logo-mark {
  flex-shrink: 0;
}

.logo-bg {
  fill: var(--color-primary-soft);
}

.logo-facet-main {
  fill: var(--color-primary);
}

.logo-facet-highlight {
  fill: var(--color-primary-hover);
  opacity: 0.85;
}

.logo-cutout {
  fill: var(--bg-surface);
}

.brand-logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.brand-name {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.brand-tagline {
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--text-secondary);
  margin-top: 2px;
}

.brand-title {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 24px 0 0;
  line-height: 1.3;
}

.brand-subtitle {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin: 8px 0 0;
  line-height: 1.4;
}

.feature-cards-list {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feature-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.feature-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--color-primary-soft);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.feature-icon {
  font-size: 1.15rem;
  color: var(--color-primary);
}

.feature-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.feature-sub {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 2px;
}

.brand-footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 20px;
  margin-top: 24px;
  border-top: 1px solid var(--border-subtle);
}

.brand-copyright {
  color: var(--text-secondary);
  font-size: 0.75rem;
}

.brand-version-badge {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 0.75rem;
  font-weight: 500;
}

/* =========================================================
   PANEL DERECHO: FORMULARIO DE ACCESO (50%)
   ========================================================= */
.login-form-panel {
  width: 50%;
  background: var(--bg-surface);
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  position: relative;
}

.theme-toggle-btn {
  position: absolute;
  top: 24px;
  right: 24px;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle) !important;
  background: var(--bg-app);
  color: var(--text-secondary);
  box-shadow: none !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.theme-toggle-btn:hover {
  color: var(--text-primary);
  background: var(--bg-surface-hover, var(--bg-app));
}

.theme-toggle-icon {
  font-size: 1.05rem;
}

.mobile-brand-header {
  display: none;
  align-items: center;
  gap: 10px;
  margin-bottom: 24px;
}

.mobile-brand-name {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
}

.login-form-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 24px;
}

.form-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  line-height: 1.25;
}

.form-title-accent {
  color: var(--color-primary);
}

.form-subtitle {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.4;
}

.login-form {
  display: flex;
  flex-direction: column;
}

.field-group {
  display: flex;
  flex-direction: column;
  margin-bottom: 16px;
}

.field-group:last-of-type {
  margin-bottom: 0;
}

.field-label {
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
  margin-bottom: 6px;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon-left {
  position: absolute;
  left: 12px;
  font-size: 1rem;
  color: var(--text-secondary);
  pointer-events: none;
}

.field-input {
  width: 100%;
  height: 42px;
  background: var(--bg-input, var(--bg-app));
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 0.875rem;
  padding: 0 12px 0 38px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}

.field-input-password {
  padding-right: 42px;
}

.field-input::placeholder {
  color: var(--text-muted, var(--text-secondary));
  opacity: 0.7;
}

.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.password-toggle-btn {
  position: absolute;
  right: 8px;
  width: 30px;
  height: 30px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.2s;
}

.password-toggle-btn:hover {
  color: var(--text-primary);
}

.submit-btn {
  width: 100%;
  height: 44px;
  border-radius: 8px;
  background: var(--color-primary);
  color: #ffffff;
  font-weight: 600;
  font-size: 0.875rem;
  border: none;
  opacity: 1 !important;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
  transition: background 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.submit-btn-icon {
  font-size: 1rem;
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.form-footer {
  margin-top: 16px;
  text-align: center;
}

.forgot-link {
  background: transparent;
  border: none;
  padding: 0;
  color: var(--text-secondary);
  font-size: 0.8rem;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s;
}

.forgot-link:hover {
  color: var(--text-primary);
}

/* =========================================================
   TOAST DE SESIÓN EXPIRADA ADAPTABLE
   ========================================================= */
.session-expired-toast {
  position: fixed;
  top: 20px;
  right: 20px;
  max-width: 340px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid #f59e0b;
  border-radius: 8px;
  padding: 12px 16px;
  z-index: 50;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
}

.session-toast-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.session-toast-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.session-toast-icon {
  color: #f59e0b;
  font-size: 1rem;
}

.session-toast-close {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  padding: 2px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.session-toast-close:hover {
  color: var(--text-primary);
}

.session-toast-body {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin: 4px 0 0;
  line-height: 1.4;
}

/* =========================================================
   CONTRASTE EXPLÍCITO EN MODO OSCURO
   ========================================================= */
:global([data-theme="dark"]) .login-page,
:global([data-bs-theme="dark"]) .login-page {
  --bg-app: #090d16;
  --bg-left-panel: #0b1120;
  --bg-surface: #111827;
  --bg-surface-hover: #1e293b;
  --bg-input: #0f172a;
  --border-subtle: #1e293b;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-primary-soft: rgba(37, 99, 235, 0.14);
  --shadow-lg: 0 20px 40px rgba(0, 0, 0, 0.45);
}

:global([data-theme="dark"]) .field-input,
:global([data-bs-theme="dark"]) .field-input {
  background: #0f172a;
  border-color: #334155;
  color: #f8fafc;
}

:global([data-theme="dark"]) .submit-btn,
:global([data-bs-theme="dark"]) .submit-btn {
  background: #2563eb;
  color: #ffffff;
  opacity: 1 !important;
}

:global([data-theme="dark"]) .submit-btn:hover:not(:disabled),
:global([data-bs-theme="dark"]) .submit-btn:hover:not(:disabled) {
  background: #1d4ed8;
}

/* =========================================================
   RESPONSIVE MÓVIL (<= 768px)
   ========================================================= */
@media (max-width: 768px) {
  .login-brand-panel {
    display: none;
  }

  .login-split-card {
    max-width: 440px;
    min-height: auto;
  }

  .login-form-panel {
    width: 100%;
    padding: 32px 24px;
  }

  .mobile-brand-header {
    display: flex;
  }
}
</style>
