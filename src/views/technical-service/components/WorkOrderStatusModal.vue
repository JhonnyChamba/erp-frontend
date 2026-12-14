<script setup lang="ts">
import Modal from '@/components/ui/Modal.vue'
import FormField from '@/components/ui/FormField.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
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

const orderStatusOptions: SearchableSelectOption[] = [
  { value: 'RECIBIDO', label: 'Recibido (En Espera)' },
  { value: 'EN_DIAGNOSTICO', label: 'En Diagnóstico' },
  { value: 'PRESUPUESTADO', label: 'Presupuestado' },
  { value: 'APROBADO', label: 'Aprobado por Cliente' },
  { value: 'EN_REPARACION', label: 'En Reparación' },
  { value: 'EN_ESPERA_REPUESTOS', label: 'En Espera de Repuestos' },
  { value: 'LISTO_ENTREGA', label: 'Listo para Entrega' },
  { value: 'ENTREGADO', label: 'Entregado al Cliente' },
  { value: 'CANCELADO', label: 'Cancelado / No Aceptado' },
]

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
        <SearchableSelect
          :model-value="status"
          :options="orderStatusOptions"
          :searchable="false"
          @update:model-value="emit('update:status', String($event))"
        />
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
