# Migración de Desplegables a `SearchableSelect.vue`

Rama: `refactor/single-dropdown`

## Inventario de archivos (`Select.vue` / `<select>`)

### Grupo 1 — Ventas, Compras e Inventario
- [x] `src/views/sales/components/InvoiceForm.vue` (3+ `<Select>`)
- [x] `src/views/sales/components/InvoiceQuickCustomerModal.vue` (1 `<Select>`)
- [x] `src/views/sales/components/CreditNoteForm.vue` (4 `<Select>`)
- [x] `src/views/sales/components/SalesReportFilters.vue` (4 `<Select>`)
- [x] `src/views/sales/components/EmissionPointForm.vue` (import `Select` sin uso)
- [x] `src/views/sales/EmissionPointsView.vue` (import `Select` sin uso)
- [x] `src/views/purchases/components/PurchaseForm.vue` (6 `<Select>`)
- [x] `src/views/purchases/components/PurchaseLiquidationForm.vue` (6 `<Select>`)
- [x] `src/views/purchases/components/RetentionForm.vue` (6 `<Select>`)
- [x] `src/views/inventory/components/InventoryCatalogForms.vue` (11 `<Select>`)
- [x] `src/views/inventory/components/InventoryMovementForms.vue` (6 `<Select>`)

### Grupo 2 — Contactos, RRHH, Citas y Servicio Técnico
- [x] `src/views/contacts/components/ContactForms.vue` (11 `<Select>`)
- [x] `src/views/hr/components/EmployeeForm.vue` (7 `<Select>`)
- [x] `src/views/hr/components/EmployeeAccessSection.vue` (2 `<Select>`)
- [x] `src/views/hr/EmployeesView.vue` (tipo `SelectOption`)
- [x] `src/views/technical-service/components/WorkOrderForm.vue` (8 `<Select>`)
- [x] `src/views/technical-service/components/WorkOrderStatusModal.vue` (1 `<Select>`)
- [x] `src/views/appointments/AppointmentOrdersView.vue` (tipo `SelectOption`)
- [x] `src/views/appointments/AppointmentsCalendarView.vue` (1 `<Select>`)
- [x] `src/views/appointments/AppointmentSchedulesView.vue` (1 `<Select>`)
- [x] `src/views/appointments/components/NewAppointmentModal.vue` (3 `<Select>`)

### Grupo 3 — Configuración y Campeonato
- [x] `src/views/settings/components/CompanyCleanPanel.vue` (1 `<Select>`)
- [x] `src/views/settings/components/CompanyCleanHistoryTab.vue` (2 `<Select>`)
- [x] `src/views/settings/SettingsCompanyForm.vue` (2 `<Select>`)
- [x] `src/views/settings/SettingsUserForm.vue` (2 `<Select>`)
- [x] `src/views/settings/SettingsBranchForm.vue` (1 `<Select>`)
- [x] `src/views/settings/global/GlobalCatalogForms.vue` (8 `<Select>`)
- [x] `src/views/settings/global/GlobalUserForm.vue` (3 `<Select>`)
- [x] `src/views/settings/global/GlobalPlanForm.vue` (1 `<Select>`)
- [x] `src/views/settings/global/GlobalCompanySubscriptionForm.vue` (1 `<Select>`)
- [x] `src/views/settings/components/GlobalTournamentCatalogs.vue` (7 `<Select>`)
- [x] `src/views/campeonato/CampeonatoView.vue` (24 `<select>` nativos)
- [x] `src/views/campeonato/components/MassPlayerRegistrationView.vue` (3 `<Select>`)
- [x] `src/views/campeonato/components/TeamRosterView.vue` (1 `<Select>`)

## Casos especiales / Notas
- **Tipos de valor (`string` vs `number`)**: `Select.vue` emitía siempre `string`, mientras que `SearchableSelect.vue` emite el tipo original del `value` de la opción (`string | number`). En todos los formularios migrados se mantuvieron los `value` esperados por cada vista (`String(...)` donde la vista esperaba texto o `Number(...)` donde esperaba entero).
- **Eventos `@change` con `$event` DOM**: En `CampeonatoView.vue`, `addCriterionToStageDirect` y `applyStageTemplateToCategory` recibían `$event` de `<select>` nativo (`event?.target?.value`); se adaptaron para recibir directamente el valor seleccionado (`string | number | null`) mediante `@update:model-value` con `:model-value="''"`.
- **`<optgroup>`**: No se encontraron `<optgroup>` en las vistas migradas.
- **Cierre**: `src/components/ui/Select.vue` eliminado; cero referencias restantes a `ui/Select.vue`, `<Select`, `<select` o `select2` en `src/`.
