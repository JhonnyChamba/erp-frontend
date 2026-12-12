<script setup lang="ts">
import Modal from '@/components/ui/Modal.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Button from '@/components/ui/Button.vue'

export interface QuickCustomerFormState {
  tipo_documento: string
  num_document: string
  razon_social: string
  email: string
  telefono: string
  direccion: string
}

defineProps<{
  open: boolean
  loading: boolean
  form: QuickCustomerFormState
  docTypeOptions: Array<{ value: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save'): void
}>()
</script>

<template>
  <Modal
    :open="open"
    size="md"
    title="Nuevo Cliente Rápido"
    subtitle="Registro ágil para venta en mostrador"
    @close="emit('close')"
  >
    <form id="quickCustomerForm" class="space-y-4" @submit.prevent="emit('save')">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Tipo Documento" required>
          <Select v-model="form.tipo_documento" required>
            <option v-for="opt in docTypeOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </Select>
        </FormField>

        <FormField label="RUC / Cédula" required>
          <Input v-model="form.num_document" class="font-mono" placeholder="1720..." required />
        </FormField>

        <FormField label="Nombre / Razón Social" required class="sm:col-span-2">
          <Input v-model="form.razon_social" placeholder="Nombre completo o Empresa" required />
        </FormField>

        <FormField label="Teléfono">
          <Input v-model="form.telefono" class="font-mono" placeholder="099..." />
        </FormField>

        <FormField label="Correo Electrónico">
          <Input v-model="form.email" type="email" placeholder="cliente@correo.com" />
        </FormField>

        <FormField label="Dirección" class="sm:col-span-2">
          <Input v-model="form.direccion" placeholder="Dirección del cliente" />
        </FormField>
      </div>
    </form>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" @click="emit('close')">Cancelar</Button>
        <Button
          type="submit"
          form="quickCustomerForm"
          variant="primary"
          :loading="loading"
          :disabled="loading"
        >
          Guardar y Seleccionar
        </Button>
      </div>
    </template>
  </Modal>
</template>
