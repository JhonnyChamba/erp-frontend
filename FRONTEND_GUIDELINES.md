# Reglas de UI/UX y Arquitectura Frontend — Deskounta ERP

## 1. Stack y Estructura Global
- **Framework:** Vue 3 + Vite + Pinia + Vue Router (`erp-frontend/src/`).
- **Hojas globales:** `src/assets/theme.css` (variables CSS modo claro/oscuro y geometría global de botones), `src/assets/crud-theme.css` (formularios, filtros, tarjetas CRUD), `src/assets/table-theme.css` (tablas y tarjetas móviles), `src/assets/modal-theme.css` (modales operativos) y `src/assets/select2-theme.css`.
- **Componentes base reutilizables:**
  - `src/components/common/FormHeader.vue`: Cabecera unificada de formularios con badge de módulo, título `h2`, soporte automático para `isReadOnly`, badge `Solo Lectura` y botón `< Volver` responsivo.
  - `src/components/common/ActionMenu.vue`: Menú de acciones (`⋮`) renderizado mediante `<Teleport to="body">` con posicionamiento fijo dinámico.
  - `src/components/EmptyState.vue`: Estado vacío minimalista para listados.
- **Layout principal:** `src/layouts/MainLayout.vue` (Sidebar colapsable + Topbar unificado + Sticky Footer `min-height: 100dvh` con `margin-top: auto`).
- **Vistas fuera de MainLayout:** Login (`src/views/auth/LoginView.vue`) y Selección de Empresas (`/companies` — `src/views/company/ListCompanyView.vue`).

## 2. Principios Visuales, Color y Geometría de Botones
- **Sin cajas anidadas (No Card-in-Card):** Dentro de una tarjeta principal (`--bg-surface`), separar secciones de formularios mediante `border-top: 1px solid var(--border-subtle)`, nunca encerrando bloques de inputs o el pie `.form-actions-bar` en cajas cerradas con 4 bordes.
- **Paleta `--color-primary` sobria (`src/assets/theme.css`):**
  - Modo oscuro (`:root`, `[data-theme="dark"]`, `[data-bs-theme="dark"]`): `--color-primary: #2563eb;`, `--color-primary-hover: #1d4ed8;`, `--color-primary-soft: rgba(37, 99, 235, 0.14);` con texto `#ffffff`.
  - Modo claro (`[data-theme="light"]`, `[data-bs-theme="light"]`): `--color-primary: #2563eb;`, `--color-primary-hover: #1d4ed8;`, `--color-primary-soft: rgba(37, 99, 235, 0.10);`.
  - `--color-primary` se usa exclusivamente para la acción principal de cada pantalla (`+ Nuevo`, `Guardar`, `Emitir al SRI`, `Ingresar →`) y estados activos. Botones secundarios (`Volver`, `Cancelar`, `Limpiar`) usan estilo outline/ghost neutro. Prohibido usar degradados o colores hex brillantes hardcodeados en `<style scoped>`.
