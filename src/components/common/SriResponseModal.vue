<script setup lang="ts">
import { computed } from 'vue'
import { toast } from '@/utils/toastr'
import { resolveSriErrorInfo, type SriErrorInfo } from '@/utils/sri-errors'

export interface SriDetailMessage {
  identificador?: string
  mensaje?: string
  informacionAdicional?: string
  tipo?: string
}

export interface SriResultPayload {
  id?: number
  success?: boolean
  status?: string
  sri_status?: string
  message?: string
  error?: string
  authorizationNumber?: string | null
  sri_authorization_number?: string | null
  authorizationDate?: string | Date | null
  sri_authorization_date?: string | Date | null
  sriMessages?: SriDetailMessage[]
  sri_messages?: SriDetailMessage[]
}

const props = defineProps<{
  modelValue: boolean
  documentType?: string
  documentNumber?: string
  accessKey?: string
  result?: SriResultPayload | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
}>()

const close = () => {
  emit('update:modelValue', false)
  emit('close')
}

const normalizedStatus = computed(() => {
  // El estado explícito manda sobre `success`: un comprobante EN PROCESO no es un comprobante autorizado.
  const s = props.result?.sri_status || props.result?.status
  if (s === 'AUTHORIZED') return 'AUTHORIZED'
  if (s === 'IN_PROCESS') return 'IN_PROCESS'
  if (s === 'NOT_AUTHORIZED') return 'NOT_AUTHORIZED'
  if (s === 'RETURNED') return 'RETURNED'
  if (s) return s
  if (props.result?.success === true) return 'AUTHORIZED'
  if (props.result?.error || props.result?.success === false) return 'RETURNED'
  return 'NOT_SENT'
})

// Solo el número que devolvió el SRI: la clave de acceso no es un número de autorización.
const authNumber = computed(() => {
  return props.result?.sri_authorization_number || props.result?.authorizationNumber || ''
})

const authDate = computed(() => {
  const d = props.result?.sri_authorization_date || props.result?.authorizationDate
  if (!d) return ''
  try {
    const parsed = new Date(d)
    return isNaN(parsed.getTime()) ? String(d) : parsed.toLocaleString('es-EC')
  } catch {
    return String(d)
  }
})

const messagesList = computed<SriDetailMessage[]>(() => {
  const list = props.result?.sri_messages || props.result?.sriMessages || []
  if (list.length > 0) return list
  if (props.result?.error) {
    return [{ mensaje: props.result.error, tipo: 'ERROR' }]
  }
  if (props.result?.message && normalizedStatus.value !== 'AUTHORIZED') {
    return [{ mensaje: props.result.message, tipo: 'ERROR' }]
  }
  return []
})

const copyToClipboard = (text: string, label: string) => {
  if (!text) return
  navigator.clipboard.writeText(text).then(() => {
    toast.info(`${label} copiado al portapapeles`, 'Copiado')
  }).catch(() => {
    toast.info(text, label)
  })
}

