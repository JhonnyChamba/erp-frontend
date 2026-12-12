<script setup lang="ts">
import { computed } from 'vue'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import { toastService } from '@/lib/services/toast'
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
  navigator.clipboard
    .writeText(text)
    .then(() => {
      toastService.info(`${label} copiado al portapapeles`, 'Copiado')
    })
    .catch(() => {
      toastService.info(text, label)
    })
}

const getResolution = (msg: SriDetailMessage): SriErrorInfo | null => {
  return resolveSriErrorInfo(
    msg.identificador,
    `${msg.mensaje || ''} ${msg.informacionAdicional || ''}`,
  )
}
</script>

<template>
  <Modal
    :open="modelValue"
    size="lg"
    title="Respuesta del SRI - Comprobante Electrónico"
    :subtitle="`${documentType || 'Comprobante'}${documentNumber ? ` • ${documentNumber}` : ''}`"
    @close="close"
  >
    <div class="space-y-4">
      <div
        v-if="normalizedStatus === 'AUTHORIZED'"
        class="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4"
      >
        <div class="mb-1.5 flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-success)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--color-success)]"
          >
            <CheckCircle2 class="h-3.5 w-3.5" />
            AUTORIZADO
          </span>
          <span class="text-sm font-semibold text-[var(--color-success)]">
            Comprobante con validez tributaria ante el SRI
          </span>
        </div>
        <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
          El comprobante fue validado y autorizado satisfactoriamente por los servidores del SRI Ecuador.
          Toda la información ha sido guardada en la base de datos del sistema.
        </p>
      </div>

      <div
        v-else-if="normalizedStatus === 'RETURNED' || normalizedStatus === 'NOT_AUTHORIZED'"
        class="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4"
      >
        <div class="mb-1.5 flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-danger)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--color-danger)]"
          >
            <XCircle class="h-3.5 w-3.5" />
            {{ normalizedStatus === 'NOT_AUTHORIZED' ? 'NO AUTORIZADO' : 'DEVUELTO POR EL SRI' }}
          </span>
          <span class="text-sm font-semibold text-[var(--color-danger)]">
            El SRI rechazó la emisión del comprobante
          </span>
        </div>
        <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
          El documento fue registrado en el sistema, pero el Servicio de Rentas Internas (SRI) reportó
          inconsistencias u observaciones que impiden su autorización inmediata.
        </p>
      </div>

      <div
        v-else-if="normalizedStatus === 'IN_PROCESS'"
        class="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4"
      >
        <div class="mb-1.5 flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-warning)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--color-warning)]"
          >
            <Clock class="h-3.5 w-3.5" />
            EN PROCESO
          </span>
          <span class="text-sm font-semibold text-[var(--color-warning)]">
            Comprobante recibido por el WebService SRI
          </span>
        </div>
        <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
          El comprobante fue recibido correctamente en el SRI y se encuentra en la cola de procesamiento.
          Puedes consultar la autorización en unos instantes desde el listado.
        </p>
      </div>

      <div
        v-else
        class="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-xs text-[var(--text-secondary)]"
      >
        <AlertTriangle class="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
        <span>Este comprobante aún no ha sido enviado al WebService del SRI.</span>
      </div>

      <div v-if="accessKey || authNumber || authDate" class="space-y-3">
        <div v-if="accessKey">
          <div class="mb-1 text-xs font-medium text-[var(--text-secondary)]">
            Clave de Acceso (49 dígitos)
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <code
              class="flex-1 break-all rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            >
              {{ accessKey }}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              @click="copyToClipboard(accessKey, 'Clave de Acceso')"
            >
              <Copy class="h-3.5 w-3.5" />
              Copiar
            </Button>
          </div>
        </div>

        <div v-if="authNumber">
          <div class="mb-1 text-xs font-medium text-[var(--text-secondary)]">
            Número de Autorización
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <code
              class="flex-1 break-all rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            >
              {{ authNumber }}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              @click="copyToClipboard(authNumber, 'Número de Autorización')"
            >
              <Copy class="h-3.5 w-3.5" />
              Copiar
            </Button>
          </div>
        </div>

        <div v-if="authDate">
          <div class="mb-1 text-xs font-medium text-[var(--text-secondary)]">
            Fecha de Autorización
          </div>
          <div class="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
            <Calendar class="h-4 w-4 text-[var(--color-primary)]" />
            <span>{{ authDate }}</span>
          </div>
        </div>
      </div>

      <div v-if="messagesList.length > 0" class="space-y-2.5">
        <h6 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
          <MessageSquare class="h-4 w-4 text-[var(--color-primary)]" />
          Mensajes devueltos por el SRI ({{ messagesList.length }})
        </h6>

        <div class="space-y-2">
          <div
            v-for="(msg, idx) in messagesList"
            :key="idx"
            class="rounded-xl border p-3"
            :class="
              msg.tipo === 'ADVERTENCIA'
                ? 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)]'
                : 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]'
            "
          >
            <div class="mb-1 flex items-center justify-between">
              <span
                class="inline-flex rounded px-2 py-0.5 text-[11px] font-semibold"
                :class="
                  msg.tipo === 'ADVERTENCIA'
                    ? 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]'
                    : 'bg-[var(--color-danger)]/15 text-[var(--color-danger)]'
                "
              >
                {{ msg.tipo || 'ERROR' }}
                {{ msg.identificador ? `[Código ${msg.identificador}]` : '' }}
              </span>
            </div>
            <div class="text-sm font-semibold text-[var(--text-primary)]">
              {{ msg.mensaje || getResolution(msg)?.title || 'Error devuelto por el WebService SRI' }}
            </div>
            <div
              v-if="msg.informacionAdicional"
              class="mt-1 font-mono text-xs text-[var(--text-secondary)]"
            >
              Detalle adicional: {{ msg.informacionAdicional }}
            </div>

            <div
              v-if="getResolution(msg)"
              class="mt-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs"
            >
              <div class="mb-1 flex items-center gap-1.5 font-semibold text-[var(--color-warning)]">
                <Lightbulb class="h-3.5 w-3.5" />
                <span>{{ getResolution(msg)?.title }}</span>
              </div>
              <p class="mb-1 text-[var(--text-secondary)]">
                <strong>Causa:</strong> {{ getResolution(msg)?.cause }}
              </p>
              <div class="flex items-start gap-1.5 text-[var(--color-primary)]">
                <Wrench class="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span class="whitespace-pre-line">
                  <strong>Solución recomendada:</strong> {{ getResolution(msg)?.solution }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        class="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-xs text-[var(--text-secondary)]"
      >
        <Database class="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
        <span>
          Esta respuesta y todos los detalles del WebService SRI han quedado guardados automáticamente en el registro del comprobante.
        </span>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <span
          v-if="normalizedStatus === 'AUTHORIZED'"
          class="mr-auto inline-flex items-center gap-1 text-xs text-[var(--color-success)]"
        >
          <ShieldCheck class="h-3.5 w-3.5" />
          Autorización verificada
        </span>
        <span
          v-else-if="normalizedStatus === 'IN_PROCESS'"
          class="mr-auto inline-flex items-center gap-1 text-xs text-[var(--color-warning)]"
        >
          <RefreshCw class="h-3.5 w-3.5" />
          Pendiente de confirmación
        </span>
        <Button type="button" variant="primary" @click="close">
          Aceptar y Cerrar
        </Button>
      </div>
    </template>
  </Modal>
</template>
