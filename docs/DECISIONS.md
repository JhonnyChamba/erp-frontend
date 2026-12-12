# Registro de Decisiones Técnicas (`DECISIONS.md`)

1. **Aislamiento de estilos durante la convivencia (Fase 1 - Fase 2):**
   - **Decisión:** Mantener temporalmente los CSS legados importados mientras existan vistas Bootstrap sin migrar, e importar Tailwind v4 en `src/assets/tailwind.css` usando tokens semánticos propios (`--bg-app`, `--bg-surface`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--color-primary`, etc.) y `@custom-variant dark (&:where(.dark, .dark *));`.
   - **Por qué:** Evita romper visualmente las vistas aún pendientes durante la migración incremental por módulo.
   - **Alternativa descartada:** Borrar `theme.css`/`crud-theme.css` desde el inicio, lo que dejaría rotas 20+ vistas antes de migrarlas.

2. **Modo oscuro por clase `.dark` manteniendo compatibilidad temporal:**
   - **Decisión:** El `theme.store.ts` aplicará la clase `.dark` en `document.documentElement` (y mantendrá `data-theme` / `data-bs-theme` solo hasta Fase 3, cuando se retiran los legados).
   - **Por qué:** Tailwind v4 usa `@custom-variant dark (&:where(.dark, .dark *));` como estándar limpio sin depender de Bootstrap.
   - **Alternativa descartada:** Usar atributos `data-bs-theme` en el nuevo design system.

3. **Notificaciones Toast propias sin CDN de jQuery/toastr:**
   - **Decisión:** Implementar un store/composable reactivo de toasts (`src/components/ui/ToastContainer.vue` + `src/lib/services/toast.ts`) manteniendo la firma compatible `toast.success/error/warning/info` en `src/utils/toastr.ts` durante la transición para no romper vistas pendientes.
   - **Por qué:** Permite retirar jQuery y toastr CDN limpiamente sin modificar de golpe las 22 vistas antes de su turno.
   - **Alternativa descartada:** Cambiar todas las llamadas `toast.*` en todas las vistas durante la Fase 1.

4. **Auditoría final de `apexcharts`, `vue3-apexcharts` y `zod`:**
   - **Decisión:** Mantener `apexcharts` + `vue3-apexcharts` (usados en `DashboardView.vue`) y `zod` (usado en `employee-category.schema.ts`), ya que tienen uso real sin depender de CDN.
   - **Por qué:** Reemplazaron los scripts CDN manteniendo los gráficos y validaciones funcionando offline/bundled.

5. **Retiro completo de `public/controller/` y `data-bs-theme`:**
   - **Decisión:** Mover únicamente `favicon.svg` y `user-1.jpg` a `public/images/` y eliminar `public/controller/` completo, junto con `data-bs-theme` de `auth.store.ts` / `theme.store.ts` y `iconify-icon` de `vite.config.ts`.
   - **Por qué:** Garantiza cero restos de la plantilla comprada en el repositorio.

6. **Preservación de HTML de impresión térmica y RIDE (`sri-ride.ts`, `InvoiceView.vue`, `WorkOrderTicketModal.vue`):**
   - **Decisión:** Conservar los estilos en línea/CSS autocontenido dentro de los strings HTML enviados a `window.open()` para impresión térmica/RIDE, renombrando `.row` a `.receipt-row` en `InvoiceView.vue` para evitar falsos positivos.
   - **Por qué:** Las ventanas de impresión aisladas no cargan la hoja Tailwind de la SPA.
