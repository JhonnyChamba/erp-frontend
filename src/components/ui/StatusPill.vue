<template>
  <component
    :is="clickable ? 'button' : 'span'"
    :type="clickable ? 'button' : undefined"
    :class="[
      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors',
      variantClasses,
      clickable ? 'cursor-pointer hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-primary/40' : '',
    ]"
    @click="clickable ? emit('click') : undefined"
  >
    <span class="h-1.5 w-1.5 rounded-full bg-current shrink-0" />
    <slot>{{ resolvedLabel }}</slot>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type StatusType =
  | 'active'
  | 'inactive'
  | 'authorized'
  | 'pending'
  | 'in_process'
  | 'rejected'
  | 'error'

interface Props {
  status: string
  clickable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  clickable: false,
})

const emit = defineEmits<{
  (e: 'click'): void
}>()

const normalized = computed(() => String(props.status || '').trim().toUpperCase())

const resolvedLabel = computed(() => {
  switch (normalized.value) {
    case 'AUTHORIZED':
    case 'AUTORIZADA':
    case 'AUTORIZADO':
      return 'Autorizada'
    case 'IN_PROCESS':
    case 'PENDING':
    case 'PENDIENTE':
      return 'Pendiente'
    case 'REJECTED':
    case 'RECHAZADA':
    case 'RECHAZADO':
      return 'Rechazada'
    case 'NOT_AUTHORIZED':
    case 'NO_AUTORIZADA':
    case 'NO_AUTORIZADO':
      return 'No Autorizada'
    case 'RETURNED':
    case 'DEVUELTA':
    case 'DEVUELTO':
      return 'Devuelta'
    case 'NOT_SENT':
      return 'Sin Enviar'
    case 'COMMUNICATION_ERROR':
      return 'Error de comunicación'
    case 'ERROR':
      return 'Error'
    case 'ACTIVO':
    case 'ACTIVE':
    case 'TRUE':
      return 'Activo'
    case 'INACTIVO':
    case 'INACTIVE':
    case 'FALSE':
      return 'Inactivo'
    default:
      return props.status
  }
})

const variantClasses = computed(() => {
  switch (normalized.value) {
    case 'AUTHORIZED':
    case 'AUTORIZADA':
    case 'AUTORIZADO':
    case 'ACTIVO':
    case 'ACTIVE':
    case 'TRUE':
      return 'bg-ds-success-soft text-ds-success border-ds-success/25'
    case 'IN_PROCESS':
    case 'PENDING':
    case 'PENDIENTE':
      return 'bg-ds-warning-soft text-ds-warning border-ds-warning/25'
    case 'REJECTED':
    case 'RECHAZADA':
    case 'RECHAZADO':
    case 'NOT_AUTHORIZED':
    case 'NO_AUTORIZADA':
    case 'NO_AUTORIZADO':
    case 'RETURNED':
    case 'DEVUELTA':
    case 'DEVUELTO':
    case 'COMMUNICATION_ERROR':
    case 'ERROR':
    case 'INACTIVO':
    case 'INACTIVE':
    case 'FALSE':
      return 'bg-ds-danger-soft text-ds-danger border-ds-danger/25'
    default:
      return 'bg-ds-bg text-ds-text-secondary border-ds-border'
  }
})
</script>