- **Geometría unificada de botones (`border-radius: 8px`):**
  - Todos los botones del sistema (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-ghost`, `.btn-back`, `.crud-btn-new`, `.crud-btn-search`, `.crud-btn-clear`, acciones de tarjetas y pies de formulario) usan estilo rectangular suave: `border-radius: 8px !important; height: 38px; padding: 0 16px; font-size: 0.875rem; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 8px;`. Prohibido usar `border-radius: 999px`, `50px` o `20px` en botones.
- **Badges suaves:** Píldoras compactas con fondo translúcido (10%–14% opacidad) para estados (`Activo`, `Autorizado`, `Pruebas`, `Anulado`).

## 3. Sistema de Navegación Híbrido Adaptativo (`MainLayout.vue`)
- **Constante de umbral:** `MAX_TOP_MODULES = 6` sobre `visibleModules` (módulos visibles según el plan SaaS de la empresa activa y permisos del usuario).
- **Modo Navegación Superior (`visibleModules.length <= 6` y desktop `> 1024px`):**
  - Se oculta el sidebar izquierdo (`#main-wrapper.top-nav-mode .page-wrapper { margin-left: 0; }`).
  - El Topbar (`AppHeader.vue`) muestra el logo de Deskounta, luego la píldora de contexto activo (**Empresa + Ambiente SRI + Sucursal**) separada por un divisor vertical (`1px solid var(--border-subtle)`), seguida de los módulos principales como pestañas horizontales limpias (`--color-primary-soft` / `--color-primary` en activo), interruptor de tema y perfil de usuario.
  - La sucursal dentro de la píldora (`| Sucursal`) se muestra **únicamente cuando `availableBranches.length > 1`**; si la empresa tiene 1 sola sucursal o ninguna adicional, se oculta por completo dejando solo el nombre de la empresa y el badge de ambiente.
  - Justo debajo del Topbar se renderiza `.top-subnav-bar` a ancho completo (`width: 100%; border-radius: 0; border-bottom: 1px solid var(--border-subtle);`) con las sub-rutas del módulo activo (`Facturas`, `Notas de Crédito`, etc.).
- **Modo Sidebar Izquierdo Vertical (`visibleModules.length > 6` o `<= 1024px`):**
  - Módulos agrupados bajo subtítulos discretos en mayúsculas (`PRINCIPAL`, `OPERACIONES`, `GESTIÓN & FINANZAS`, `SISTEMA`) con acordeones desplegables y estado activo en píldora suave (`--color-primary-soft` / `--color-primary`).
- **En móvil (`<= 768px`):** Siempre se mantiene el Drawer lateral desplegable desde el botón hamburguesa del Topbar.

## 4. Reglas de Listados CRUD
- **Cabecera estándar:** Badge superior del módulo en mayúsculas (`.crud-module-badge`), título `<h2>` limpio, subtítulo corto en `var(--text-secondary)` y botones rectangulares (`border-radius: 8px`, `--color-primary` para `+ Nuevo...` y outline neutro para acciones secundarias). Sin tarjetas KPI encima de la tabla.
- **Tarjeta unificada de tabla:** Pestañas rápidas segmentadas (`.crud-segmented-tabs`, con scroll horizontal suave en móvil) en la misma fila que el buscador y filtros compactos (sin selectores redundantes de sucursal ya gobernados por el topbar).
- **Estado SRI único y clickable:** Mostrar una sola píldora estándar por fila (`Autorizada`, `Pendiente` o `Rechazada`, con tonos suaves sin bordes gruesos), clickable en cualquier estado para abrir el Modal de Información SRI.
- **Montos, códigos y menú de acciones (`⋮`):** Totales y números de comprobante en `var(--text-primary)` con `font-weight: 600`. Botón `⋮` neutro (`32px x 32px`, `border-radius: 8px`, `border: 1px solid var(--border-subtle)`) y menú `<ActionMenu>` (`<Teleport to="body">`) monocromático (`var(--text-primary)` / `var(--text-secondary)`), reservando `var(--color-danger)` solo para acciones destructivas como *Anular*.
- **EmptyState (`EmptyState.vue`):** Solo icono sutil y mensaje informativo; prohibido repetir botones de creación en el centro de la tabla.

## 5. Reglas de Formularios, Cabecera y Modo Solo Lectura
- **Cabecera estándar de formularios (`FormHeader.vue`):**
  - Sin íconos circulares o en caja decorativos al lado del título.
  - Arriba: badge pequeño del módulo en mayúsculas (`font-size: 0.7rem; font-weight: 600; letter-spacing: 0.05em; padding: 3px 10px; border-radius: 6px; background: var(--color-primary-soft); color: var(--color-primary);`, ej. `CONTACTOS • CLIENTES`, `VENTAS • FACTURACIÓN`, `LOGÍSTICA Y BODEGAS`).
  - Debajo: título `<h2>` limpio (`font-size: 1.35rem; font-weight: 700; color: var(--text-primary); margin-top: 6px;`).
  - A la derecha (y al 100% de ancho debajo en móvil `<= 768px`): botón `< Volver` rectangular (`border-radius: 8px`) en estilo outline neutro.
- **Modo Solo Lectura (`isReadOnly`):** Toda acción `Ver` / `Ver Detalle` en el sistema abre el mismo formulario del módulo con `isReadOnly` activo (y soporte `query: { mode: 'view' }` cuando navega por ruta), bloqueando los campos con `<fieldset :disabled="isReadOnly">`, mostrando el badge `Solo Lectura`, ocultando botones de guardado/edición y dejando únicamente el botón `Volver`.
- **Pie de formulario (`.form-actions-bar`):** Sin bordes laterales/inferiores ni caja cerrada; solo `border-top: 1px solid var(--border-subtle); background: transparent;` con botones rectangulares (`8px`) alineados a la derecha en desktop y apilados al 100% en móvil (`flex-direction: column-reverse`).
- **Responsive móvil (`<= 768px`):**
  - Aplicar `min-inline-size: 0; min-width: 0; max-width: 100%;` en `<fieldset>`, `<form>` y celdas grid.
  - Tablas internas de ítems envueltas en contenedores con `max-width: 100%; overflow-x: auto;` (`.table-scroll-mobile`).
  - Botón `< Volver` de la cabecera del formulario pasa debajo del título ocupando `width: 100%` en móvil (`FormHeader.vue`).

## 6. Vista Selección de Empresas (`/companies`)
- Layout de ancho completo (`padding: 24px`, sin `max-width` estrecho), topbar limpio con `<BrandLogo />` a la izquierda y bloque compacto a la derecha (`Configuración Global` para Super Admin → divisor vertical → selector de tema `36x36` → avatar con estado activo + nombre/badge + correo/rol → `Cerrar sesión`), abriendo directamente con la tarjeta **"Elige una empresa"**, buscador horizontal y grid responsivo de tarjetas (`repeat(auto-fill, minmax(380px, 1fr))`), con todos sus botones en geometría rectangular (`border-radius: 8px; height: 38px;`). En móvil (`<= 768px`) se oculta la segunda línea de correo/rol en el topbar.

## 7. Pantalla de Acceso (`LoginView.vue`)
- **Login Ejecutivo Dividido en 2 Columnas (`max-width: 960px; min-height: 560px; border-radius: 14px;`):**
  - **Cero colores hardcodeados:** Toda la vista consume variables CSS de `theme.css` (`--bg-app`, `--bg-surface`, `--bg-subtle`, `--bg-input`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--color-primary`, `--color-primary-soft`) para responder dinámicamente tanto a `[data-theme="light"]` como a `[data-theme="dark"]`.
  - **Panel Izquierdo (50%):** Superficie `var(--bg-subtle, var(--bg-app))` con retícula geométrica y ondas lineales sutiles usando `var(--color-primary)` a baja opacidad (`0.06` en claro / `0.08` en oscuro), logotipo geométrico 'D' de Deskounta, título y subtítulo en `var(--text-primary)` / `var(--text-secondary)`, 3 tarjetas de pilares (`var(--bg-surface)` + `var(--border-subtle)`) y pie con `© 2026 Deskounta ERP` y badge `v1.3 Enterprise`.
  - **Panel Derecho (50%):** Superficie `var(--bg-surface)` con botón cuadrado de tema (`36px x 36px; border-radius: 8px;`) en esquina superior derecha, título con `Deskounta` resaltado en `var(--color-primary)`, inputs de una sola pieza (`height: 42px; border-radius: 8px;`) con iconos integrados dentro del campo, botón `Iniciar Sesión` (`var(--color-primary)`, `height: 44px; border-radius: 8px;`) y enlace de recuperación al pie.
  - **Responsivo (`<= 768px`):** Oculta el panel izquierdo y centra el formulario (`max-width: 440px; padding: 32px 24px;`) mostrando la marca compacta en la cabecera.
  - **Sesión Expirada:** Notificación flotante superior derecha adaptable (`var(--bg-surface)`, `border: 1px solid var(--border-subtle)`, `border-left: 4px solid #f59e0b`).
