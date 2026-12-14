# Frontend Guidelines — Deskounta ERP (`erp-frontend`)

Fuente de verdad para el diseño e implementación de vistas, formularios y navegación en Deskounta ERP con **Vue 3 + TypeScript + Tailwind CSS v4**.

## 1. Sistema de Tokens y Tema (`src/assets/tailwind.css`)
- **Tokens semánticos:** Usar siempre `bg-ds-bg` / `bg-app`, `bg-ds-surface` / `bg-surface`, `bg-ds-input` / `bg-input`, `border-ds-border` / `border-border-subtle`, `text-ds-text` / `text-text-primary`, `text-ds-text-secondary` / `text-text-secondary`, `bg-ds-primary` / `bg-primary`.
- **Color primario sobrio:** `--ds-primary: #2563eb` (`--ds-primary-hover: #1d4ed8`). Reservado exclusivamente para la acción principal (`+ Nuevo`, `Guardar`, `Emitir al SRI`, `Iniciar Sesión`) y estados activos.
- **Contraste garantizado:**
  - Sobre `bg-primary` sólido usar siempre `text-white`.
  - Sobre fondos suaves (`bg-primary/10`) usar `text-primary` (nunca blanco sobre fondos claros).
- **Sin colores neón ni hexadecimales hardcodeados:** Todo texto de montos, secuenciales y subtítulos usa `text-text-primary` o `text-text-secondary`.

## 2. Geometría y Botones
- **Radio uniforme (`rounded-lg` / `8px`):** Todos los botones, inputs, selects, pestañas y menús usan `rounded-lg` (sin bordes píldora `999px` en botones).
- **Botones secundarios:** Usar `<Button variant="outline">` (fondo superficie, borde `border-ds-border`, texto `text-ds-text`).

## 3. Navegación Híbrida Adaptativa (`MainLayout.vue` + `AppTopbar.vue`)
- **Umbral `MAX_TOP_MODULES = 6`:**
  - `visibleModules.length <= 6` y desktop (`> 1024px`): **Navegación Superior Horizontal** con sub-barra continua pegada debajo del Topbar.
  - `visibleModules.length > 6` o `<= 1024px`: **Sidebar Lateral Agrupado** (`PRINCIPAL`, `OPERACIONES`, `GESTIÓN & FINANZAS`, `SISTEMA`).
- **Píldora de Empresa y Sucursal en Topbar:** Ubicada después del logo (o botón de menú en modo lateral) y antes de los módulos. La sucursal solo se muestra cuando `availableBranches.length > 1`. En modo sidebar lateral dispone de mayor ancho (`max-w-[520px] xl:max-w-[760px]`) para mostrar el nombre completo.

## 4. Listados CRUD, Formularios y Solo Lectura
- **Listados:** `PageHeader` + tarjeta de filtros y tabla limpia (`DataTable` / `Pagination` / `EmptyState`) + `ActionMenu` (`<Teleport to="body">`) monocromático (rojo `danger` solo para acciones destructivas).
- **Estado SRI:** Mostrar un solo `StatusPill` clickable por fila para abrir `SriResponseModal`.
- **Formularios:**
  - `FormHeader` (badge del módulo arriba, `h2` limpio, botón `Volver` a la derecha y al 100% de ancho en móvil).
  - Separación de secciones mediante `border-t border-ds-border`, sin cajas anidadas innecesarias.
  - Modo `Ver Detalle`: envuelto en `<fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0">` con badge `Solo Lectura` y `FormActions` ocultando el botón de guardado.
  - Pie limpio con `FormActions` (`border-t border-ds-border bg-transparent`).
  - **Desplegables (`SearchableSelect.vue`):** Único componente para listas desplegables (prohibido `<select>` nativo). Usar `:searchable="false"` para listas cortas y estáticas (estados, tipos, IVA) y `:searchable="true"` (por defecto) o `fetchOptions` para listas largas o búsqueda remota, aprovechando los slots `#option`, `#header-action` y `#footer`.

## 5. Login y Selección de Empresa
- **Login (`LoginView.vue`):** Diseño ejecutivo en 2 columnas adaptable a claro/oscuro mediante tokens, inputs de una pieza con iconos Lucide integrados y botón de tema en la esquina superior derecha.
- **Empresas (`ListCompanyView.vue`):** Topbar con orden `Usuario → Tema → Configuración Global → Cerrar sesión`, buscador en tiempo real sin botones redundantes (botón `X` interno para limpiar) y ancho completo en `<main>`.
