<template>
  <textarea
    :id="id"
    :value="modelValue ?? ''"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :maxlength="maxlength"
    :class="[
      'w-full rounded-lg border bg-ds-input px-3 py-2 text-sm text-ds-text placeholder:text-ds-text-muted transition-colors',
      'focus:outline-none focus:ring-2 focus:ring-ds-primary/25 focus:border-ds-primary',
      'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-ds-surface-hover',
      error ? 'border-ds-danger' : 'border-ds-border',
    ]"
    @input="onInput"
  />
</template>

<script setup lang="ts">
interface Props {
  modelValue?: string | null
  id?: string
  rows?: number
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  maxlength?: number | string
  error?: string
}

withDefaults(defineProps<Props>(), {
  modelValue: '',
  rows: 3,
  disabled: false,
  readonly: false,
  required: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const onInput = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
}
</script>
