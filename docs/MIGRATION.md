# Plan e Inventario de Migración a Design System Propio (Tailwind v4)

- **Rama:** `refactor/design-system`
- **Inicio:** 2026-12-11
- **Objetivo:** Reemplazar todo el código derivado de la plantilla Spike Bootstrap Admin (`public/controller`, Bootstrap CSS/JS, `*-theme.css`, CDN jQuery/toastr/apexcharts/iconify, `AppCustomizer.vue`, `AppSelect2`, `#main-wrapper`/`.page-wrapper`) por Tailwind CSS v4, tokens semánticos propios y componentes reutilizables en `src/components/ui/`, manteniendo 100% la funcionalidad y contratos con `erp-backend`.

## Elementos de la plantilla a retirar en Fase 3
- `index.html`: `/controller/css/styles.css`, CDN jQuery `3.6.4`, CDN `toastr.min.js`, CDN `bootstrap@5.3.3`, CDN `apexcharts`, CDN `iconify-icon@1.0.8`, atributos `data-bs-theme`, `data-color-theme`, `data-layout`, `data-boxed-layout`, `data-card`.
- `src/assets/`: `theme.css`, `crud-theme.css`, `table-theme.css`, `modal-theme.css`, `scrollbar-theme.css`, `select2-theme.css`, `toastr-theme.css`.
- `src/components/`: `AppCustomizer.vue`, `AppHeader.vue`, `AppFooter.vue`, `BaseModal.vue`, `AppSelect2.vue`, `EmptyState.vue`.
- `src/layouts/`: `#main-wrapper`, `.page-wrapper`, `.left-sidebar` de `MainLayout.vue`.
- `public/controller/` (o referencias restantes si se conservan solo logos/favicon migrados a `src/assets/` o `public/images/`).

## Inventario de Vistas y Componentes

### Componentes y Layouts Base
| Archivo | Líneas | Dependencia de plantilla | Lógica duplicada / Notas | Estado | Fecha |
| :--- | ---: | :--- | :--- | :--- | :--- |
| `src/layouts/MainLayout.vue` | 766 | `#main-wrapper`, `.page-wrapper`, Bootstrap, `iconify-icon` | Migrado a shell Tailwind v4 (`AppTopbar.vue` + `navigation.ts`) | migrado | 2026-12-11 |
| `src/layouts/AuthLayout.vue` | 5 | Wrapper mínimo | Limpio Tailwind | migrado | 2026-12-11 |
| `src/components/AppHeader.vue` | 452 | Bootstrap navbar, `iconify-icon` | Eliminado (reemplazado por `AppTopbar.vue`) | eliminado | 2026-12-11 |
| `src/components/AppFooter.vue` | 6 | Bootstrap footer | Eliminado | eliminado | 2026-12-11 |
| `src/components/AppCustomizer.vue` | 301 | Customizer de plantilla | Eliminado | eliminado | 2026-12-11 |
| `src/components/BaseModal.vue` | 134 | Bootstrap modal | Eliminado (reemplazado por `ui/Modal.vue`) | eliminado | 2026-12-11 |
| `src/components/EmptyState.vue` | 63 | `iconify-icon`, CSS global | Eliminado (reemplazado por `ui/EmptyState.vue`) | eliminado | 2026-12-11 |
| `src/components/common/ActionMenu.vue` | 230 | `iconify-icon`, CSS global | Eliminado (reemplazado por `ui/ActionMenu.vue`) | eliminado | 2026-12-11 |
| `src/components/common/AppSelect2.vue` | 381 | Select2 theme, `iconify-icon` | Eliminado (reemplazado por `ui/Select.vue` y `ui/SearchableSelect.vue`) | eliminado | 2026-12-11 |
| `src/components/common/BrandLogo.vue` | 122 | SVG propio | Migrado a tokens Tailwind v4 | migrado | 2026-12-11 |
| `src/components/common/FormHeader.vue` | 103 | Bootstrap, `iconify-icon` | Eliminado (reemplazado por `layout/FormHeader.vue`) | eliminado | 2026-12-11 |
| `src/components/common/FullScreenLoader.vue` | 108 | Bootstrap, CSS custom | Migrado a Tailwind v4 | migrado | 2026-12-11 |
| `src/components/common/ImageCropModal.vue` | 384 | Bootstrap modal, `iconify-icon` | Migrado a `ui/Modal.vue` + Lucide | migrado | 2026-12-11 |
| `src/components/common/ImageUpload.vue` | 421 | Bootstrap, `iconify-icon` | Migrado a Tailwind v4 + Lucide | migrado | 2026-12-11 |
| `src/components/common/SriResponseModal.vue` | 328 | Bootstrap modal, `iconify-icon` | Migrado a `ui/Modal.vue` + Lucide | migrado | 2026-12-11 |

