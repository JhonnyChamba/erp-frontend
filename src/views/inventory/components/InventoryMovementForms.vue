<script setup lang="ts">
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import type {
  InventoryAdjustmentForm,
  InventoryTransferForm,
  SelectOptionItem,
} from '../inventory.types'

defineProps<{
  showTransferModal: boolean
  showAdjustmentModal: boolean
  saving: boolean
  transferForm: InventoryTransferForm
  adjustmentForm: InventoryAdjustmentForm
  itemOptions: SelectOptionItem[]
  warehouseOptions: SelectOptionItem[]
}>()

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
          <Select v-model="transferForm.product_id" required>
            <option :value="null" disabled>-- Seleccionar producto a transferir --</option>
            <option v-for="opt in itemOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }} {{ opt.sublabel ? `(${opt.sublabel})` : '' }}
            </option>
          </Select>
        </FormField>

        <FormField label="Bodega de Origen (Sale stock)" required>
          <Select v-model="transferForm.from_warehouse_id" required>
            <option :value="null" disabled>-- Seleccionar bodega origen --</option>
            <option v-for="opt in warehouseOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </Select>
        </FormField>

        <FormField label="Bodega de Destino (Entra stock)" required>
          <Select v-model="transferForm.to_warehouse_id" required>
            <option :value="null" disabled>-- Seleccionar bodega destino --</option>
            <option v-for="opt in warehouseOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </Select>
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
          <Select
            v-model="adjustmentForm.product_id"
            required
            @change="emit('adjustment-product-change')"
          >
            <option :value="null" disabled>-- Seleccionar producto a ajustar --</option>
            <option v-for="opt in itemOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }} {{ opt.sublabel ? `(${opt.sublabel})` : '' }}
            </option>
          </Select>
        </FormField>

        <FormField label="Bodega donde se realiza el conteo" required>
          <Select v-model="adjustmentForm.warehouse_id" required>
            <option :value="null" disabled>-- Seleccionar bodega --</option>
            <option v-for="opt in warehouseOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </Select>
        </FormField>

        <FormField label="Motivo del Ajuste" required>
          <Select v-model="adjustmentForm.reason" required>
            <option value="COUNT_CORRECTION">Conteo Físico / Corrección de Inventario</option>
            <option value="OPENING">Carga de Stock Inicial</option>
            <option value="DAMAGED">Mercadería Dañada / Merma</option>
            <option value="EXPIRED">Producto Caducado / Vencido</option>
            <option value="INTERNAL_USE">Consumo Interno de la Empresa</option>
            <option value="OTHER">Otro Motivo</option>
          </Select>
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
