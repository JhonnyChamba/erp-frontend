<template>
  <Modal :open="open" :title="title" size="sm" @close="emit('cancel')">
    <p class="text-sm text-ds-text-secondary mb-0 leading-relaxed">
      {{ message }}
    </p>
    <template #footer>
      <Button variant="outline" :disabled="loading" @click="emit('cancel')">
        {{ cancelLabel }}
      </Button>
      <Button
        :variant="variant === 'danger' ? 'danger' : 'primary'"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </Button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import Modal from './Modal.vue'
import Button from './Button.vue'

interface Props {
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'primary'
  loading?: boolean
}

withDefaults(defineProps<Props>(), {
  title: 'Confirmar acción',
  confirmLabel: 'Confirmar',
  cancelLabel: 'Cancelar',
  variant: 'danger',
  loading: false,
})

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()
</script>