### Vistas (en orden de migración)
| Orden | Módulo / Vista | Líneas | Dependencia de plantilla | Lógica duplicada / Plan de división | Estado | Fecha |
| ---: | :--- | ---: | :--- | :--- | :--- | :--- |
| 1 | `src/views/hr/EmployeeCategoriesView.vue` (Piloto) | 352 | Bootstrap cards/tables/forms, `iconify-icon`, `toastr` | CRUD simple ideal como piloto; dividido en `EmployeeCategoryForm.vue` + schema Zod | migrado | 2026-12-11 |
| 2 | `src/views/appointments/AppointmentSchedulesView.vue` | 300 | Bootstrap, `iconify-icon` | Horarios de citas | migrado | 2026-12-11 |
| 3 | `src/views/appointments/AppointmentOrdersView.vue` | 432 | Bootstrap, `iconify-icon` | Dividido en `AppointmentTicketModal.vue` + listado limpio | migrado | 2026-12-11 |
| 4 | `src/views/dashboard/DashboardView.vue` | 434 | Bootstrap grid/cards, ApexCharts CDN | Migrado a `vue3-apexcharts` + tokens Tailwind v4 | migrado | 2026-12-11 |
| 5 | `src/views/reports/ReportsHubView.vue` | 617 | Bootstrap cards/tabs, `iconify-icon` | Dividido en `reports-catalog.ts` + vista Tailwind | migrado | 2026-12-11 |
| 6 | `src/views/sales/EmissionPointsView.vue` | 801 | Bootstrap, `iconify-icon` | Dividido en `EmissionPointForm.vue` + `EmissionPointSequences.vue` + listado limpio | migrado | 2026-12-11 |
| 7 | `src/views/appointments/AppointmentsCalendarView.vue` | 877 | Bootstrap, `iconify-icon` | Dividido en `NewAppointmentModal.vue` + `AppointmentDetailModal.vue` + calendario limpio | migrado | 2026-12-11 |
| 8 | `src/views/auth/LoginView.vue` | 879 | Bootstrap, `iconify-icon` | Migrado a Tailwind v4 + Lucide + componentes UI propios | migrado | 2026-12-11 |
| 9 | `src/views/company/ListCompanyView.vue` | 1210 | Bootstrap, `iconify-icon` | Dividido en `BranchSelectModal.vue` + selector limpio Tailwind v4 | migrado | 2026-12-11 |
| 10 | `src/views/hr/EmployeesView.vue` | 1134 | Bootstrap, `iconify-icon`, `AppSelect2` | Dividido en `EmployeeForm.vue` + `EmployeeAccessSection.vue` + listado limpio | migrado | 2026-12-11 |
| 11 | `src/views/sales/SalesReportView.vue` | 1247 | Bootstrap, `iconify-icon`, cálculo totales | Dividido en `sales-report.types.ts`, `SalesReportFilters.vue`, `SalesReportTables.vue` | migrado | 2026-12-11 |
| 12 | `src/views/technical-service/WorkOrdersView.vue` | 1707 | Bootstrap, `iconify-icon` | Dividido en `work-orders.types.ts`, `WorkOrderForm.vue`, `WorkOrderTicketModal.vue`, `WorkOrderStatusModal.vue` | migrado | 2026-12-11 |
| 13 | `src/views/inventory/InventoryView.vue` | 2942 | Bootstrap, `iconify-icon`, `AppSelect2` | Dividido en `inventory.types.ts`, `InventoryTables.vue`, `InventoryCatalogForms.vue`, `InventoryMovementForms.vue` | migrado | 2026-12-11 |
| 14 | `src/views/contacts/ContactsView.vue` | 3306 | Bootstrap, `iconify-icon` | Dividido en `contacts.types.ts`, `ContactsTables.vue`, `ContactForms.vue` + `ecuador-id.ts` | migrado | 2026-12-11 |
| 15 | `src/views/purchases/PurchaseLiquidationsView.vue` | 781 | Bootstrap, cálculo totales | Dividido en `PurchaseLiquidationForm.vue` + `PurchaseLiquidationDetail.vue` (`tax-calculation.ts`) | migrado | 2026-12-11 |
| 16 | `src/views/purchases/RetentionsView.vue` | 910 | Bootstrap, cálculo retenciones | Dividido en `RetentionForm.vue` + `RetentionDetail.vue` | migrado | 2026-12-11 |
| 17 | `src/views/purchases/PurchasesView.vue` | 1427 | Bootstrap, cálculo totales | Dividido en `PurchaseForm.vue` (`tax-calculation.ts`) | migrado | 2026-12-11 |
| 18 | `src/views/sales/CreditNotesView.vue` | 1386 | Bootstrap, cálculo totales SRI | Dividido en `CreditNoteForm.vue` + `CreditNoteDetail.vue` (`tax-calculation.ts`) | migrado | 2026-12-11 |
| 19 | `src/views/sales/InvoiceView.vue` | 2602 | Bootstrap, cálculo totales SRI, `sri-ride` | Dividido en `invoice.types.ts`, `InvoiceForm.vue`, `InvoiceQuickCustomerModal.vue`, `InvoiceDailyCashModal.vue` (`tax-calculation.ts`) | migrado | 2026-12-11 |
| 20 | `src/views/settings/SettingsView.vue` | 4254 | Bootstrap, `iconify-icon`, `AppSelect2` | Dividido en `settings.types.ts`, `SettingsCompanyForm.vue`, `SettingsUserForm.vue`, `SettingsRoleForm.vue`, `SettingsBranchForm.vue` | migrado | 2026-12-11 |
| 21 | `src/views/settings/GlobalSettingsView.vue` + `GlobalTournamentCatalogs.vue` | 6493 + 1975 | Bootstrap, `iconify-icon`, `AppSelect2` | Dividido en `global/*` (`GlobalPlanForm.vue`, `GlobalCompanySubscriptionForm.vue`, `GlobalUserForm.vue`, `GlobalCatalogForms.vue`) | migrado | 2026-12-11 |
| 22 | `src/views/campeonato/CampeonatoView.vue` + `components/*` | 11546 + 1808 | Bootstrap, `iconify-icon`, `AppSelect2` | Migrado a Tailwind v4, `ActionMenu`, `SearchableSelect.vue`, `AppIcon.vue` y modales propios | migrado | 2026-12-11 |
