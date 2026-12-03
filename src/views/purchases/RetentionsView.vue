<template>
  <div class="crud-page retentions-page">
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
              SRI ECUADOR · COMPROBANTE 07
            </span>
          </div>
          <h3 class="crud-title">Comprobantes de Retención</h3>
          <p class="crud-subtitle">
            Emisión, firma electrónica XAdES-BES y autorización en el SRI de retenciones en la fuente (Renta, IVA e ISD).
          </p>
        </div>

        <div class="crud-header-actions">
          <button
            type="button"
            class="btn btn-primary d-flex align-items-center gap-1 rounded-pill px-3 fw-semibold shadow-sm"
            @click="openCreateForm()"
          >
            <iconify-icon icon="solar:add-circle-line-duotone" class="fs-4"></iconify-icon>
            <span>Nueva Retención (07)</span>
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
            <label class="form-label">Buscar Comprobante de Retención</label>
            <div class="input-group">
              <span class="input-group-text">
                <iconify-icon icon="solar:magnifer-line-duotone" class="fs-5"></iconify-icon>
              </span>
              <input
                v-model="searchQuery"
                type="text"
                class="form-control"
                placeholder="Buscar por número de retención, RUC/CI, proveedor o factura sustento..."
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
                <th scope="col" style="min-width: 170px;">No. Retención</th>
                <th scope="col" style="width: 140px;">Emisión / Período</th>
                <th scope="col" style="min-width: 220px;">Sujeto Retenido</th>
                <th scope="col" style="min-width: 170px;">Doc. Sustento</th>
                <th scope="col" class="text-end" style="width: 135px;">Total Retenido</th>
                <th scope="col" class="text-center" style="width: 135px;">Estado SRI</th>
                <th scope="col" class="text-end" style="min-width: 120px;">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading && filteredList.length === 0">
                <td colspan="7" class="text-center py-5 text-muted">
                  <div class="spinner-grow spinner-grow-sm text-primary mb-2" role="status"></div>
                  <p class="mb-0 fs-2">Cargando comprobantes de retención...</p>
                </td>
              </tr>
              <tr v-else-if="filteredList.length === 0">
                <td colspan="7" class="text-center py-5 text-muted">
                  <iconify-icon icon="solar:document-text-line-duotone" class="fs-8 text-secondary mb-2 d-block"></iconify-icon>
                  <p class="mb-1 fw-semibold text-body-emphasis">No hay comprobantes de retención registrados</p>
                  <p class="mb-0 fs-2 text-muted">Haz clic en "Nueva Retención (07)" para emitir un comprobante electrónico.</p>
                </td>
              </tr>
              <tr v-for="ret in filteredList" :key="ret.id">
                <td>
                  <span class="crud-chip font-monospace">{{ ret.retention_number }}</span>
                  <small v-if="ret.access_key" class="text-muted font-monospace d-block mt-1" style="font-size: 10px;">
                    {{ ret.access_key.slice(0, 18) }}...
                  </small>
                </td>
                <td>
                  <div class="text-body-emphasis">{{ ret.issue_date }}</div>
                  <small class="text-muted">Período: {{ ret.fiscal_period }}</small>
                </td>
                <td>
                  <div class="fw-semibold text-body-emphasis">{{ ret.subject_name }}</div>
                  <small class="text-muted font-monospace">{{ ret.subject_id_number }}</small>
                </td>
                <td>
                  <div class="font-monospace text-body-emphasis">{{ ret.support_doc_number }}</div>
                  <small class="text-muted">Fecha: {{ ret.support_doc_date }}</small>
                </td>
                <td class="text-end fw-bold font-monospace text-body-emphasis">
                  ${{ Number(ret.total_retained || 0).toFixed(2) }}
                </td>
                <td class="text-center">
                  <span v-if="ret.status === 'CANCELED'" class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">
                    ANULADA
                  </span>
                  <span v-else-if="ret.sri_status === 'AUTHORIZED'" class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                    AUTORIZADA
                  </span>
                  <span v-else-if="ret.sri_status === 'IN_PROCESS' || ret.sri_status === 'RECEIVED'" class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">
                    EN PROCESO
                  </span>
                  <span v-else-if="ret.sri_status === 'RETURNED' || ret.sri_status === 'NOT_AUTHORIZED' || ret.sri_status === 'REJECTED'" class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">
                    NO AUTORIZADA
                  </span>
                  <span v-else class="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1">
                    NO ENVIADA
                  </span>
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
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="openDetailView(ret)">
                          <iconify-icon icon="solar:eye-line-duotone" class="fs-5 text-info"></iconify-icon>
                          <span>Ver Detalle</span>
                        </a>
                      </li>
                      <li v-if="ret.status !== 'CANCELED' && ret.sri_status !== 'AUTHORIZED'">
                        <a
                          class="dropdown-item py-2 d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === ret.id }"
                          @click="handleSendSri(ret)"
                        >
                          <iconify-icon icon="solar:plain-line-duotone" class="fs-5 text-primary"></iconify-icon>
                          <span>Enviar y Autorizar SRI</span>
                        </a>
                      </li>
                      <li v-if="ret.status !== 'CANCELED' && (ret.sri_status === 'IN_PROCESS' || ret.sri_status === 'RECEIVED' || ret.sri_status === 'NOT_SENT')">
                        <a
                          class="dropdown-item py-2 d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === ret.id }"
                          @click="handleCheckSri(ret)"
                        >
                          <iconify-icon icon="solar:refresh-circle-line-duotone" class="fs-5 text-warning"></iconify-icon>
                          <span>Consultar Estado SRI</span>
                        </a>
                      </li>
                      <li>
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="handlePrintRide(ret)">
                          <iconify-icon icon="solar:printer-line-duotone" class="fs-5 text-success"></iconify-icon>
                          <span>Imprimir RIDE (A4)</span>
                        </a>
                      </li>
                      <li v-if="ret.sign_status === 'SIGNED'">
                        <a class="dropdown-item py-2 d-flex align-items-center gap-2" href="javascript:void(0)" @click="handleDownloadXml(ret)">
                          <iconify-icon icon="solar:code-file-line-duotone" class="fs-5 text-secondary"></iconify-icon>
                          <span>Descargar XML Firmado</span>
                        </a>
                      </li>
                      <li v-if="ret.status !== 'CANCELED'">
                        <hr class="dropdown-divider" />
                        <a
                          class="dropdown-item py-2 text-danger d-flex align-items-center gap-2"
                          href="javascript:void(0)"
                          :class="{ disabled: busyId === ret.id }"
                          @click="handleCancel(ret)"
                        >
                          <iconify-icon icon="solar:close-circle-line-duotone" class="fs-5 text-danger"></iconify-icon>
                          <span>Anular Retención</span>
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
    <!-- VISTA 2: FORMULARIO NUEVA RETENCIÓN                            -->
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
                COMPROBANTE 07 · RETENCIÓN
              </span>
            </div>
            <h3 class="crud-title mb-0">Emitir Nueva Retención</h3>
            <p class="crud-subtitle">
              Genera el comprobante de retención electrónica cumpliendo la ficha técnica SRI v1.0.0.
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

        <form @submit.prevent="submitRetention">
          <div class="form-page-body">
            <!-- SECCIÓN 1: COMPRA Y PUNTO DE EMISIÓN -->
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="text-primary fs-4">•</span>
              <h5 class="text-info fw-bold mb-0">1. Documento Sustento y Punto de Emisión</h5>
            </div>

            <div class="row g-4 mb-4">
              <div class="col-12 col-md-6">
                <label class="form-label fw-semibold">Vincular Factura de Compra (Opcional)</label>
                <AppSelect2
                  v-model="selectedPurchaseId"
                  :options="purchaseOptions"
                  placeholder="Buscar compra por factura o proveedor..."
                  search-placeholder="Buscar factura o proveedor..."
                  @update:model-value="onPurchaseSelected"
                />
                <small class="text-muted fs-1 d-block mt-1">
                  Al seleccionar una compra se autocompletan proveedor, documento sustento y bases imponibles sugeridas.
                </small>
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

              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Fecha de Emisión *</label>
                <input v-model="form.issue_date" type="date" class="form-control" required @change="syncFiscalPeriod" />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Período Fiscal (MM/AAAA) *</label>
                <input v-model="form.fiscal_period" type="text" class="form-control font-monospace" placeholder="11/2026" required />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">No. Documento Sustento *</label>
                <input v-model="form.support_doc_number" type="text" class="form-control font-monospace" placeholder="001-001-000000001" required />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Fecha Doc. Sustento *</label>
                <input v-model="form.support_doc_date" type="date" class="form-control" required />
              </div>
            </div>

            <!-- SECCIÓN 2: SUJETO RETENIDO -->
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="text-primary fs-4">•</span>
              <h5 class="text-info fw-bold mb-0">2. Datos del Sujeto Retenido</h5>
            </div>

            <div class="row g-4 mb-4">
              <div class="col-12 col-md-2">
                <label class="form-label fw-semibold">Tipo ID</label>
                <select v-model="form.subject_id_type" class="form-select">
                  <option value="04">RUC (04)</option>
                  <option value="05">Cédula (05)</option>
                  <option value="06">Pasaporte (06)</option>
                </select>
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Identificación *</label>
                <input v-model="form.subject_id_number" type="text" class="form-control font-monospace" required />
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-semibold">Razón Social / Nombre *</label>
                <input v-model="form.subject_name" type="text" class="form-control" required />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label fw-semibold">Correo Electrónico</label>
                <input v-model="form.subject_email" type="email" class="form-control" />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label fw-semibold">Dirección</label>
                <input v-model="form.subject_address" type="text" class="form-control" />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label fw-semibold">Observaciones</label>
                <input v-model="form.notes" type="text" class="form-control" placeholder="Opcional" />
              </div>
            </div>

            <!-- SECCIÓN 3: IMPUESTOS A RETENER -->
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div class="d-flex align-items-center gap-2">
                <span class="text-primary fs-4">•</span>
                <h5 class="text-info fw-bold mb-0">3. Detalle de Impuestos Retenidos</h5>
              </div>
              <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" @click="addDetailRow">
                <iconify-icon icon="solar:add-circle-line-duotone" class="me-1"></iconify-icon>
                Agregar Línea
              </button>
            </div>

            <div class="crud-table-card mb-4">
              <div class="table-responsive">
                <table class="crud-table app-table">
                  <thead>
                    <tr>
                      <th style="width: 140px;">Impuesto</th>
                      <th style="width: 260px;">Código Retención SRI</th>
                      <th>Descripción</th>
                      <th class="text-end" style="width: 130px;">Base Imponible</th>
                      <th class="text-end" style="width: 110px;">% Ret.</th>
                      <th class="text-end" style="width: 130px;">Valor Retenido</th>
                      <th class="text-center" style="width: 64px;"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in form.details" :key="idx">
                      <td>
                        <select v-model="row.tax_code" class="form-select form-select-sm" @change="onTaxCodeChange(row)">
                          <option value="1">1 - Renta</option>
                          <option value="2">2 - IVA</option>
                          <option value="6">6 - ISD</option>
                        </select>
                      </td>
                      <td>
                        <AppSelect2
                          v-model="row.retention_code"
                          :options="getRetentionCodeOptions(row.tax_code)"
                          placeholder="Código SRI..."
                          search-placeholder="Buscar código..."
                          @update:model-value="(val) => onRetentionCodeSelected(row, String(val || ''))"
                        />
                      </td>
                      <td>
                        <input v-model="row.description" type="text" class="form-control form-control-sm" placeholder="Concepto" required />
                      </td>
                      <td>
                        <input v-model.number="row.tax_base" type="number" step="0.01" min="0.01" class="form-control form-control-sm text-end font-monospace" required />
                      </td>
                      <td>
                        <input v-model.number="row.retention_percentage" type="number" step="0.01" min="0" max="100" class="form-control form-control-sm text-end font-monospace" required />
                      </td>
                      <td class="text-end fw-bold font-monospace text-body-emphasis">
                        ${{ ((Number(row.tax_base || 0) * Number(row.retention_percentage || 0)) / 100).toFixed(2) }}
                      </td>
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

            <!-- RESUMEN TOTAL -->
            <div class="row justify-content-end mb-4">
              <div class="col-12 col-md-4">
                <div class="p-3 rounded-3 bg-body-secondary border border-secondary-subtle d-flex justify-content-between align-items-center">
                  <span class="fw-bold text-body-emphasis">TOTAL RETENIDO:</span>
                  <span class="fw-bold fs-5 font-monospace text-primary">${{ formTotalRetained.toFixed(2) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-page-footer d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" @click="backToList">Cancelar</button>
            <button type="submit" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" :disabled="saving">
              <span v-if="saving" class="spinner-grow spinner-grow-sm me-2" role="status"></span>
              Emitir Retención
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ============================================================== -->
    <!-- VISTA 3: DETALLE DE RETENCIÓN                                  -->
    <!-- ============================================================== -->
    <div v-else-if="currentView === 'detail' && selectedRetention" class="form-page">
      <div class="form-page-card">
        <div class="form-page-header">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1 fs-2">
                DETALLE COMPROBANTE DE RETENCIÓN
              </span>
            </div>
            <h3 class="crud-title mb-0 font-monospace">{{ selectedRetention.retention_number }}</h3>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline-success rounded-pill px-3" @click="handlePrintRide(selectedRetention)">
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
              <div class="col-md-4"><span class="text-muted small d-block">Sujeto Retenido</span><strong>{{ selectedRetention.subject_name }}</strong></div>
              <div class="col-md-4"><span class="text-muted small d-block">RUC / CI</span><span class="font-monospace">{{ selectedRetention.subject_id_number }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Período Fiscal</span><span>{{ selectedRetention.fiscal_period }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Doc. Sustento</span><span class="font-monospace">{{ selectedRetention.support_doc_number }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Estado SRI</span><span>{{ selectedRetention.sri_status }}</span></div>
              <div class="col-md-4"><span class="text-muted small d-block">Total Retenido</span><strong class="font-monospace text-primary">${{ Number(selectedRetention.total_retained || 0).toFixed(2) }}</strong></div>
              <div class="col-12"><span class="text-muted small d-block">Clave de Acceso</span><span class="font-monospace">{{ selectedRetention.access_key || '—' }}</span></div>
            </div>
          </div>

          <div v-if="selectedRetention.sri_messages?.length" class="alert alert-warning mb-4">
            <strong>Mensajes del SRI:</strong>
            <ul class="mb-0 mt-1">
              <li v-for="(m, i) in selectedRetention.sri_messages" :key="i">
                [{{ m.identificador }}] {{ m.mensaje }} {{ m.informacionAdicional ? `(${m.informacionAdicional})` : '' }}
              </li>
            </ul>
          </div>

          <div class="crud-table-card">
            <div class="table-responsive">
              <table class="crud-table app-table">
                <thead>
                  <tr>
                    <th>Impuesto</th>
                    <th>Código SRI</th>
                    <th>Descripción</th>
                    <th class="text-end">Base Imponible</th>
                    <th class="text-end">%</th>
                    <th class="text-end">Valor Retenido</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="d in selectedRetention.details || []" :key="d.id">
                    <td>{{ d.tax_code === '1' ? 'Renta' : d.tax_code === '2' ? 'IVA' : 'ISD' }}</td>
                    <td class="font-monospace">{{ d.retention_code }}</td>
                    <td>{{ d.description }}</td>
                    <td class="text-end font-monospace">${{ Number(d.tax_base || 0).toFixed(2) }}</td>
                    <td class="text-end font-monospace">{{ Number(d.retention_percentage || 0).toFixed(2) }}%</td>
                    <td class="text-end fw-bold font-monospace">${{ Number(d.retained_value || 0).toFixed(2) }}</td>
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
import { useRoute, useRouter } from 'vue-router'
import AppSelect2 from '@/components/common/AppSelect2.vue'
import { toast } from '@/utils/toastr'
import { todayLocalISO } from '@/utils/local-date'
import { useAuthStore } from '@/stores/auth.store'
import { getBranches, type BranchItem } from '@/services/config.service'
import { getEmissionPoints, type EmissionPointItem } from '@/services/emission-points.service'
import { getPurchases, getPurchaseById, type PurchaseItem } from '@/services/purchases.service'
import { fetchRideIssuer, printRetentionRide } from '@/utils/sri-ride'
import {
  listRetentions,
  getRetentionById,
  createRetention,
  sendRetentionSri,
  checkRetentionSri,
  cancelRetention,
  downloadRetentionXml,
  getNextRetentionSequential,
  type RetentionItem,
} from '@/services/retentions.service'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const currentView = ref<'list' | 'form' | 'detail'>('list')
const loading = ref(false)
const saving = ref(false)
const busyId = ref<number | null>(null)

const retentionsList = ref<RetentionItem[]>([])
const purchasesList = ref<PurchaseItem[]>([])
const branches = ref<BranchItem[]>([])
const emissionPoints = ref<EmissionPointItem[]>([])
const selectedRetention = ref<RetentionItem | null>(null)

const searchQuery = ref('')
const statusFilter = ref('')
const selectedPurchaseId = ref<string | number>('')
const nextSequentialPreview = ref('')

const statusFilterOptions = [
  { value: '', label: 'Todos los estados SRI' },
  { value: 'AUTHORIZED', label: 'Autorizadas SRI' },
  { value: 'NOT_SENT', label: 'No Enviadas' },
  { value: 'IN_PROCESS', label: 'En Proceso SRI' },
  { value: 'NOT_AUTHORIZED', label: 'No Autorizadas / Error' },
  { value: 'CANCELED', label: 'Anuladas' },
]

const SRI_RETENTION_CODES: Record<string, Array<{ code: string; label: string; pct: number }>> = {
  '1': [
    { code: '312', label: '312 - Transferencia bienes muebles (1.75%)', pct: 1.75 },
    { code: '303', label: '303 - Honorarios profesionales (10%)', pct: 10 },
    { code: '304', label: '304 - Servicios predomina intelecto (8%)', pct: 8 },
    { code: '307', label: '307 - Servicios predomina mano de obra (2%)', pct: 2 },
    { code: '308', label: '308 - Servicios entre sociedades (2%)', pct: 2 },
    { code: '309', label: '309 - Servicios publicidad y comunicación (1.75%)', pct: 1.75 },
    { code: '310', label: '310 - Transporte privado/público (1%)', pct: 1 },
    { code: '319', label: '319 - Arrendamiento mercantil (1.75%)', pct: 1.75 },
    { code: '320', label: '320 - Arrendamiento bienes inmuebles (8%)', pct: 8 },
    { code: '322', label: '322 - Seguros y reaseguros (1.75%)', pct: 1.75 },
    { code: '332', label: '332 - Otras compras de bienes y servicios no sujetas (0%)', pct: 0 },
    { code: '343', label: '343 - Otras retenciones aplicables el 1% (1%)', pct: 1 },
    { code: '3440', label: '3440 - Otras retenciones aplicables el 2.75% (2.75%)', pct: 2.75 },
  ],
  '2': [
    { code: '721', label: '721 - Retención IVA 10%', pct: 10 },
    { code: '723', label: '723 - Retención IVA 20%', pct: 20 },
    { code: '725', label: '725 - Retención IVA 30%', pct: 30 },
    { code: '727', label: '727 - Retención IVA 50%', pct: 50 },
    { code: '729', label: '729 - Retención IVA 70%', pct: 70 },
    { code: '731', label: '731 - Retención IVA 100%', pct: 100 },
  ],
  '6': [
    { code: '4580', label: '4580 - Impuesto a la Salida de Divisas (5%)', pct: 5 },
  ],
}

const getDefaultFiscalPeriod = (isoDate: string) => {
  const parts = (isoDate || todayLocalISO()).split('-')
  return parts.length >= 2 ? `${parts[1]}/${parts[0]}` : ''
}

const createEmptyForm = () => {
  const today = todayLocalISO()
  return {
    purchase_id: undefined as number | undefined,
    branch_id: branches.value[0]?.id || undefined,
    emission_point: '001',
    issue_date: today,
    fiscal_period: getDefaultFiscalPeriod(today),
    subject_id_type: '04',
    subject_id_number: '',
    subject_name: '',
    subject_address: '',
    subject_email: '',
    subject_phone: '',
    support_doc_type: '01',
    support_doc_number: '',
    support_doc_date: today,
    notes: '',
    details: [
      {
        tax_code: '1' as '1' | '2' | '6',
        retention_code: '312',
        description: 'Transferencia bienes muebles',
        tax_base: 0,
        retention_percentage: 1.75,
      },
    ],
  }
}

const form = ref(createEmptyForm())

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return retentionsList.value.filter((r) => {
    if (statusFilter.value === 'CANCELED' && r.status !== 'CANCELED') return false
    if (statusFilter.value && statusFilter.value !== 'CANCELED' && r.sri_status !== statusFilter.value) return false
    if (!q) return true
    return (
      r.retention_number.toLowerCase().includes(q) ||
      r.subject_name.toLowerCase().includes(q) ||
      r.subject_id_number.toLowerCase().includes(q) ||
      r.support_doc_number.toLowerCase().includes(q)
    )
  })
})

const purchaseOptions = computed(() =>
  purchasesList.value
    .filter((p) => p.status === 'COMPLETED')
    .map((p) => ({
      value: p.id,
      label: `${p.invoice_number} - ${p.provider_name} ($${Number(p.total || 0).toFixed(2)})`,
    }))
)

const branchEmissionPoints = computed(() => {
  const filtered = emissionPoints.value.filter((ep) => !form.value.branch_id || ep.branch?.id === form.value.branch_id)
  return filtered.length > 0 ? filtered : emissionPoints.value
})

const formTotalRetained = computed(() =>
  form.value.details.reduce((sum, d) => sum + (Number(d.tax_base || 0) * Number(d.retention_percentage || 0)) / 100, 0)
)

const getRetentionCodeOptions = (taxCode: string) =>
  (SRI_RETENTION_CODES[taxCode] || []).map((c) => ({ value: c.code, label: c.label }))

const onTaxCodeChange = (row: any) => {
  const first = (SRI_RETENTION_CODES[row.tax_code] || [])[0]
  if (first) {
    row.retention_code = first.code
    row.retention_percentage = first.pct
    row.description = first.label.replace(/^\d+\s-\s/, '').replace(/\s*\([^)]*\)$/, '')
  }
}

const onRetentionCodeSelected = (row: any, code: string) => {
  const match = (SRI_RETENTION_CODES[row.tax_code] || []).find((c) => c.code === code)
  if (match) {
    row.retention_percentage = match.pct
    row.description = match.label.replace(/^\d+\s-\s/, '').replace(/\s*\([^)]*\)$/, '')
  }
}

const syncFiscalPeriod = () => {
  form.value.fiscal_period = getDefaultFiscalPeriod(form.value.issue_date)
}

const addDetailRow = () => {
  form.value.details.push({
    tax_code: '2',
    retention_code: '725',
    description: 'Retención IVA 30%',
    tax_base: 0,
    retention_percentage: 30,
  })
}

const refreshNextSequential = async () => {
  if (!form.value.branch_id || !form.value.emission_point) return
  try {
    const res = await getNextRetentionSequential(form.value.branch_id, form.value.emission_point)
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

const applyPurchaseToForm = (p: PurchaseItem) => {
  form.value.purchase_id = p.id
  form.value.subject_id_type = p.provider_id_type || '04'
  form.value.subject_id_number = p.provider_id_number || ''
  form.value.subject_name = p.provider_name || ''
  form.value.subject_address = p.provider_address || ''
  form.value.subject_email = p.provider_email || ''
  form.value.subject_phone = p.provider_phone || ''
  form.value.support_doc_type = '01'
  form.value.support_doc_number = p.invoice_number || `${p.establishment}-${p.emission_point}-${p.sequential}`
  form.value.support_doc_date = (p.issue_date || todayLocalISO()).slice(0, 10)
  if (p.branch_id) form.value.branch_id = p.branch_id

  const baseRenta = Number((Number(p.subtotal_zero_tax || 0) + Number(p.subtotal_taxed || 0)).toFixed(2))
  const baseIva = Number(Number(p.tax_value || 0).toFixed(2))
  const rows: typeof form.value.details = [
    {
      tax_code: '1',
      retention_code: '312',
      description: 'Transferencia bienes muebles',
      tax_base: baseRenta > 0 ? baseRenta : Number(p.total || 0),
      retention_percentage: 1.75,
    },
  ]
  if (baseIva > 0) {
    rows.push({
      tax_code: '2',
      retention_code: '725',
      description: 'Retención IVA 30%',
      tax_base: baseIva,
      retention_percentage: 30,
    })
  }
  form.value.details = rows
}

const onPurchaseSelected = (val: string | number | null) => {
  const id = Number(val)
  const found = purchasesList.value.find((p) => p.id === id)
  if (found) applyPurchaseToForm(found)
}

const openCreateForm = async (purchaseId?: number) => {
  form.value = createEmptyForm()
  selectedPurchaseId.value = ''
  currentView.value = 'form'
  onBranchChange()
  if (purchaseId) {
    selectedPurchaseId.value = purchaseId
    const found = purchasesList.value.find((p) => p.id === purchaseId)
    if (found) {
      applyPurchaseToForm(found)
    } else {
      try {
        const p = await getPurchaseById(purchaseId)
        applyPurchaseToForm(p)
      } catch {
        toast.warning('No se pudo cargar la compra seleccionada.')
      }
    }
  }
}

const openDetailView = async (ret: RetentionItem) => {
  try {
    selectedRetention.value = await getRetentionById(ret.id)
    currentView.value = 'detail'
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo cargar el detalle de la retención.')
  }
}

const backToList = () => {
  currentView.value = 'list'
  selectedRetention.value = null
  if (route.query.purchaseId) {
    router.replace({ path: '/compras/retenciones' })
  }
}

const submitRetention = async () => {
  if (!form.value.details.length) {
    toast.warning('Agregue al menos una línea de retención.')
    return
  }
  saving.value = true
  try {
    await createRetention({
      ...form.value,
      details: form.value.details.map((d) => ({
        tax_code: d.tax_code,
        retention_code: d.retention_code,
        description: d.description,
        tax_base: Number(d.tax_base),
        retention_percentage: Number(d.retention_percentage),
      })),
    })
    toast.success('Comprobante de retención emitido correctamente.')
    currentView.value = 'list'
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al emitir la retención.')
  } finally {
    saving.value = false
  }
}

const handleSendSri = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    const res = await sendRetentionSri(ret.id)
    if (res.success) {
      toast.success(res.message || 'Retención autorizada en el SRI.')
    } else {
      toast.warning(res.message || 'Retención enviada; verifique mensajes SRI.')
    }
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al enviar al SRI.')
  } finally {
    busyId.value = null
  }
}

const handleCheckSri = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    const res = await checkRetentionSri(ret.id)
    if (res.success) toast.success(res.message)
    else toast.warning(res.message)
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al consultar en el SRI.')
  } finally {
    busyId.value = null
  }
}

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