const getResolution = (msg: SriDetailMessage): SriErrorInfo | null => {
  return resolveSriErrorInfo(msg.identificador, `${msg.mensaje || ''} ${msg.informacionAdicional || ''}`)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-backdrop-custom keep-in-form app-modal-backdrop" @click.self="close">
      <div class="modal-card-custom modal-lg-custom sri-modal-card app-modal app-modal-lg">
      <!-- HEADER -->
      <div class="modal-header-custom d-flex justify-content-between align-items-center app-modal-header">
        <div class="d-flex align-items-center gap-2">
          <div
            class="rounded-circle p-2 d-flex align-items-center justify-content-center"
            :class="{
              'bg-success-subtle text-success border border-success-subtle': normalizedStatus === 'AUTHORIZED',
              'bg-danger-subtle text-danger border border-danger-subtle': normalizedStatus === 'RETURNED' || normalizedStatus === 'NOT_AUTHORIZED',
              'bg-warning-subtle text-warning border border-warning-subtle': normalizedStatus === 'IN_PROCESS',
              'bg-secondary-subtle text-secondary border border-secondary-subtle': normalizedStatus === 'NOT_SENT',
            }"
            style="width: 40px; height: 40px;"
          >
            <iconify-icon
              v-if="normalizedStatus === 'AUTHORIZED'"
              icon="solar:shield-check-bold"
              class="fs-5"
            ></iconify-icon>
            <iconify-icon
              v-else-if="normalizedStatus === 'IN_PROCESS'"
              icon="solar:refresh-circle-bold-duotone"
              class="fs-5"
            ></iconify-icon>
            <iconify-icon
              v-else
              icon="solar:danger-triangle-bold-duotone"
              class="fs-5"
            ></iconify-icon>
          </div>
          <div>
            <h5 class="text-white fw-bold mb-0">Respuesta del SRI - Comprobante Electrónico</h5>
            <small class="text-white-50">
              {{ documentType || 'Comprobante' }}
              <strong v-if="documentNumber" class="text-white ms-1">{{ documentNumber }}</strong>
            </small>
          </div>
        </div>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" @click="close"></button>
      </div>

      <!-- BODY -->
      <div class="modal-body-custom app-modal-body">
        <!-- ESTADO 1: AUTORIZADO -->
        <div v-if="normalizedStatus === 'AUTHORIZED'" class="p-3 rounded-3 mb-4" style="background: var(--color-success-bg); border: 1px solid var(--color-success-border);">
          <div class="d-flex align-items-center flex-wrap gap-2 mb-2">
            <span class="badge-success text-uppercase">
              <iconify-icon icon="solar:check-circle-bold" class="fs-4"></iconify-icon>
              AUTORIZADO
            </span>
            <span class="fw-semibold fs-3" style="color: var(--color-success);">Comprobante con validez tributaria ante el SRI</span>
          </div>
          <p class="fs-2 mb-0" style="color: var(--text-secondary);">
            El comprobante fue validado y autorizado satisfactoriamente por los servidores del SRI Ecuador. Toda la información ha sido guardada en la base de datos del sistema.
          </p>
        </div>

        <!-- ESTADO 2: DEVUELTO / ERROR / NO AUTORIZADO -->
        <div v-else-if="normalizedStatus === 'RETURNED' || normalizedStatus === 'NOT_AUTHORIZED'" class="p-3 rounded-3 mb-4" style="background: var(--color-danger-bg); border: 1px solid var(--color-danger-border);">
          <div class="d-flex align-items-center flex-wrap gap-2 mb-2">
            <span class="badge-danger text-uppercase">
              <iconify-icon icon="solar:close-circle-bold" class="fs-4"></iconify-icon>
              {{ normalizedStatus === 'NOT_AUTHORIZED' ? 'NO AUTORIZADO' : 'DEVUELTO POR EL SRI' }}
            </span>
            <span class="fw-semibold fs-3" style="color: var(--color-danger);">El SRI rechazó la emisión del comprobante</span>
          </div>
          <p class="fs-2 mb-0" style="color: var(--text-secondary);">
            El documento fue registrado en el sistema, pero el Servicio de Rentas Internas (SRI) reportó inconsistencias u observaciones que impiden su autorización inmediata. La información devuelta ha sido guardada en el comprobante.
          </p>
        </div>

        <!-- ESTADO 3: EN PROCESO -->
        <div v-else-if="normalizedStatus === 'IN_PROCESS'" class="p-3 rounded-3 mb-4" style="background: var(--color-warning-bg); border: 1px solid var(--color-warning-border);">
          <div class="d-flex align-items-center flex-wrap gap-2 mb-2">
            <span class="badge-warning text-uppercase">
              <iconify-icon icon="solar:clock-circle-bold" class="fs-4"></iconify-icon>
              EN PROCESO
            </span>
            <span class="fw-semibold fs-3" style="color: var(--color-warning);">Comprobante recibido por el WebService SRI</span>
          </div>
          <p class="fs-2 mb-0" style="color: var(--text-secondary);">
            El comprobante fue recibido correctamente en el SRI y se encuentra en la cola de procesamiento. Puedes consultar la autorización en unos instantes desde el listado.
          </p>
        </div>

        <!-- DETALLES DE AUTORIZACIÓN (SI EXISTEN) -->
        <div v-if="accessKey || authDate" class="modal-meta-grid mb-4">
          <div v-if="accessKey" class="modal-meta-item is-full">
            <label class="modal-meta-label">Clave de Acceso (49 dígitos)</label>
            <div class="d-flex align-items-center flex-wrap gap-2 mt-1">
              <code class="modal-meta-access-key p-2 rounded flex-grow-1" style="background: var(--bg-surface); border: 1px solid var(--border-subtle);">
                {{ accessKey }}
              </code>
              <button
                type="button"
                class="btn btn-outline-secondary btn-sm px-3 py-1 d-inline-flex align-items-center gap-1 rounded-pill"
                title="Copiar Clave de Acceso"
                @click="copyToClipboard(accessKey, 'Clave de Acceso')"
              >
                <iconify-icon icon="solar:copy-line-duotone" class="fs-4"></iconify-icon>
                <span>Copiar</span>
              </button>
            </div>
          </div>

          <div v-if="authDate" class="modal-meta-item is-full">
            <label class="modal-meta-label">Fecha de Autorización</label>
            <div class="modal-meta-value fw-bold d-flex align-items-center gap-1">
              <iconify-icon icon="solar:calendar-date-line-duotone" class="text-primary"></iconify-icon>
              <span>{{ authDate }}</span>
            </div>
          </div>
        </div>

        <!-- LISTA DE MENSAJES / ERRORES DEL SRI -->
        <div v-if="messagesList.length > 0">
          <h6 class="fw-bold mb-2 d-flex align-items-center gap-2" style="color: var(--text-primary);">
            <iconify-icon icon="solar:chat-round-line-line-duotone" class="text-primary fs-5"></iconify-icon>
            Mensajes devueltos por el SRI ({{ messagesList.length }})
          </h6>
          <div class="d-flex flex-column gap-2">
            <div
              v-for="(msg, idx) in messagesList"
              :key="idx"
              class="p-3 rounded-3"
              :style="msg.tipo === 'ADVERTENCIA'
                ? 'background: var(--color-warning-bg); border: 1px solid var(--color-warning-border);'
                : 'background: var(--color-danger-bg); border: 1px solid var(--color-danger-border);'"
            >
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span :class="msg.tipo === 'ADVERTENCIA' ? 'badge-warning' : 'badge-danger'">
                  {{ msg.tipo || 'ERROR' }} {{ msg.identificador ? `[Código ${msg.identificador}]` : '' }}
                </span>
              </div>
              <div class="fw-semibold fs-2" style="color: var(--text-primary);">
                {{ msg.mensaje || getResolution(msg)?.title || 'Error devuelto por el WebService SRI' }}
              </div>
              <div v-if="msg.informacionAdicional" class="fs-1 mt-1 font-monospace" style="color: var(--text-secondary);">
                Detalle adicional: {{ msg.informacionAdicional }}
              </div>

              <!-- GUÍA / SOLUCIÓN AMIGABLE DEL ERROR SRI -->
              <div v-if="getResolution(msg)" class="mt-2 p-2 rounded-2" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); color: var(--text-primary);">
                <div class="d-flex align-items-center gap-2 mb-1">
                  <iconify-icon icon="solar:lightbulb-bolt-bold-duotone" style="color: var(--color-warning);" class="fs-4"></iconify-icon>
                  <strong class="fs-2" style="color: var(--color-warning);">{{ getResolution(msg)?.title }}</strong>
                </div>
                <p class="fs-1 mb-1" style="color: var(--text-secondary);">
                  <strong>Causa:</strong> {{ getResolution(msg)?.cause }}
                </p>
                <div class="fs-1 d-flex align-items-start gap-1" style="color: var(--color-info);">
                  <iconify-icon icon="solar:wrench-bold-duotone" class="fs-4 flex-shrink-0 mt-1"></iconify-icon>
                  <span style="white-space: pre-line;"><strong>Solución recomendada:</strong> {{ getResolution(msg)?.solution }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- AVISO DE PERSISTENCIA -->
        <div class="p-2 rounded-2 d-flex align-items-center gap-2 mt-4 fs-2" style="background: var(--bg-app); border: 1px solid var(--border-subtle); color: var(--text-secondary);">
          <iconify-icon icon="solar:database-bold-duotone" class="text-info fs-4 flex-shrink-0"></iconify-icon>
          <span>
            Esta respuesta y todos los detalles del WebService SRI han quedado guardados automáticamente en el registro del comprobante.
          </span>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="modal-footer-custom d-flex justify-content-end p-3 border-top border-secondary-subtle app-modal-footer">
        <button type="button" class="btn btn-primary px-4 rounded-pill" @click="close">
          Aceptar y Cerrar
        </button>
      </div>
    </div>
  </div>
</Teleport>
</template>

<style scoped>
.sri-modal-card {
  max-width: 680px;
  width: 95%;
  max-height: 88vh;
  margin: auto;
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.modal-header-custom {
  flex-shrink: 0;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--border-subtle);
}

.modal-body-custom {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 1.25rem;
}

.modal-footer-custom {
  flex-shrink: 0;
  padding: 0.85rem 1.25rem;
  border-top: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
}

@media (max-width: 576px) {
  .sri-modal-card {
    width: 98%;
    max-height: 94vh;
  }
  .modal-body-custom {
    padding: 0.85rem;
  }
}
</style>

