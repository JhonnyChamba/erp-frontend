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
Usar siempre los componentes del Design System (`Button`, `Input`, `Select`, `SearchableSelect`, `Textarea`, `FormField`, `Switch`, `Badge`, `StatusPill`, `Card`, `Modal`, `ConfirmDialog`, `ActionMenu`, `DataTable`, `Pagination`, `EmptyState`) en lugar de estilos ad-hoc.
