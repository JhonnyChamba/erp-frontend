<script setup lang="ts">
import { computed } from 'vue'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import type {
  InventoryAdjustmentForm,
  InventoryTransferForm,
  SelectOptionItem,
} from '../inventory.types'

const props = defineProps<{
  showTransferModal: boolean
  showAdjustmentModal: boolean
  saving: boolean
  transferForm: InventoryTransferForm
  adjustmentForm: InventoryAdjustmentForm
  itemOptions: SelectOptionItem[]
  warehouseOptions: SelectOptionItem[]
}>()

const itemSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.itemOptions.map((opt) => ({
    value: opt.value,
    label: opt.label,
    subtitle: opt.sublabel || undefined,
    avatarText: opt.label.slice(0, 2).toUpperCase(),
  })),
)

const warehouseSelectOptions = computed<SearchableSelectOption[]>(() =>
  props.warehouseOptions.map((opt) => ({ value: opt.value, label: opt.label })),
)

const adjustmentReasonOptions: SearchableSelectOption[] = [
  { value: 'COUNT_CORRECTION', label: 'Conteo Físico / Corrección de Inventario' },
  { value: 'OPENING', label: 'Carga de Stock Inicial' },
  { value: 'DAMAGED', label: 'Mercadería Dañada / Merma' },
  { value: 'EXPIRED', label: 'Producto Caducado / Vencido' },
  { value: 'INTERNAL_USE', label: 'Consumo Interno de la Empresa' },
  { value: 'OTHER', label: 'Otro Motivo' },
]

const emit = defineEmits<{
  (e: 'close-transfer'): void
  (e: 'save-transfer'): void
  (e: 'close-adjustment'): void
  (e: 'save-adjustment'): void
  (e: 'adjustment-product-change'): void
}>()
</script>

<template>
  <Card v-if="showTransferModal" padding="lg">
    <FormHeader
      badge="MOVIMIENTOS DE STOCK"
      title="Transferencia entre Bodegas"
      back-label="Volver"
      @back="emit('close-transfer')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-transfer')">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Artículo / Producto a Transferir" required class="md:col-span-2">
          <SearchableSelect
            :model-value="transferForm.product_id ?? ''"
            :options="itemSelectOptions"
            placeholder="-- Seleccionar producto a transferir --"
            search-placeholder="Buscar producto..."
            required
            @update:model-value="transferForm.product_id = $event ? Number($event) : null"
          />
        </FormField>

        <FormField label="Bodega de Origen (Sale stock)" required>
          <SearchableSelect
            :model-value="transferForm.from_warehouse_id ?? ''"
            :options="warehouseSelectOptions"
            :searchable="false"
            placeholder="-- Seleccionar bodega origen --"
            required
            @update:model-value="transferForm.from_warehouse_id = $event ? Number($event) : null"
          />
        </FormField>

        <FormField label="Bodega de Destino (Entra stock)" required>
          <SearchableSelect
            :model-value="transferForm.to_warehouse_id ?? ''"
            :options="warehouseSelectOptions"
            :searchable="false"
            placeholder="-- Seleccionar bodega destino --"
            required
            @update:model-value="transferForm.to_warehouse_id = $event ? Number($event) : null"
          />
        </FormField>

        <FormField label="Cantidad a Transferir" required>
          <Input
            v-model.number="transferForm.quantity"
            type="number"
            step="0.01"
            min="0.01"
            required
          />
        </FormField>

        <FormField label="Motivo / Observación de Transferencia">
          <Input
            v-model="transferForm.notes"
            placeholder="Ej: Reabastecimiento punto de venta norte"
          />
        </FormField>
      </div>

      <FormActions
        :saving="saving"
        submit-label="Procesar Transferencia"
        @cancel="emit('close-transfer')"
      />
    </form>
  </Card>

  <Card v-else-if="showAdjustmentModal" padding="lg">
    <FormHeader
      badge="AJUSTE DE INVENTARIO"
      title="Ajuste Físico de Existencias"
      back-label="Volver"
      @back="emit('close-adjustment')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-adjustment')">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Artículo / Producto a Ajustar" required class="md:col-span-2">
          <SearchableSelect
            :model-value="adjustmentForm.product_id ?? ''"
            :options="itemSelectOptions"
            placeholder="-- Seleccionar producto a ajustar --"
            search-placeholder="Buscar producto..."
            required
            @update:model-value="adjustmentForm.product_id = $event ? Number($event) : null; emit('adjustment-product-change')"
          />
        </FormField>

        <FormField label="Bodega donde se realiza el conteo" required>
          <SearchableSelect
            :model-value="adjustmentForm.warehouse_id ?? ''"
            :options="warehouseSelectOptions"
            :searchable="false"
            placeholder="-- Seleccionar bodega --"
            required
            @update:model-value="adjustmentForm.warehouse_id = $event ? Number($event) : null"
          />
        </FormField>

        <FormField label="Motivo del Ajuste" required>
          <SearchableSelect
            v-model="adjustmentForm.reason"
            :options="adjustmentReasonOptions"
            :searchable="false"
            required
          />
        </FormField>

        <FormField label="Nuevo Stock Físico Real" required>
          <Input
            v-model.number="adjustmentForm.new_stock"
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="0.00"
          />
        </FormField>

        <FormField label="Costo Unitario de Referencia ($)">
          <Input
            v-model.number="adjustmentForm.unit_cost"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
          />
        </FormField>
      </div>

      <FormActions
        :saving="saving"
        submit-label="Confirmar Ajuste de Stock"
        @cancel="emit('close-adjustment')"
      />
    </form>
  </Card>
</template>
