# Checklist de Revisión Manual en Navegador (`REVIEW_CHECKLIST.md`)

Usa esta lista para verificar visualmente cada módulo migrado en modo claro, modo oscuro, desktop y móvil (`<= 768px`):

## 1. Cargos y Categorías de Empleados (`/hr/categories` — `EmployeeCategoriesView.vue`)
- **Listado:** Verificar cabecera (`Categorías y Cargos` + botón `+ Nuevo Cargo`), buscador en tiempo real, botón `Limpiar`, tabla con comisión `%` y píldora `Activo`/`Inactivo` clickable.
- **Menú de acciones (`⋮`):** Abrir menú con `<Teleport>`, verificar `Ver Detalle`, `Editar Cargo`, `Eliminar Cargo` (diálogo de confirmación propio).
- **Formulario y Solo Lectura:** Crear/editar con validación Zod (nombre requerido, comisión 0–100), modo `Ver Detalle` con badge `Solo Lectura`, campos bloqueados y botón `Volver`.
- **Responsive y Tema:** Probar en modo claro y modo oscuro, y en pantalla `<= 768px`.

## 2. Horarios de Especialistas (`/appointments/schedules` — `AppointmentSchedulesView.vue`)
- **Selector:** Elegir especialista y verificar carga de días Lunes–Domingo.
- **Acciones:** Activar/desactivar switch `¿Labora?`, editar horas, `Replicar Lunes a Sábado`, validar receso incompleto y `Guardar Horarios`.
- **Responsive y Tema:** Probar scroll horizontal de tabla en móvil y contraste en modo claro/oscuro.

## 3. Órdenes de Cita (`/citas/ordenes` — `AppointmentOrdersView.vue`)
- **Filtros:** Buscar por texto, filtrar por estado, especialista y rango de fechas.
- **Menú de acciones (`⋮`):** `Imprimir Ticket de Orden` (modal térmico propio), `Cobrar en Facturación`, cambios rápidos de estado y `Cancelar Cita`.
- **Responsive y Tema:** Verificar tabla y modal de ticket en modo claro/oscuro y móvil.

## 4. Dashboard (`/dashboard` — `DashboardView.vue`)
- **Gráficos (`vue3-apexcharts`):** Verificar los 4 gráficos (barras, donut, líneas, área) sin depender de CDN externo.
- **Tema y Responsive:** Alternar modo claro y modo oscuro y comprobar que los tooltips/ejes de los gráficos y las tarjetas se adapten en desktop y móvil.

## 5. Centro de Reportes (`/reportes` — `ReportsHubView.vue`)
- **Buscador:** Filtrar reportes por nombre o categoría y limpiar con el botón `X`.
- **Navegación y Permisos:** Abrir un reporte habilitado (`Abrir →`) y hacer clic en uno `Pendiente` (como Super Admin) para comprobar el toast informativo.
- **Tema y Responsive:** Verificar grid de tarjetas en desktop/móvil y modo claro/oscuro.

## 6. Puntos de Emisión (`/ventas/puntos-emision` — `EmissionPointsView.vue`)
- **Listado:** Buscar por descripción/serie/sucursal, verificar chips de secuencias (`FAC`, `NC`, `GR`, `ND`) y estado.
- **Formulario:** Crear/editar punto de emisión (preview de próximo secuencial al crear; switch habilitado al editar).
- **Secuencias:** Abrir `Secuencias de Emisión`, editar correlativo y guardar; verificar botón único `Volver al Listado` en cabecera.
- **Eliminar:** Confirmar diálogo de eliminación propio.

## 7. Login (`/login` — `LoginView.vue`)
- **Contraste en Modo Claro y Oscuro:** Alternar el botón Sol/Luna y verificar el logotipo `Deskounta` (`BrandLogo`), tarjetas del panel izquierdo, inputs y botón `Iniciar Sesión`.
- **Flujo de Acceso:** Probar credenciales inválidas (toast de error), sesión expirada (`?expired=1`), y redirección a `/companies` (superadmin/multiempresa) o `/dashboard`.
- **Responsive:** En móvil (`<= 768px`) el panel izquierdo se oculta y aparece la marca compacta sobre el formulario.

## 8. Selección de Empresa (`/companies` — `ListCompanyView.vue`)
- **Topbar:** Botón `Configuración Global` (solo Super Admin), cambio de tema Sol/Luna, avatar + rol y `Cerrar sesión`.
- **Buscador y Tarjetas:** Filtrar por nombre/RUC/código, verificar badges de ambiente SRI y suscripción.
- **Modal de Sucursales:** Probar ingreso con empresa de 1 sucursal (directo) y con múltiples sucursales (modal propio con paginación).

