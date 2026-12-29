import { createMemoryHistory, createRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { useAuthStore } from '@/stores/auth.store'
import { toast } from '@/utils/toastr'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/auth/ForgotPasswordView.vue'),
    meta: { public: true }
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
    meta: { public: true }
  },
  {
    path: '/companies',
    name: 'companies',
    component: () => import('@/views/company/ListCompanyView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/configuracion-global',
    name: 'configuracion-global',
    component: () => import('@/views/settings/GlobalSettingsView.vue'),
    meta: { requiresAuth: true, requiresSuperAdmin: true }
  },
  {
    path: '/global-settings',
    redirect: '/configuracion-global'
  },
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard'
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue')
      },
      {
        path: 'campeonato',
        name: 'campeonato',
        component: () => import('@/views/campeonato/CampeonatoView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'campeonato/:sub',
        name: 'campeonato-sub',
        component: () => import('@/views/campeonato/CampeonatoView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'reportes',
        name: 'reportes-hub',
        component: () => import('@/views/reports/ReportsHubView.vue')
      },
      {
        path: 'ventas/puntos-emision',
        name: 'ventas-puntos-emision',
        component: () => import('@/views/sales/EmissionPointsView.vue')
      },
      {
        path: 'ventas/notas-credito',
        name: 'ventas-notas-credito',
        component: () => import('@/views/sales/CreditNotesView.vue')
      },
      {
        path: 'ventas/reportes',
        name: 'ventas-reportes',
        component: () => import('@/views/sales/SalesReportView.vue')
      },
      {
        path: 'ventas/:sub',
        name: 'ventas-submodule',
        component: () => import('@/views/sales/InvoiceView.vue')
      },
      {
        path: 'compras',
        name: 'compras',
        component: () => import('@/views/purchases/PurchasesView.vue')
      },
      {
        path: 'compras/retenciones',
        name: 'compras-retenciones',
        component: () => import('@/views/purchases/RetentionsView.vue')
      },
      {
        path: 'compras/liquidaciones',
        name: 'compras-liquidaciones',
        component: () => import('@/views/purchases/PurchaseLiquidationsView.vue')
      },
      {
        path: 'compras/:sub',
        name: 'compras-submodule',
        component: () => import('@/views/purchases/PurchasesView.vue')
      },
      {
        path: 'inventario',
        name: 'inventario',
        component: () => import('@/views/inventory/InventoryView.vue')
      },
      {
        path: 'inventario/:sub',
        name: 'inventario-submodule',
        component: () => import('@/views/inventory/InventoryView.vue')
      },
      {
        path: 'contabilidad/:sub',
        name: 'contabilidad-submodule',
        component: () => import('@/views/sales/InvoiceView.vue')
      },
      {
        path: 'contactos',
        name: 'contactos',
        component: () => import('@/views/contacts/ContactsView.vue')
      },
      {
        path: 'clientes',
        redirect: '/contactos?tab=clientes'
      },
      {
        path: 'proveedores',
        redirect: '/contactos?tab=proveedores'
      },
      {
        path: 'vendedores',
        redirect: '/contactos?tab=vendedores'
      },
      {
        path: 'contactos/categorias',
        redirect: '/contactos?tab=categorias'
      },
      {
        path: 'configuracion',
        name: 'configuracion',
        component: () => import('@/views/settings/SettingsView.vue')
      },
      {
        path: 'talento-humano/empleados',
        name: 'talento-humano-empleados',
        component: () => import('@/views/hr/EmployeesView.vue')
      },
      {
        path: 'talento-humano/categorias',
        name: 'talento-humano-categorias',
        component: () => import('@/views/hr/EmployeeCategoriesView.vue')
      },
      {
        path: 'citas/calendario',
        name: 'citas-calendario',
        component: () => import('@/views/appointments/AppointmentsCalendarView.vue')
      },
      {
        path: 'citas/ordenes',
        name: 'citas-ordenes',
        component: () => import('@/views/appointments/AppointmentOrdersView.vue')
      },
      {
        path: 'citas/horarios',
        name: 'citas-horarios',
        component: () => import('@/views/appointments/AppointmentSchedulesView.vue')
      },
      {
        path: 'citas',
        redirect: '/citas/calendario'
      },
      {
        path: 'talento-humano',
        redirect: '/talento-humano/empleados'
      },
      {
        path: 'rrhh/empleados',
        redirect: '/talento-humano/empleados'
      },
      {
        path: 'rrhh/categorias',
        redirect: '/talento-humano/categorias'
      },
      {
        path: 'rrhh',
        redirect: '/talento-humano/empleados'
      },
      {
        path: 'servicio-tecnico',
        name: 'servicio-tecnico',
        component: () => import('@/views/technical-service/WorkOrdersView.vue')
      },
      {
        path: 'servicio-tecnico/ordenes',
        redirect: '/servicio-tecnico'
      },
      {
        path: ':moduleSlug/:subSlug',
        name: 'dynamic-submodule',
        component: () => import('@/views/sales/InvoiceView.vue')
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
]

const initialLocation =
  typeof window !== 'undefined'
    ? `${window.location.pathname}${window.location.search}`
    : '/'

const router = createRouter({
  history: createMemoryHistory(),
  routes
})

if (
  typeof window !== 'undefined' &&
  (window.location.pathname === '/reset-password' || window.location.pathname === '/forgot-password')
) {
  void router.replace(initialLocation)
}

router.afterEach((to, from) => {
  if (typeof window !== 'undefined') {
    if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
      window.history.replaceState(null, '', '/')
    }
    if (to.path === from.path && (to.query.mode === 'view' || from.query.mode === 'view')) {
      return
    }
    window.dispatchEvent(new CustomEvent('deskounta:reset-view', { detail: { to, from } }))
  }
})

// Guardia de navegación: Protección de rutas, verificación de expiración (15h) y control de retroceso
router.beforeEach(async (to, from) => {
  const authStore = useAuthStore()
  const isPublic = to.meta.public

  // Si hay token pero ya expiró (15 horas): forzar inicio de sesión inmediato
  if (authStore.token && authStore.isTokenExpired) {
    authStore.logout()
    try {
      toast.warning('Tu sesión ha expirado (15 horas). Por favor, inicia sesión nuevamente.')
    } catch (_) {}
    return { path: '/login' }
  }

  const token = localStorage.getItem('token')
  const selectedCompany = localStorage.getItem('selectedCompany')

  if (!token && !isPublic) {
    return { path: '/login' }
  }

  if (token && to.path === '/login') {
    return { path: '/dashboard' }
  }

  // Las rutas del ERP operan sobre una empresa: sin empresa seleccionada (p. ej. un usuario
  // multiempresa o super admin que escribe /dashboard tras el login) se trabajaría sobre la
  // empresa del token o la 1. Se exige la selección antes de entrar.
  const operatesOnCompany = !isPublic && to.path !== '/companies' && to.path !== '/configuracion-global'
  let selectedCompanyId = 0
  try {
    selectedCompanyId = Number(JSON.parse(selectedCompany || 'null')?.id) || 0
  } catch (_) {
    selectedCompanyId = 0
  }
  if (token && operatesOnCompany && !selectedCompanyId) {
    return { path: '/companies' }
  }

  // Si ya tiene empresa seleccionada y está en el ERP, bloquear volver a /companies con el botón atrás del navegador a menos que sea explícito, venga de configuración global o sea Super Admin
  if (token && selectedCompany && to.path === '/companies' && to.query.cambiar !== 'true' && from.path !== '/configuracion-global') {
    const isSuper = Boolean(
      authStore.tokenPayload?.super_admin ||
      authStore.tokenPayload?.developer ||
      authStore.accessInfo?.isSuperAdmin
    )
    if (!isSuper) {
      // Si la empresa activa NO tiene suscripción activa o expiró, permitir permanecer en /companies (evitar loop infinito con /dashboard)
      if (authStore.accessInfo && !authStore.accessInfo.hasActiveSubscription) {
        // Permitir quedarse en /companies
      } else {
        return { path: '/dashboard' }
      }
    }
  }

  // Protección de acceso exclusivo para Super Admin
  if (to.meta.requiresSuperAdmin) {
    const isSuper = Boolean(
      authStore.tokenPayload?.super_admin ||
      authStore.tokenPayload?.developer ||
      authStore.accessInfo?.isSuperAdmin
    )
    if (!isSuper) {
      toast.warning('Esta sección es de acceso exclusivo para Super Administradores.')
      return { path: '/dashboard' }
    }
  }

  // Protección de acceso al ERP según la suscripción activa de la empresa (no aplica a /companies ni a /configuracion-global)
  if (token && operatesOnCompany) {
    // Se espera SIEMPRE a tener los permisos de la empresa seleccionada: si ya hay una carga
    // en curso, fetchCompanyAccess devuelve esa misma promesa (antes no se esperaba y la
    // navegación pasaba sin validar).
    if (!authStore.accessInfo || Number(authStore.accessInfo.companyId) !== selectedCompanyId) {
      try {
        await authStore.fetchCompanyAccess(selectedCompanyId)
      } catch (err) {
        console.error('Error cargando permisos en guardia de navegación:', err)
      }
    }

    // Sin permisos cargados (falló /auth/access) no se puede validar la ruta: se niega
    // (falla cerrado). Solo se deja el dashboard, que no depende de permisos por rol.
    if (!authStore.accessInfo) {
      const isSuperByToken = Boolean(authStore.tokenPayload?.super_admin || authStore.tokenPayload?.developer)
      if (!isSuperByToken && to.path !== '/dashboard') {
        toast.error('No se pudieron verificar tus permisos. Intenta nuevamente en unos segundos.')
        return { path: '/dashboard' }
      }
    }

    // Si la empresa activa NO tiene suscripción activa o vigente: BLOQUEAR ACCESO AL ERP
    if (authStore.accessInfo && !authStore.accessInfo.hasActiveSubscription) {
      const isSuper = Boolean(
        authStore.tokenPayload?.super_admin ||
        authStore.tokenPayload?.developer ||
        authStore.accessInfo?.isSuperAdmin
      )
      const isMulti = Boolean(
        authStore.tokenPayload?.multi_company ||
        authStore.accessInfo?.isMultiCompany
      )
      const msg = authStore.accessInfo.subscriptionStatus === 'expired'
        ? 'La suscripción de la empresa ha expirado.'
        : 'La empresa no cuenta con una suscripción activa.'

      if (isSuper) {
        toast.warning(`${msg} Asigna o renueva una suscripción desde la Consola Global para ingresar al ERP.`)
        return { path: '/configuracion-global' }
      } else if (isMulti) {
        toast.warning(`${msg} Selecciona una empresa con suscripción activa o comunícate con el administrador.`)
        return { path: '/companies' }
      } else {
        // Usuario de una sola empresa sin suscripción: limpiar sesión para no dejar estado inconsistente y volver al login
        authStore.logout()
        localStorage.removeItem('selectedCompany')
        localStorage.removeItem('selectedBranch')
        toast.error(`${msg} Por favor, comunícate con el administrador del sistema.`)
        return { path: '/login' }
      }
    }

    // Validación de permisos por URL según el rol
    const isSuperAdmin = Boolean(authStore.tokenPayload?.super_admin || authStore.accessInfo?.isSuperAdmin)
    if (!isSuperAdmin && to.path !== '/dashboard' && !authStore.canAccessUrl(to.fullPath)) {
      console.warn(`[Guardia de Navegación] Acceso denegado a la ruta: ${to.fullPath}`)
      toast.warning('No tienes permisos en esta empresa para acceder a esta sección.')
      return { path: '/dashboard' }
    }
  }
})

export default router
