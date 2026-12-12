<script setup lang="ts">
import Modal from '@/components/ui/Modal.vue'
import FormField from '@/components/ui/FormField.vue'
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Button from '@/components/ui/Button.vue'
import type { WorkOrder } from '@/services/technical-service.service'

defineProps<{
  open: boolean
  order: WorkOrder | null
  status: string
  notes: string
  saving: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'update:status', value: string): void
  (e: 'update:notes', value: string): void
  (e: 'save'): void
}>()
</script>

<template>
  <Modal
    :open="open"
    size="md"
    title="Actualizar Estado de la Orden"
    @close="emit('close')"
  >
    <div v-if="order" class="space-y-4">
      <div>
        <div class="mb-1 text-xs font-medium text-[var(--text-secondary)]">Orden de Trabajo</div>
        <div class="font-mono text-sm font-bold text-[var(--color-primary)]">
          {{ order.order_number }} - {{ order.customer_name }}
        </div>
      </div>

      <FormField label="Nuevo Estado" required>
        <Select
          :model-value="status"
          @update:model-value="emit('update:status', String($event))"
        >
          <option value="RECIBIDO">Recibido (En Espera)</option>
          <option value="EN_DIAGNOSTICO">En Diagnóstico</option>
          <option value="PRESUPUESTADO">Presupuestado</option>
          <option value="APROBADO">Aprobado por Cliente</option>
          <option value="EN_REPARACION">En Reparación</option>
          <option value="EN_ESPERA_REPUESTOS">En Espera de Repuestos</option>
          <option value="LISTO_ENTREGA">Listo para Entrega</option>
          <option value="ENTREGADO">Entregado al Cliente</option>
          <option value="CANCELADO">Cancelado / No Aceptado</option>
        </Select>
      </FormField>

      <FormField label="Notas / Observaciones del Cambio de Estado">
        <Textarea
          :model-value="notes"
          :rows="3"
          placeholder="Indique las novedades o detalles técnicos de este cambio de estado..."
          @update:model-value="emit('update:notes', String($event))"
        />
      </FormField>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" size="sm" @click="emit('close')">
          Cancelar
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          :loading="saving"
          :disabled="saving"
          @click="emit('save')"
        >
          Actualizar Estado
        </Button>
      </div>
    </template>
  </Modal>
</template>