## 9. Shell Principal (`MainLayout.vue` + `AppTopbar.vue`)
- **Navegación Híbrida:** Verificar modo horizontal (`<= 6` módulos en `> 1024px`) y modo sidebar (`> 6` módulos o `<= 1024px`), además de drawer móvil.
- **Contexto de Empresa/Sucursal:** Confirmar orden en Topbar (Empresa + Ambiente + Sucursal solo si `branches.length > 1`), cambio de empresa, menú de usuario y alternancia Claro/Oscuro.

## 10. Calendario de Citas (`/citas/calendario` — `AppointmentsCalendarView.vue`)
- **Navegación de fecha y filtro:** Probar botones `<`, `Hoy`, `>`, selector de fecha y filtro por especialista.
- **Nueva Cita (`NewAppointmentModal`):** Hacer clic en un slot o `+ Nueva Cita`, agregar servicios, verificar cálculo de duración/IVA y guardar.
- **Detalle (`AppointmentDetailModal`):** Hacer clic en una tarjeta de cita, cambiar estado, `Cobrar en Facturación` o `Cancelar Cita`.

## 11. Empleados (`/talento-humano/empleados` — `EmployeesView.vue`)
- **Listado:** Buscar colaborador, filtrar por cargo y por `Solo Spa / Citas`, cambiar estado con píldora clickable.
- **Formulario (`EmployeeForm` + `EmployeeAccessSection`):** Crear/editar datos personales, laborales, color de agenda, datos bancarios y acceso ERP (crear usuario o vincular existente); probar modo `Ver Detalle` (solo lectura).
- **Eliminar:** Confirmar diálogo de eliminación propio.

## 12. Reporte de Ventas (`/ventas/reportes` — `SalesReportView.vue`)
- **Filtros:** Rango de fechas, estado SRI, tipo de documento y cliente.
- **Tablas y Exportación:** Verificar resumen por tarifa IVA, listado de comprobantes y exportación.

## 13. Servicio Técnico (`/servicio-tecnico` — `WorkOrdersView.vue`)
- **Listado y Estado:** Filtrar órdenes, cambiar estado (`WorkOrderStatusModal`) e imprimir ticket (`WorkOrderTicketModal`).
- **Formulario:** Crear/editar orden de trabajo y modo `Ver Detalle` solo lectura.

## 14. Inventario (`/inventario` — `InventoryView.vue`)
- **Pestañas:** Productos/Servicios, Bodegas, Movimientos, Kardex y Categorías.
- **Formularios:** Crear/editar productos, registrar ingresos/egresos/transferencias y modo solo lectura.

## 15. Contactos (`/contactos` — `ContactsView.vue`)
- **Pestañas:** Clientes y Proveedores.
- **Validación:** Cédula/RUC ecuatoriano (`ecuador-id.ts`) y modo `Ver Detalle` solo lectura.

## 16. Compras, Liquidaciones, Retenciones (`PurchasesView`, `PurchaseLiquidationsView`, `RetentionsView`)
- **Cálculos:** Verificar subtotales, descuentos, IVA por tarifa (`tax-calculation.ts`) y retenciones.
- **Estado SRI y Menú (`⋮`):** Badge clickable único para `SriResponseModal` y acciones en `<Teleport>`.

## 17. Facturación y Notas de Crédito (`InvoiceView.vue`, `CreditNotesView.vue`)
- **Emisión SRI:** Verificar cálculo exacto (`tax-calculation.ts`), firma/envío al SRI, RIDE PDF, ticket térmico, caja diaria y cliente rápido.
- **Nota de Crédito:** Selección de factura origen, cantidades a devolver y emisión al SRI.

## 18. Configuración de Empresa (`/configuracion` — `SettingsView.vue`)
- **Pestañas:** Empresas (datos generales, SRI, firma `.p12`, SMTP), Usuarios, Roles (matriz de permisos) y Sucursales (matriz/logotipo).

## 19. Configuración Global (`/configuracion-global` — `GlobalSettingsView.vue`)
- **Shell y Tablas:** Verificar sidebar + topbar continuo en modo claro/oscuro, Planes SaaS en 2 columnas con acordeones colapsables por defecto, suscripciones de empresa y catálogos deportivos.

## 20. Campeonato (`/campeonato` — `CampeonatoView.vue`)
- **Módulos:** Equipos, Jugadores, Categorías, Ediciones, Inscripciones, Plantillas, Transferencias, Horarios, Partidos, Fixture y Tabla de Posiciones en modo claro/oscuro.












