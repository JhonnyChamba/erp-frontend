<template>
  <div class="crud-page liquidations-page">
    <!-- ============================================================== -->
    <!-- VISTA 1: LISTADO PRINCIPAL                                     -->
    <!-- ============================================================== -->
    <template v-if="currentView === 'list'">
      <div class="crud-page-header">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 fs-2">
              MOD-002 COMPRAS
            </span>
            <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1 fs-2">
              SRI ECUADOR · COMPROBANTE 03
            </span>
          </div>
          <h3 class="crud-title">Liquidaciones de Compra</h3>
          <p class="crud-subtitle">
            Emisión, firma electrónica y autorización en el SRI de Liquidaciones de Compra de Bienes y Prestación de Servicios (03).
          </p>
        </div>

        <div class="crud-header-actions">
          <button
            type="button"
            class="btn btn-primary d-flex align-items-center gap-1 rounded-pill px-3 fw-semibold shadow-sm"
            @click="openCreateForm"
          >
            <iconify-icon icon="solar:add-circle-line-duotone" class="fs-4"></iconify-icon>
            <span>Nueva Liquidación (03)</span>
          </button>
        </div>
      </div>

      <!-- BARRA DE BÚSQUEDA Y FILTRO -->
      <div class="crud-filters-card">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-4">
            <label class="form-label">Estado SRI</label>
            <AppSelect2
              v-model="statusFilter"
              :options="statusFilterOptions"
              placeholder="Todos los estados SRI"
              search-placeholder="Filtrar estado..."
            />
          </div>

          <div class="col-12 col-md-8">
            <label class="form-label">Buscar Liquidación de Compra</label>
            <div class="input-group">
              <span class="input-group-text">
                <iconify-icon icon="solar:magnifer-line-duotone" class="fs-5"></iconify-icon>
              </span>
              <input
                v-model="searchQuery"
                type="text"
                class="form-control"
                placeholder="Buscar por número, cédula/pasaporte o nombre del proveedor..."
                @keyup.enter="loadData"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- TABLA PRINCIPAL -->
      <div class="crud-table-card">
        <div class="table-responsive">
          <table class="crud-table app-table">
            <thead>
              <tr>
                <th scope="col" style="min-width: 170px;">No. Liquidación</th>
                <th scope="col" style="width: 115px;">Emisión</th>
                <th scope="col" style="min-width: 220px;">Proveedor</th>
                <th scope="col" class="text-end" style="width: 120px;">Subtotal</th>
                <th scope="col" class="text-end" style="width: 110px;">IVA</th>
                <th scope="col" class="text-end" style="width: 125px;">Total ($)</th>
                <th scope="col" class="text-center" style="width: 135px;">Estado SRI</th>
                <th scope="col" class="text-end" style="min-width: 120px;">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading && filteredList.length === 0">
                <td colspan="8" class="text-center py-5 text-muted">
                  <div class="spinner-grow spinner-grow-sm text-primary mb-2" role="status"></div>
                  <p class="mb-0 fs-2">Cargando liquidaciones de compra...</p>
                </td>
              </tr>
              <tr v-else-if="filteredList.length === 0">
                <td colspan="8" class="text-center py-5 text-muted">
                  <iconify-icon icon="solar:document-text-line-duotone" class="fs-8 text-secondary mb-2 d-block"></iconify-icon>
                  <p class="mb-1 fw-semibold text-body-emphasis">No hay liquidaciones de compra registradas</p>
                  <p class="mb-0 fs-2 text-muted">Haz clic en "Nueva Liquidación (03)" para emitir un comprobante electrónico.</p>
                </td>
              </tr>
              <tr v-for="liq in filteredList" :key="liq.id">
                <td>
                  <span class="crud-chip font-monospace">{{ liq.liquidation_number }}</span>
                  <small v-if="liq.access_key" class="text-muted font-monospace d-block mt-1" style="font-size: 10px;">
                    {{ liq.access_key.slice(0, 18) }}...
                  </small>
                </td>
                <td class="text-body-emphasis">{{ liq.issue_date }}</td>
                <td>
                  <div class="fw-semibold text-body-emphasis">{{ liq.provider_name }}</div>
                  <small class="text-muted font-monospace">{{ liq.provider_id_number }}</small>
                </td>
                <td class="text-end font-monospace text-body-emphasis">${{ Number(liq.subtotal || 0).toFixed(2) }}</td>
                <td class="text-end font-monospace text-body-emphasis">${{ Number(liq.tax_total || 0).toFixed(2) }}</td>
                <td class="text-end fw-bold font-monospace text-body-emphasis">${{ Number(liq.total || 0).toFixed(2) }}</td>
                <td class="text-center">
                  <span v-if="liq.status === 'CANCELED'" class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">ANULADA</span>
                  <span v-else-if="liq.sri_status === 'AUTHORIZED'" class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">AUTORIZADA</span>
                  <span v-else-if="liq.sri_status === 'IN_PROCESS'" class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">EN PROCESO</span>
                  <span v-else-if="liq.sri_status === 'NOT_AUTHORIZED'" class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">NO AUTORIZADA</span>
                  <span v-else class="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1">NO ENVIADA</span>
                </td>
                <td class="text-end">
                  <div class="dropdown">
                    <button
                      type="button"
                      class="btn bg-secondary-subtle text-secondary btn-sm dropdown-toggle d-inline-flex align-items-center gap-1 fw-semibold"
                      data-bs-toggle="dropdown"
                      data-bs-popper-config='{"strategy":"fixed"}'
                      aria-expanded="false"
                    >
                      <span>Acciones</span>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end shadow-lg py-1">
                      <li>
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="openDetailView(liq)">
                          <iconify-icon icon="solar:eye-line-duotone" class="fs-5 text-info"></iconify-icon>
                          <span>Ver Detalle</span>
                        </a>
                      </li>
                      <li v-if="liq.status !== 'CANCELED' && liq.sri_status !== 'AUTHORIZED'">
                        <a
                          class="dropdown-item py-2 d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === liq.id }"
                          @click="handleSendSri(liq)"
                        >
                          <iconify-icon icon="solar:plain-line-duotone" class="fs-5 text-primary"></iconify-icon>
                          <span>Enviar y Autorizar SRI</span>
                        </a>
                      </li>
                      <li v-if="liq.status !== 'CANCELED' && (liq.sri_status === 'IN_PROCESS' || liq.sri_status === 'NOT_SENT')">
                        <a
                          class="dropdown-item py-2 d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === liq.id }"
                          @click="handleCheckSri(liq)"
                        >
                          <iconify-icon icon="solar:refresh-circle-line-duotone" class="fs-5 text-warning"></iconify-icon>
                          <span>Consultar Estado SRI</span>
                        </a>
                      </li>
                      <li>
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="handlePrintRide(liq)">
                          <iconify-icon icon="solar:printer-line-duotone" class="fs-5 text-success"></iconify-icon>
                          <span>Imprimir RIDE (A4)</span>
                        </a>
                      </li>
                      <li v-if="liq.sign_status === 'SIGNED'">
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="handleDownloadXml(liq)">
                          <iconify-icon icon="solar:code-file-line-duotone" class="fs-5 text-secondary"></iconify-icon>
                          <span>Descargar XML Firmado</span>
                        </a>
                      </li>
                      <li v-if="liq.status !== 'CANCELED'">
                        <hr class="dropdown-divider" />
                        <a
                          class="dropdown-item py-2 text-danger d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === liq.id }"
                          @click="handleCancel(liq)"
                        >
                          <iconify-icon icon="solar:close-circle-line-duotone" class="fs-5 text-danger"></iconify-icon>
                          <span>Anular Liquidación</span>
                        </a>
                      </li>
                    </ul>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ============================================================== -->
    <!-- VISTA 2: FORMULARIO NUEVA LIQUIDACIÓN                          -->
    <!-- ============================================================== -->
    <div v-else-if="currentView === 'form'" class="form-page">
      <div class="form-page-card">
        <div class="form-page-header">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 fs-2">
                COMPRAS · EMISIÓN SRI
              </span>
              <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1 fs-2">
                COMPROBANTE 03 · LIQUIDACIÓN DE COMPRA
              </span>
            </div>
            <h3 class="crud-title mb-0">Emitir Nueva Liquidación de Compra</h3>
            <p class="crud-subtitle">
              Genera la liquidación de compra electrónica cumpliendo la ficha técnica SRI v1.1.0.
            </p>
          </div>
          <button
            type="button"
            class="btn btn-outline-secondary d-flex align-items-center gap-1 rounded-pill px-3"
            @click="backToList"
          >
            <iconify-icon icon="solar:alt-arrow-left-line-duotone" class="fs-4"></iconify-icon>
            <span>Volver al Listado</span>
          </button>
        </div>

        <form @submit.prevent="submitLiquidation">
          <div class="form-page-body">
            <!-- SECCIÓN 1: PROVEEDOR Y PUNTO DE EMISIÓN -->
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="text-primary fs-4">•</span>
              <h5 class="text-info fw-bold mb-0">1. Punto de Emisión y Proveedor</h5>
            </div>

            <div class="row g-4 mb-4">
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Proveedor Registrado (Opcional)</label>
                <AppSelect2
                  v-model="selectedProviderId"
                  :options="providerOptions"
                  placeholder="Buscar proveedor..."
                  search-placeholder="Buscar por nombre o RUC/CI..."
                  @update:model-value="onProviderSelected"
                />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Sucursal *</label>
                <select v-model="form.branch_id" class="form-select" required @change="onBranchChange">
                  <option v-for="b in branches" :key="b.id" :value="b.id">
                    {{ b.name }} ({{ b.code }})
                  </option>
                </select>
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Punto de Emisión *</label>
                <select v-model="form.emission_point" class="form-select" required @change="refreshNextSequential">
                  <option v-for="ep in branchEmissionPoints" :key="ep.id" :value="ep.serie">
                    {{ ep.serie }} - {{ ep.description || 'Caja' }}
                  </option>
                </select>
                <small v-if="nextSequentialPreview" class="text-primary font-monospace d-block mt-1">
                  Próx. Secuencial: {{ nextSequentialPreview }}
                </small>
              </div>
              <div class="col-12 col-md-2">
                <label class="form-label fw-semibold">Fecha Emisión *</label>
                <input v-model="form.issue_date" type="date" class="form-control" required />
              </div>

              <div class="col-12 col-md-2">
                <label class="form-label fw-semibold">Tipo ID *</label>
                <select v-model="form.provider_id_type" class="form-select" required>
                  <option value="05">Cédula (05)</option>
                  <option value="04">RUC (04)</option>
                  <option value="06">Pasaporte (06)</option>
                  <option value="08">ID Exterior (08)</option>
                </select>
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Identificación Proveedor *</label>
                <input v-model="form.provider_id_number" type="text" class="form-control font-monospace" required />
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Nombre / Razón Social *</label>
                <input v-model="form.provider_name" type="text" class="form-control" required />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Forma de Pago SRI</label>
                <select v-model="form.payment_method" class="form-select">
                  <option value="01">01 - Sin utilización sistema financiero</option>
                  <option value="20">20 - Otros con utilización sist. financiero</option>
                  <option value="19">19 - Tarjeta de crédito</option>
                  <option value="16">16 - Tarjeta de débito</option>
                </select>
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Correo Electrónico</label>
                <input v-model="form.provider_email" type="email" class="form-control" />
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Dirección</label>
                <input v-model="form.provider_address" type="text" class="form-control" />
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Observaciones</label>
                <input v-model="form.notes" type="text" class="form-control" placeholder="Opcional" />
              </div>
            </div>

            <!-- SECCIÓN 2: DETALLE -->
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div class="d-flex align-items-center gap-2">
                <span class="text-primary fs-4">•</span>
                <h5 class="text-info fw-bold mb-0">2. Detalle de Bienes o Servicios</h5>
              </div>
              <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" @click="addDetailRow">
                <iconify-icon icon="solar:add-circle-line-duotone" class="me-1"></iconify-icon>
                Agregar Ítem
              </button>
            </div>

            <div class="crud-table-card mb-4">
              <div class="table-responsive">
                <table class="crud-table app-table">
                  <thead>
                    <tr>
                      <th style="width: 110px;">Código</th>
                      <th>Descripción *</th>
                      <th class="text-end" style="width: 100px;">Cantidad</th>
                      <th class="text-end" style="width: 120px;">Precio Unit.</th>
                      <th class="text-end" style="width: 100px;">Desc.</th>
                      <th style="width: 110px;">IVA %</th>
                      <th class="text-end" style="width: 120px;">Total Línea</th>
                      <th class="text-center" style="width: 56px;"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in form.details" :key="idx">
                      <td><input v-model="row.code" type="text" class="form-control form-control-sm font-monospace" placeholder="LIQ-01" /></td>
                      <td><input v-model="row.description" type="text" class="form-control form-control-sm" placeholder="Descripción del bien o servicio" required /></td>
                      <td><input v-model.number="row.quantity" type="number" step="0.01" min="0.01" class="form-control form-control-sm text-end font-monospace" required /></td>
                      <td><input v-model.number="row.unit_price" type="number" step="0.0001" min="0" class="form-control form-control-sm text-end font-monospace" required /></td>
                      <td><input v-model.number="row.discount" type="number" step="0.01" min="0" class="form-control form-control-sm text-end font-monospace" /></td>
                      <td>
                        <select v-model.number="row.tax_rate" class="form-select form-select-sm">
                          <option :value="0">0%</option>
                          <option :value="5">5%</option>
                          <option :value="12">12%</option>
                          <option :value="13">13%</option>
                          <option :value="14">14%</option>
                          <option :value="15">15%</option>
                        </select>
                      </td>
                      <td class="text-end fw-bold font-monospace text-body-emphasis">${{ calcLineTotal(row).toFixed(2) }}</td>
                      <td class="text-center">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger rounded-pill px-2"
                          :disabled="form.details.length <= 1"
                          @click="form.details.splice(idx, 1)"
                        >
                          <iconify-icon icon="solar:trash-bin-trash-line-duotone"></iconify-icon>
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- RESUMEN TOTALES -->
            <div class="row justify-content-end mb-4">
              <div class="col-12 col-md-4">
                <div class="p-3 rounded-3 bg-body-secondary border border-secondary-subtle">
                  <div class="d-flex justify-content-between mb-1">
                    <span class="text-muted">Subtotal:</span>
                    <span class="font-monospace">${{ formTotals.subtotal.toFixed(2) }}</span>
                  </div>
                  <div class="d-flex justify-content-between mb-2">
                    <span class="text-muted">IVA:</span>
                    <span class="font-monospace">${{ formTotals.tax.toFixed(2) }}</span>
                  </div>
                  <div class="d-flex justify-content-between pt-2 border-top border-secondary-subtle">
                    <span class="fw-bold text-body-emphasis">TOTAL LIQUIDACIÓN:</span>
                    <span class="fw-bold fs-5 font-monospace text-primary">${{ formTotals.total.toFixed(2) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="form-page-footer d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" @click="backToList">Cancelar</button>
            <button type="submit" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" :disabled="saving">
              <span v-if="saving" class="spinner-grow spinner-grow-sm me-2" role="status"></span>
              Emitir Liquidación
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ============================================================== -->
    <!-- VISTA 3: DETALLE                                               -->
    <!-- ============================================================== -->
    <div v-else-if="currentView === 'detail' && selectedLiquidation" class="form-page">
      <div class="form-page-card">
        <div class="form-page-header">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1 fs-2">
                DETALLE LIQUIDACIÓN DE COMPRA
              </span>
            </div>
            <h3 class="crud-title mb-0 font-monospace">{{ selectedLiquidation.liquidation_number }}</h3>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline-success rounded-pill px-3" @click="handlePrintRide(selectedLiquidation)">
              <iconify-icon icon="solar:printer-line-duotone" class="me-1"></iconify-icon>
              Imprimir RIDE
            </button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-3" @click="backToList">
              <iconify-icon icon="solar:alt-arrow-left-line-duotone" class="me-1"></iconify-icon>
              Volver al Listado
            </button>
          </div>
        </div>

        <div class="form-page-body">
          <div class="p-3 rounded-3 bg-body-secondary border border-secondary-subtle mb-4">
            <div class="row g-3">
              <div class="col-md-4"><span class="text-muted small d-block">Proveedor</span><strong>{{ selectedLiquidation.provider_name }}</strong></div>
              <div class="col-md-4"><span class="text-muted small d-block">Identificación</span><span class="font-monospace">{{ selectedLiquidation.provider_id_number }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Estado SRI</span><span>{{ selectedLiquidation.sri_status }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Fecha</span><span>{{ selectedLiquidation.issue_date }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Total</span><strong class="font-monospace text-primary">${{ Number(selectedLiquidation.total || 0).toFixed(2) }}</strong></div>
              <div class="col-12"><span class="text-muted small d-block">Clave de Acceso</span><span class="font-monospace">{{ selectedLiquidation.access_key || '—' }}</span></div>
            </div>
          </div>

          <div v-if="selectedLiquidation.sri_messages?.length" class="alert alert-warning mb-4">
            <strong>Mensajes del SRI:</strong>
            <ul class="mb-0 mt-1">
              <li v-for="(m, i) in selectedLiquidation.sri_messages" :key="i">
                [{{ m.identificador }}] {{ m.mensaje }} {{ m.informacionAdicional ? `(${m.informacionAdicional})` : '' }}
              </li>
            </ul>
          </div>

          <div class="crud-table-card">
            <div class="table-responsive">
              <table class="crud-table app-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descripción</th>
                    <th class="text-end">Cant.</th>
                    <th class="text-end">P. Unit.</th>
                    <th class="text-end">IVA</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="d in selectedLiquidation.details || []" :key="d.id">
                    <td class="font-monospace">{{ d.code || '—' }}</td>
                    <td>{{ d.description }}</td>
                    <td class="text-end font-monospace">{{ Number(d.quantity || 0).toFixed(2) }}</td>
                    <td class="text-end font-monospace">${{ Number(d.unit_price || 0).toFixed(4) }}</td>
                    <td class="text-end font-monospace">${{ Number(d.tax_value || 0).toFixed(2) }}</td>
                    <td class="text-end fw-bold font-monospace">${{ Number(d.total || 0).toFixed(2) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import AppSelect2 from '@/components/common/AppSelect2.vue'
import { toast } from '@/utils/toastr'
import { todayLocalISO } from '@/utils/local-date'
import { useAuthStore } from '@/stores/auth.store'
import { getBranches, type BranchItem } from '@/services/config.service'
import { getEmissionPoints, type EmissionPointItem } from '@/services/emission-points.service'
import { getProviders, type ProviderItem } from '@/services/contacts.service'
import { fetchRideIssuer, printPurchaseLiquidationRide } from '@/utils/sri-ride'
import {
  listPurchaseLiquidations,
  getPurchaseLiquidationById,
  createPurchaseLiquidation,
  sendPurchaseLiquidationSri,
  checkPurchaseLiquidationSri,
  cancelPurchaseLiquidation,
  downloadPurchaseLiquidationXml,
  getNextPurchaseLiquidationSequential,
  type PurchaseLiquidationItem,
} from '@/services/purchase-liquidations.service'

const authStore = useAuthStore()

const currentView = ref<'list' | 'form' | 'detail'>('list')
const loading = ref(false)
const saving = ref(false)
const busyId = ref<number | null>(null)

const liquidationsList = ref<PurchaseLiquidationItem[]>([])
const providersList = ref<ProviderItem[]>([])
const branches = ref<BranchItem[]>([])
const emissionPoints = ref<EmissionPointItem[]>([])
const selectedLiquidation = ref<PurchaseLiquidationItem | null>(null)

const searchQuery = ref('')
const statusFilter = ref('')
const selectedProviderId = ref<string | number>('')
const nextSequentialPreview = ref('')

const statusFilterOptions = [
  { value: '', label: 'Todos los estados SRI' },
  { value: 'AUTHORIZED', label: 'Autorizadas SRI' },
  { value: 'NOT_SENT', label: 'No Enviadas' },
  { value: 'IN_PROCESS', label: 'En Proceso SRI' },
  { value: 'NOT_AUTHORIZED', label: 'No Autorizadas' },
  { value: 'CANCELED', label: 'Anuladas' },
]

const getActiveCompanyId = (): number => {
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const parsed = JSON.parse(raw)
      const id = Number(parsed?.companyId || parsed?.company?.id || parsed?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {}
  return Number(authStore.accessInfo?.companyId || 0)
}

const createEmptyForm = () => ({
  provider_id: undefined as number | undefined,
  branch_id: branches.value[0]?.id || undefined,
  emission_point: '001',
  issue_date: todayLocalISO(),
  provider_id_type: '05',
  provider_id_number: '',
  provider_name: '',
  provider_address: '',
  provider_email: '',
  provider_phone: '',
  payment_method: '01',
  notes: '',
  details: [
    {
      code: 'LIQ-01',
      description: '',
      quantity: 1,
      unit_price: 0,
      discount: 0,
      tax_rate: 0,
    },
  ],
})

const form = ref(createEmptyForm())

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return liquidationsList.value.filter((l) => {
    if (statusFilter.value === 'CANCELED' && l.status !== 'CANCELED') return false
    if (statusFilter.value && statusFilter.value !== 'CANCELED' && l.sri_status !== statusFilter.value) return false
    if (!q) return true
    return (
      l.liquidation_number.toLowerCase().includes(q) ||
      l.provider_name.toLowerCase().includes(q) ||
      l.provider_id_number.toLowerCase().includes(q)
    )
  })
})

const providerOptions = computed(() =>
  providersList.value.map((p) => ({
    value: p.id,
    label: `${p.razon_social} (${p.num_document})`,
  }))
)

const branchEmissionPoints = computed(() => {
  const filtered = emissionPoints.value.filter((ep) => !form.value.branch_id || ep.branch?.id === form.value.branch_id)
  return filtered.length > 0 ? filtered : emissionPoints.value
})

const calcLineTotal = (row: { quantity: number; unit_price: number; discount?: number; tax_rate?: number }) => {
  const sub = Math.max(0, Number(row.quantity || 0) * Number(row.unit_price || 0) - Number(row.discount || 0))
  const tax = (sub * Number(row.tax_rate || 0)) / 100
  return sub + tax
}

const formTotals = computed(() => {
  let subtotal = 0
  let tax = 0
  for (const row of form.value.details) {
    const sub = Math.max(0, Number(row.quantity || 0) * Number(row.unit_price || 0) - Number(row.discount || 0))
    const t = (sub * Number(row.tax_rate || 0)) / 100
    subtotal += sub
    tax += t
  }
  return { subtotal, tax, total: subtotal + tax }
})

const addDetailRow = () => {
  form.value.details.push({
    code: `LIQ-0${form.value.details.length + 1}`,
    description: '',
    quantity: 1,
    unit_price: 0,
    discount: 0,
    tax_rate: 0,
  })
}

const refreshNextSequential = async () => {
  if (!form.value.branch_id || !form.value.emission_point) return
  try {
    const res = await getNextPurchaseLiquidationSequential(form.value.branch_id, form.value.emission_point)
    nextSequentialPreview.value = res?.next_number || res?.sequential || ''
  } catch {
    nextSequentialPreview.value = ''
  }
}

const onBranchChange = () => {
  const firstEp = branchEmissionPoints.value[0]
  if (firstEp) form.value.emission_point = firstEp.serie
  refreshNextSequential()
}

const onProviderSelected = (val: string | number | null) => {
  const id = Number(val)
  const found = providersList.value.find((p) => p.id === id)
  if (!found) return
  form.value.provider_id = found.id
  form.value.provider_id_type = found.tipo_documento || '05'
  form.value.provider_id_number = found.num_document || ''
  form.value.provider_name = found.razon_social || ''
  form.value.provider_address = found.direccion || ''
  form.value.provider_email = found.email || ''
  form.value.provider_phone = found.telefono || ''
}

const openCreateForm = () => {
  form.value = createEmptyForm()
  selectedProviderId.value = ''
  currentView.value = 'form'
  onBranchChange()
}

const openDetailView = async (liq: PurchaseLiquidationItem) => {
  try {
    selectedLiquidation.value = await getPurchaseLiquidationById(liq.id)
    currentView.value = 'detail'
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo cargar el detalle.')
  }
}

const backToList = () => {
  currentView.value = 'list'
  selectedLiquidation.value = null
}

const submitLiquidation = async () => {
  if (!form.value.details.length) {
    toast.warning('Agregue al menos un ítem.')
    return
  }
  saving.value = true
  try {
    await createPurchaseLiquidation({
      ...form.value,
      details: form.value.details.map((d) => ({
        code: d.code,
        description: d.description,
        quantity: Number(d.quantity),
        unit_price: Number(d.unit_price),
        discount: Number(d.discount || 0),
        tax_rate: Number(d.tax_rate || 0),
      })),
    })
    toast.success('Liquidación de compra emitida correctamente.')
    currentView.value = 'list'
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al emitir la liquidación de compra.')
  } finally {
    saving.value = false
  }
}

const handleSendSri = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    const res = await sendPurchaseLiquidationSri(liq.id)
    if (res.success) toast.success(res.message || 'Liquidación autorizada en el SRI.')
    else toast.warning(res.message || 'Liquidación enviada; verifique mensajes SRI.')
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al enviar al SRI.')
  } finally {
    busyId.value = null
  }
}

const handleCheckSri = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    const res = await checkPurchaseLiquidationSri(liq.id)
    if (res.success) toast.success(res.message)
    else toast.warning(res.message)
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al consultar en el SRI.')
  } finally {
    busyId.value = null
  }
}

const handlePrintRide = async (liq: PurchaseLiquidationItem) => {
  try {
    const full = liq.details ? liq : await getPurchaseLiquidationById(liq.id)
    const companyId = full.company_id || getActiveCompanyId()
    const issuer = companyId ? await fetchRideIssuer(companyId) : {}
    printPurchaseLiquidationRide(full, issuer)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo generar el RIDE.')
  }
}

const handleDownloadXml = async (liq: PurchaseLiquidationItem) => {
  try {
    await downloadPurchaseLiquidationXml(liq.id, liq.access_key)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo descargar el XML.')
  }
}

const handleCancel = async (liq: PurchaseLiquidationItem) => {
  busyId.value = liq.id
  try {
    await cancelPurchaseLiquidation(liq.id)
    toast.success(`Liquidación ${liq.liquidation_number} anulada.`)
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo anular la liquidación.')
  } finally {
    busyId.value = null
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const companyId = getActiveCompanyId()
    const [liqs, provs, brs, eps] = await Promise.all([
      listPurchaseLiquidations(),
      getProviders(companyId || undefined),
      companyId ? getBranches(companyId) : Promise.resolve([]),
      getEmissionPoints(),
    ])
    liquidationsList.value = liqs || []
    providersList.value = provs || []
    branches.value = brs || []
    emissionPoints.value = eps || []
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al cargar liquidaciones de compra.')
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.liquidations-page {
  animation: crudFadeIn 0.2s ease-in-out;
}
</style>
