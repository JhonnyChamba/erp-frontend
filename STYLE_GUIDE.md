# Guía de Estilo Visual (`STYLE_GUIDE.md`)

Estándar visual oficial de **Deskounta ERP** construido sobre **Tailwind CSS v4** y **lucide-vue-next**.

## 1. Paleta Semántica (`src/assets/tailwind.css`)
- **Modo Claro (`:root`):** Fondo `--ds-bg: #f6f9fc`, Superficies `--ds-surface: #ffffff`, Bordes `--ds-border: #e2e8f0`, Texto `--ds-text: #0f172a`, Secundario `--ds-text-secondary: #475569`.
- **Modo Oscuro (`.dark`):** Fondo `--ds-bg: #090d16`, Superficies `--ds-surface: #111827`, Bordes `--ds-border: #1e293b`, Texto `--ds-text: #f8fafc`, Secundario `--ds-text-secondary: #94a3b8`.
- **Primario:** `#2563eb` (hover `#1d4ed8`), con estados semánticos `--ds-success`, `--ds-warning`, `--ds-danger`, `--ds-info`.

## 2. Tipografía y Espaciado
- **Fuente:** `Plus Jakarta Sans` (y fuente monoespaciada para RUC, cédulas, códigos, secuenciales y claves de acceso).
- **Tarjetas:** `rounded-xl border border-ds-border bg-ds-surface`.
- **Inputs y Botones:** Altura estándar `h-9.5` / `h-10`, radio `rounded-lg` (`8px`).

## 3. Componentes Reutilizables (`src/components/ui/`)
Usar siempre los componentes del Design System (`Button`, `Input`, `SearchableSelect`, `Textarea`, `FormField`, `Switch`, `Badge`, `StatusPill`, `Card`, `Modal`, `ConfirmDialog`, `ActionMenu`, `DataTable`, `Pagination`, `EmptyState`) en lugar de estilos ad-hoc.

### Listas desplegables (`SearchableSelect.vue`)
`SearchableSelect` es el único componente permitido para listas desplegables (no usar `<select>` nativo ni `Select.vue`).
- **Props principales:** `modelValue`, `options` (`{ value, label, disabled?, subtitle?, meta?, badge?, avatarText? }`), `fetchOptions(query)`, `searchable` (default `true`; usar `:searchable="false"` en listas cortas y estáticas como estados, tipos o tarifas IVA), `id`, `error`, `loading`, `emptyText`, `placeholder`, `searchPlaceholder`, `disabled`, `allowClear`, `required`.
- **Slots:** `#option="{ option, selected, active }"` para opciones enriquecidas, `#header-action` para acción rápida junto a resultados, `#footer` para acción al pie del panel.
- **Renderizado:** `<Teleport to="body">` con `z-[60]`, posicionamiento `fixed` adaptable hacia arriba/abajo y navegación completa por teclado (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`, `Tab`).
