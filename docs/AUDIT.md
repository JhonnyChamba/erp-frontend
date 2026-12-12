# Auditoría Integral Post-Migración (`refactor/design-system`)

Fecha: 2026-12-11
Rama: `refactor/design-system`

## 1. Clases exclusivas de Bootstrap en plantillas Vue (`class=` y `:class=`)

### Resumen de escaneo inicial
- **Coincidencias brutas (regex amplio):** 707 (incluye falsos positivos como `text-ds-text-muted` coincidiendo con `text-muted`, `v-for="row in ..."` con `row`, prop `badge="..."` con `badge`, y `bg-border-subtle` con `bg-*-subtle`).
- **Coincidencias reales dentro de atributos `class=` / `:class=`:** **177**
  - `src/views/campeonato/CampeonatoView.vue`: **170** reales (`btn-group`, `btn-primary`, `btn-outline-primary`, `fs-8`, `col-6`, `col-lg-3`, `btn-group-sm`, `btn-link`, `spinner-border`, `spinner-grow`, `visually-hidden`, `bg-info-subtle`, `bg-primary-subtle`, `bg-success-subtle`, `bg-secondary-subtle`, `bg-danger-subtle`, `bg-warning-subtle`, `btn-warning`, `alert-success`, `col-lg-7`, `btn-outline-secondary`, `justify-content-md-end`, `col-lg-5`, `fw-normal`, `table-sm`, `col-md-6`, `position-relative`, `modal-dialog-centered`, `modal-dialog-scrollable`, `col-4`, `col-8`, `btn-secondary`, `btn-info`, `col-md-4`, `col-md-3`, `col-12`, `text-end`, `col-md-2`, `col-sm-8`).
  - `src/views/sales/InvoiceView.vue`: **6** (`row` — verificar si es clase o expresión).
  - `src/views/settings/global/GlobalPlanForm.vue`: **1** (`bg-border-subtle` — **falso positivo**, token propio).

## 2 y 3. Atributos, APIs de Bootstrap y restos de la plantilla

| Patrón | Archivos afectados (Antes) | Detalle |
| :--- | :---: | :--- |
| `data-bs-` | 2 | `src/stores/auth.store.ts` (`data-bs-theme`), `src/stores/theme.store.ts` (`data-bs-theme`) |
| `bootstrap` | 0 | Limpio |
| `jquery` / `$(` | 0 | Limpio |
| `select2` | 1 | `src/views/campeonato/CampeonatoView.vue` (4 comentarios residuales) |
| `iconify-icon` | 1 | `vite.config.ts` (`isCustomElement: (tag) => tag === 'iconify-icon'`) |
| `/controller/` | 4 + carpeta `public/controller/` | `index.html` (`favicon.svg`), `src/utils/avatar.ts`, `SettingsUserForm.vue`, `GlobalUserForm.vue` (`user-1.jpg`) |
| `--bs-` | 1 | `src/views/campeonato/CampeonatoView.vue` (1) |
| `src/utils/toastr.ts` | 1 | **Falso positivo:** es código propio envolviendo `toastService` (`@/lib/services/toast`), sin dependencia externa |

## 4. CSS propio fuera de tokens (`style=`, hexadecimales, `!important`)

- `style="..."` en `.vue` (10 archivos): `CampeonatoView.vue` (204), `ImageCropModal.vue` (2, dinámico), `ImageUpload.vue` (1, dinámico), `ActionMenu.vue` (1, posicionamiento), `DataTable.vue` (1, ancho columna), `EmployeeForm.vue` (1, color picker), `InvoiceView.vue` (1), `GlobalUserForm.vue` (1, swatch), `SettingsUserForm.vue` (1, swatch), `SettingsView.vue` (1, swatch).
- Colores hexadecimales en `.vue` (6 archivos): `CampeonatoView.vue` (13), `DashboardView.vue` (16, paleta de gráficos ApexCharts), `EmployeeForm.vue` (8, selector de color agenda), `EmployeesView.vue` (3, paleta agenda), `InvoiceView.vue` (1), `WorkOrderTicketModal.vue` (4, plantilla térmica de impresión).
- `!important`: `src/utils/sri-ride.ts` (8, estilos `@media print` para impresión RIDE).

## 5. Componentes base duplicados o sin uso

- Todos los componentes en `src/components/` tienen referencias activas (0 huérfanos).

## 6. Código limpio (`> 300 líneas` y `any`)

- `CampeonatoView.vue` concentra **11,253 líneas** y **191 `any`**. Se dividirá en composables y subcomponentes modulares junto con la limpieza de sus clases Bootstrap, `style=` y `--bs-`.
- `src/services/*.ts` y `src/utils/sri-ride.ts` concentran el resto de `any` (`115` en servicios/utilidades).

## 7. Dependencias (`package.json`)

- Todas las dependencias en `package.json` están en uso real: `vue`, `vue-router`, `pinia`, `axios`, `jwt-decode`, `lucide-vue-next`, `tailwindcss`, `@tailwindcss/vite`, `apexcharts` + `vue3-apexcharts` (usados en `DashboardView.vue`), `zod` (usado en `employee-category.schema.ts`).

## 8 y 9. Documentación y guías de la raíz

- `AGENTS.md`, `FRONTEND_GUIDELINES.md`, `STYLE_GUIDE.md`, `CRUD_STYLE_GUIDE.md` aún mencionan Bootstrap, Spike, `iconify-icon`, `AppSelect2`, `theme.css`, `crud-theme.css`. Se actualizarán al estándar real de Tailwind v4.

---

## Criterios de Aceptación — Antes vs. Después

| Criterio de Búsqueda (`src/`, `index.html`, `public/`, `vite.config.ts`) | Antes | Después | Notas |
| :--- | :---: | :---: | :--- |
| Clases exclusivas de Bootstrap en `class=` / `:class=` | 177 reales | **0 reales** | 1 falso positivo (`bg-border-subtle` en `GlobalPlanForm.vue`) |
| `data-bs-` | 2 archivos | **0** | Retirado de `auth.store.ts` y `theme.store.ts` |
| `bootstrap` | 0 | **0** | Limpio |
| `jquery` / `$(` | 0 | **0** | Limpio |
| `select2` | 1 archivo (4) | **0** | Comentarios limpiados en `CampeonatoView.vue` |
| `iconify-icon` | 1 archivo | **0** | Retirado de `vite.config.ts` |
| `/controller/` | 4 archivos + `public/controller/` | **0** | Movidos `favicon.svg` y `user-1.jpg` a `public/images/`; carpeta eliminada |
| `--bs-` | 1 archivo | **0** | Reemplazado por `var(--border-subtle)` en `CampeonatoView.vue` |
| Componentes huérfanos en `src/components/` | 0 | **0** | Todos referenciados |
| Dependencias sin uso en `package.json` | 0 | **0** | Todas en uso real |

