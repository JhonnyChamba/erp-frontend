<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, CheckCircle2, Play, XCircle } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { campeonatoService } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'

interface TransferApproval {
  id?: number
  role: string
  status: string
  comments?: string
  updatedAt?: string
}

interface TransferRecord {
  id: number
  status: string
  createdAt?: string
  reason?: string
  player?: { first_name?: string; last_name?: string; name?: string; lastName?: string }
  originTeam?: { team_name?: string; name?: string }
  origin_team?: { team_name?: string; name?: string }
  destinationTeam?: { team_name?: string; name?: string }
  destination_team?: { team_name?: string; name?: string }
  approvals?: TransferApproval[]
}

const props = defineProps<{
  isOpen: boolean
  transfer: TransferRecord | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated'): void
}>()

const actionLoading = ref(false)
const confirmExecuteOpen = ref(false)

const approvalsList = computed(() => props.transfer?.approvals || [])

const canExecuteTransfer = computed(() => {
  if (!props.transfer) return false
  if (['EXECUTED', 'REJECTED', 'CANCELLED'].includes(props.transfer.status)) return false
  const approvals = props.transfer.approvals || []
  return approvals.length === 0 || approvals.every((a) => a.status === 'APPROVED')
})

function canActOnApproval(app: TransferApproval): boolean {
  if (!props.transfer) return false
  if (['EXECUTED', 'REJECTED'].includes(props.transfer.status)) return false
  return app.status === 'PENDING'
}

function getRoleLabel(role: string): string {
  switch (role) {
    case 'ORIGIN_TEAM':
      return 'Club de Origen'
    case 'DESTINATION_TEAM':
      return 'Club de Destino'
    case 'ADMIN':
      return 'Administrador de Liga'
    default:
      return role
  }
}

function getStatusVariant(st: string): 'warning' | 'info' | 'danger' | 'success' | 'neutral' {
  switch (st) {
    case 'PENDING_APPROVAL':
    case 'PENDING':
      return 'warning'
    case 'APPROVED':
      return 'info'
    case 'REJECTED':
      return 'danger'
    case 'EXECUTED':
      return 'success'
    default:
      return 'neutral'
  }
}

function getStatusLabel(st: string): string {
  switch (st) {
    case 'PENDING_APPROVAL':
      return 'Pendiente de Aprobación'
    case 'APPROVED':
      return 'Aprobada'
    case 'REJECTED':
      return 'Rechazada'
    case 'EXECUTED':
      return 'Ejecutada'
    case 'CANCELLED':
      return 'Cancelada'
    default:
      return st
  }
}

function playerFullName(t: TransferRecord): string {
  const p = t.player
  if (!p) return 'Jugador'
  return `${p.first_name || p.name || ''} ${p.last_name || p.lastName || ''}`.trim() || 'Jugador'
}

function clubName(a?: { team_name?: string; name?: string }, b?: { team_name?: string; name?: string }): string {
  const team = a || b
  return team?.team_name || team?.name || 'Libre'
}

async function handleApproval(role: string, status: 'APPROVED' | 'REJECTED') {
  if (!props.transfer) return
  const reason = window.prompt(
    status === 'APPROVED'
      ? 'Comentarios u observaciones de visto bueno (Opcional):'
      : 'Indique el motivo obligatorio del rechazo:',
  )
  if (status === 'REJECTED' && (!reason || !reason.trim())) {
    toast.warning('Debe especificar un motivo para rechazar la solicitud.')
    return
  }
  actionLoading.value = true
  try {
    await campeonatoService.approveTransfer(props.transfer.id, {
      role,
      status,
      comments: reason?.trim() || undefined,
    })
    toast.success('Resolución registrada correctamente.')
    emit('updated')
  } catch (error: unknown) {
    const msg =
      (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al procesar la resolución.'
    toast.error(msg)
  } finally {
    actionLoading.value = false
  }
}

async function executeTransfer() {
  if (!props.transfer) return
  actionLoading.value = true
  try {
    await campeonatoService.executeTransfer(props.transfer.id)
    toast.success('Transferencia ejecutada con éxito.')
    confirmExecuteOpen.value = false
    emit('updated')
  } catch (error: unknown) {
    const msg =
      (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al ejecutar la transferencia.'
    toast.error(msg)
  } finally {
    actionLoading.value = false
  }
}
</script>

<template>
  <Modal :open="isOpen && Boolean(transfer)" title="Detalle de Transferencia" size="lg" @close="emit('close')">
    <div v-if="transfer" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-app p-4">
        <div>
          <h4 class="text-base font-bold text-text-primary">{{ playerFullName(transfer) }}</h4>
          <div class="mt-1 flex items-center gap-2 text-xs text-text-secondary">
            <span>{{ clubName(transfer.originTeam, transfer.origin_team) }}</span>
            <ArrowRight class="h-3.5 w-3.5 text-primary" />
            <span class="font-semibold text-text-primary">
              {{ clubName(transfer.destinationTeam, transfer.destination_team) }}
            </span>
          </div>
        </div>
        <Badge :variant="getStatusVariant(transfer.status)">
          {{ getStatusLabel(transfer.status) }}
        </Badge>
      </div>

      <div v-if="transfer.reason" class="rounded-lg border border-border-subtle bg-app p-3 text-xs text-text-secondary">
        <strong class="text-text-primary">Motivo / Observación:</strong> {{ transfer.reason }}
      </div>

      <div class="space-y-3">
        <h5 class="text-sm font-semibold text-text-primary">Flujo de Aprobaciones</h5>
        <div
          v-for="(app, idx) in approvalsList"
          :key="app.id || idx"
          class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-app p-3.5"
        >
          <div>
            <div class="text-sm font-medium text-text-primary">{{ getRoleLabel(app.role) }}</div>
            <p v-if="app.comments" class="text-xs text-text-secondary">{{ app.comments }}</p>
          </div>
          <div class="flex items-center gap-2">
            <Badge :variant="getStatusVariant(app.status)">{{ app.status }}</Badge>
            <template v-if="canActOnApproval(app)">
              <Button
                size="sm"
                :disabled="actionLoading"
                @click="handleApproval(app.role, 'APPROVED')"
              >
                <CheckCircle2 class="h-3.5 w-3.5" />
                <span>Aprobar</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                :disabled="actionLoading"
                @click="handleApproval(app.role, 'REJECTED')"
              >
                <XCircle class="h-3.5 w-3.5 text-danger" />
                <span>Rechazar</span>
              </Button>
            </template>
          </div>
        </div>
        <p v-if="approvalsList.length === 0" class="text-xs italic text-text-secondary">
          No hay aprobaciones pendientes registradas.
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-3">
        <Button variant="outline" @click="emit('close')">Cerrar</Button>
        <Button
          v-if="canExecuteTransfer"
          :disabled="actionLoading"
          @click="confirmExecuteOpen = true"
        >
          <Play class="h-4 w-4" />
          <span>Ejecutar Transferencia</span>
        </Button>
      </div>
    </template>
  </Modal>

  <ConfirmDialog
    :open="confirmExecuteOpen"
    title="Ejecutar transferencia"
    message="Esta acción cerrará la inscripción en el club origen, habilitará al jugador en el club destino y actualizará su ficha deportiva de forma irreversible."
    confirm-label="Ejecutar"
    :loading="actionLoading"
    @cancel="confirmExecuteOpen = false"
    @confirm="executeTransfer"
  />
</template>
