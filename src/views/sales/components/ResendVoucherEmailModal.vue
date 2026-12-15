<script setup lang="ts">
import { ref, watch } from 'vue'
import { Mail } from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Modal from '@/components/ui/Modal.vue'

const props = defineProps<{
  open: boolean
  loading: boolean
  documentLabel: string
  documentNumber: string
  initialEmail?: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'send', email: string): void
}>()

const email = ref('')

watch(
  () => [props.open, props.initialEmail],
  () => {
    if (props.open) {
      email.value = String(props.initialEmail || '').trim()
    }
  },
  { immediate: true },
)

function handleSubmit() {
  emit('send', email.value.trim())
}
</script>

<template>
  <Modal
    :open="open"
    :title="`Reenviar ${documentLabel}`"
    size="md"
    @close="emit('close')"
  >
    <form id="resendVoucherEmailForm" class="space-y-4" @submit.prevent="handleSubmit">
      <div class="rounded-lg border border-ds-border bg-ds-bg px-3.5 py-2.5 text-xs text-ds-text-secondary">
        Se enviará el comprobante <strong class="text-ds-text">{{ documentNumber }}</strong> con su RIDE (PDF) y XML autorizado.
      </div>

      <FormField label="Correo electrónico del destinatario" required>
        <Input
          v-model="email"
          type="email"
          placeholder="cliente@correo.com"
          required
        />
      </FormField>
    </form>

    <template #footer>
      <Button type="button" variant="outline" @click="emit('close')">
        Cancelar
      </Button>
      <Button
        type="submit"
        form="resendVoucherEmailForm"
        :loading="loading"
        :disabled="!email.trim()"
      >
        <Mail class="h-4 w-4" />
        <span>Enviar Comprobante</span>
      </Button>
    </template>
  </Modal>
</template>
