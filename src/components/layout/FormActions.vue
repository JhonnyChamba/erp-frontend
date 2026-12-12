<template>
  <div class="flex flex-wrap items-center justify-end gap-3 pt-5 mt-6 border-t border-ds-border">
    <Button
      v-if="showCancel"
      type="button"
      variant="outline"
      :disabled="loading"
      @click="emit('cancel')"
    >
      {{ isReadOnly ? 'Volver' : cancelLabel }}
    </Button>
    <Button
      v-if="!isReadOnly"
      type="submit"
      variant="primary"
      :loading="loading"
      :disabled="disabled || loading"
    >
      {{ loading ? loadingLabel : submitLabel }}
    </Button>
    <slot />
  </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue'

interface Props {
  isReadOnly?: boolean
  loading?: boolean
  disabled?: boolean
  submitLabel?: string
  loadingLabel?: string
  cancelLabel?: string
  showCancel?: boolean
}

withDefaults(defineProps<Props>(), {
  isReadOnly: false,
  loading: false,
  disabled: false,
  submitLabel: 'Guardar',
  loadingLabel: 'Guardando...',
  cancelLabel: 'Cancelar',
  showCancel: true,
})

const emit = defineEmits<{
  (e: 'cancel'): void
}>()
</script>
