<template>
  <Modal :open="Boolean(appointment)" size="md" @close="emit('close')">
    <template #header>
      <div class="flex items-center gap-2.5">
        <Badge variant="primary" class="font-mono">{{ appointment?.order_number }}</Badge>
        <h3 class="text-base font-bold text-ds-text mb-0">Detalle de la Orden de Cita</h3>
      </div>
    </template>

    <div v-if="appointment" class="space-y-4">
      <div class="flex items-center justify-between rounded-xl border border-ds-border bg-ds-bg p-3.5">
        <div>
          <p class="text-[11px] font-semibold uppercase text-ds-text-muted mb-1">Estado operativo</p>
          <Badge :variant="statusVariant">{{ appointment.status }}</Badge>
        </div>
        <div class="text-right">
          <p class="text-[11px] font-semibold uppercase text-ds-text-muted mb-0.5">Total estimado</p>
          <p class="text-lg font-bold font-mono text-ds-text mb-0">
            {{ formatMoney(appointment.total_estimated) }}
          </p>
        </div>
      </div>

      <div class="divide-y divide-ds-border text-xs">
        <div class="py-2 flex justify-between gap-2">
          <span class="text-ds-text-secondary">Cliente:</span>
          <span class="font-semibold text-ds-text">{{ appointment.customer?.razon_social }}</span>
        </div>
        <div class="py-2 flex justify-between gap-2">
          <span class="text-ds-text-secondary">Cédula / RUC:</span>
          <span class="font-mono text-ds-text">{{ appointment.customer?.num_document }}</span>
        </div>
        <div class="py-2 flex justify-between gap-2">
          <span class="text-ds-text-secondary">Especialista:</span>
          <span class="font-semibold text-ds-primary">
            {{ appointment.employee?.first_name }} {{ appointment.employee?.last_name }}
          </span>
        </div>
        <div class="py-2 flex justify-between gap-2">
          <span class="text-ds-text-secondary">Horario:</span>
          <span class="font-semibold text-ds-text">
            {{ appointment.appointment_date }} | {{ formatTime(appointment.start_time) }} - {{ formatTime(appointment.end_time) }}
          </span>
        </div>
      </div>

      <div>
        <p class="text-xs font-bold text-ds-text mb-2">Servicios Programados</p>
        <div class="rounded-xl border border-ds-border divide-y divide-ds-border">
          <div
            v-for="item in appointment.items"
            :key="item.id"
            class="px-3 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <div>
              <p class="font-medium text-ds-text mb-0">{{ item.service_name }}</p>
              <p class="text-[11px] text-ds-text-muted mb-0">{{ item.duration_minutes }} min</p>
            </div>
            <span class="font-mono font-semibold text-ds-text">
              {{ formatMoney(item.total || item.price * 1.15) }}
            </span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 pt-3 border-t border-ds-border">
        <Button
          v-if="appointment.status === 'PROGRAMADA'"
          size="sm"
          class="flex-1"
          @click="emit('update-status', 'CONFIRMADA')"
        >
          Confirmar Asistencia
        </Button>

        <Button
          v-if="['PROGRAMADA', 'CONFIRMADA'].includes(appointment.status)"
          variant="secondary"
          size="sm"
          class="flex-1"
          @click="emit('update-status', 'EN_ATENCION')"
        >
          Iniciar Atención
        </Button>

        <Button
          v-if="appointment.status === 'EN_ATENCION'"
          size="sm"
          class="flex-1"
          @click="emit('update-status', 'FINALIZADA')"
        >
          Finalizar Servicio
        </Button>

        <Button
          v-if="['FINALIZADA', 'CONFIRMADA', 'EN_ATENCION'].includes(appointment.status)"
          variant="outline"
          size="sm"
          class="flex-1"
          @click="emit('bill', appointment)"
        >
          <Receipt class="h-3.5 w-3.5" />
          <span>Cobrar en Facturación</span>
        </Button>

        <Button
          v-if="appointment.status !== 'CANCELADA'"
          variant="danger"
          size="sm"
          @click="emit('update-status', 'CANCELADA')"
        >
          Cancelar Cita
        </Button>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Receipt } from 'lucide-vue-next'
import type { Appointment } from '@/services/appointments.service'
import { formatMoney } from '@/lib/services/formatters'
import Badge, { type BadgeVariant } from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Modal from '@/components/ui/Modal.vue'

interface Props {
  appointment: Appointment | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'update-status', status: string): void
  (e: 'bill', appointment: Appointment): void
}>()

const formatTime = (timeStr?: string) => (timeStr ? timeStr.substring(0, 5) : '')

const statusVariant = computed<BadgeVariant>(() => {
  switch (props.appointment?.status) {
    case 'PROGRAMADA':
      return 'info'
    case 'CONFIRMADA':
    case 'FINALIZADA':
      return 'primary'
    case 'EN_ATENCION':
      return 'warning'
    case 'FACTURADA':
      return 'success'
    case 'CANCELADA':
      return 'danger'
    default:
      return 'neutral'
  }
})
</script>