const handlePrintRide = async (ret: RetentionItem) => {
  try {
    const full = ret.details ? ret : await getRetentionById(ret.id)
    const companyId = full.company_id || getActiveCompanyId()
    const issuer = companyId ? await fetchRideIssuer(companyId) : {}
    printRetentionRide(full, issuer)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo generar el RIDE.')
  }
}

const handleDownloadXml = async (ret: RetentionItem) => {
  try {
    await downloadRetentionXml(ret.id, ret.access_key)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo descargar el XML.')
  }
}

const handleCancel = async (ret: RetentionItem) => {
  busyId.value = ret.id
  try {
    await cancelRetention(ret.id)
    toast.success(`Retención ${ret.retention_number} anulada.`)
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se pudo anular la retención.')
  } finally {
    busyId.value = null
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const companyId = getActiveCompanyId()
    const [rets, pur, brs, eps] = await Promise.all([
      listRetentions(),
      getPurchases(companyId || undefined),
      companyId ? getBranches(companyId) : Promise.resolve([]),
      getEmissionPoints(),
    ])
    retentionsList.value = rets || []
    purchasesList.value = pur || []
    branches.value = brs || []
    emissionPoints.value = eps || []
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al cargar retenciones.')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadData()
  const qPurchaseId = Number(route.query.purchaseId)
  if (qPurchaseId > 0) {
    await openCreateForm(qPurchaseId)
  }
})
</script>

<style scoped>
.retentions-page {
  animation: crudFadeIn 0.2s ease-in-out;
}
</style>
