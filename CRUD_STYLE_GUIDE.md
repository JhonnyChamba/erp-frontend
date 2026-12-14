# Guía de Vistas CRUD (`CRUD_STYLE_GUIDE.md`)

Patrón estándar para módulos CRUD en **Deskounta ERP** con **Tailwind CSS v4**:

1. **Cabecera (`PageHeader.vue`):** Badge de módulo en mayúsculas, título, subtítulo y botón `+ Nuevo` (`Button`).
2. **Filtros y Tabla:** Un solo contenedor `Card` o `rounded-xl border border-ds-border bg-ds-surface`, filtros en fila compacta sin cajas anidadas, tabla con cabecera sutil y `ActionMenu` (`<Teleport to="body">`).
3. **Formulario y Solo Lectura (`FormHeader.vue` + `FormActions.vue`):**
   - `FormHeader` con `:is-read-only="isReadOnly"`.
   - Campos dentro de `<fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0">`.
   - Pie limpio con `FormActions` (`Cancelar` / `Volver` + botón primario de guardado oculto en solo lectura).
4. **Confirmaciones:** Usar `ConfirmDialog.vue` en lugar de `window.confirm`.
5. **Cálculos y Validaciones:** Centralizados en `src/lib/services/` (`tax-calculation.ts`, `ecuador-id.ts`, `formatters.ts`) y esquemas Zod en `src/lib/validation/`.
6. **Listas Desplegables (`SearchableSelect.vue`):** Usar siempre `<SearchableSelect>` (nunca `<select>` nativo). Pasar `:searchable="false"` en listas cortas y estáticas (estados, tipos) y aprovechar `options`, `fetchOptions`, `error`, `id`, y los slots `#option`, `#header-action` y `#footer` cuando la vista lo requiera.
