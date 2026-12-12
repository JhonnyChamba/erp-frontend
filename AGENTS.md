# Estándares de Diseño y Arquitectura Frontend - Deskounta ERP (`erp-frontend`)

Este archivo define las reglas obligatorias de diseño visual, componentes y desarrollo frontend para todos los desarrolladores y agentes de IA en este repositorio.

Para la guía de diseño visual detallada, consulta: [`STYLE_GUIDE.md`](./STYLE_GUIDE.md) y [`FRONTEND_GUIDELINES.md`](./FRONTEND_GUIDELINES.md).

---

## 1. Stack Visual y Tokens (Tailwind CSS v4)
- **Única base de estilos:** Tailwind CSS v4 definido en `src/assets/tailwind.css` con tokens semánticos (`--ds-bg`, `--ds-surface`, `--ds-input-bg`, `--ds-border`, `--ds-text`, `--ds-text-secondary`, `--ds-primary`, `--ds-success`, `--ds-warning`, `--ds-danger`, `--ds-info`) y sus alias en `@theme inline`.
- **Tema claro y oscuro:** Controlado por la clase `.dark` y el atributo `data-theme` en `document.documentElement` (`@custom-variant dark (&:where(.dark, .dark *));`).
- **Prohibido:** Clases de Bootstrap (`btn`, `card`, `row`, `col-md-*`, `d-flex`, `form-control`), `iconify-icon`, `AppSelect2`, jQuery o colores hexadecimales fijos en componentes (salvo paletas dinámicas de gráficos o selectores de color).
- **Iconografía:** Exclusivamente `lucide-vue-next`.

---

## 2. Arquitectura por Capas
1. **Componentes Base (`src/components/ui/`):** `Button`, `Input`, `Select`, `SearchableSelect`, `Textarea`, `FormField`, `Switch`, `Badge`, `StatusPill`, `Card`, `Modal`, `ConfirmDialog`, `DataTable`, `Pagination`, `ActionMenu` (con `<Teleport to="body">`), `EmptyState`, `ToastContainer`, `Skeleton`, `AppIcon`.
2. **Layout (`src/components/layout/` y `src/layouts/`):** `MainLayout.vue` (navegación híbrida: superior horizontal con `<= 6` módulos en desktop `> 1024px`, sidebar lateral con `> 6` módulos o `<= 1024px`), `AppTopbar.vue`, `PageHeader.vue`, `FormHeader.vue`, `FormActions.vue`.
3. **Servicios Puros y Validación (`src/lib/services/`, `src/lib/validation/`):**
   - `tax-calculation.ts`: única fuente de cálculo de subtotales, descuentos e IVA (alineado al redondeo del backend).
   - `ecuador-id.ts`: validación de cédula y RUC ecuatoriano.
   - `formatters.ts`, `company-context.ts`, `navigation.ts`, `toast.ts`.
4. **API Tipada (`src/services/`):** Llamadas HTTP con Axios tipadas y sin lógica de UI.

---

## 3. Reglas Obligatorias de UI/UX
- **Cabeceras de listado:** `PageHeader` con badge en mayúsculas (`MÓDULO • SECCIÓN`), título, subtítulo en `text-ds-text-secondary` y botón primario rectangular (`rounded-lg`, `--ds-primary`).
- **Listados CRUD:** Sin tarjetas KPI redundantes encima de la tabla; filtros compactos; estado SRI con un único `StatusPill` clickable; menú de acciones (`⋮`) con `ActionMenu` (`<Teleport to="body">`) monocromático.
- **Formularios y Solo Lectura:** `FormHeader` con badge `Solo Lectura` cuando `isReadOnly = true`, campos envueltos en `<fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0">`, y pie `FormActions` limpio (`border-t border-ds-border`) sin cajas oscuras alrededor.
- **Verificación obligatoria:** Ejecutar `npm run type-check` y `npm run build-only` tras cada cambio.
