<template>
  <select
    :id="id"
    :value="modelValue ?? ''"
    :disabled="disabled"
    :required="required"
    :class="[
      'w-full h-10 rounded-lg border bg-ds-input px-3 text-sm text-ds-text transition-colors',
      'focus:outline-none focus:ring-2 focus:ring-ds-primary/25 focus:border-ds-primary',
      'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-ds-surface-hover',
      error ? 'border-ds-danger' : 'border-ds-border',
    ]"
    @change="onChange"
  >
    <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
    <slot>
      <option
        v-for="opt in options"
        :key="String(opt.value)"
        :value="opt.value"
        :disabled="opt.disabled"
      >
        {{ opt.label }}
      </option>
    </slot>
  </select>
</template>

<script setup lang="ts">
export interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

interface Props {
  modelValue?: string | number | null
  id?: string
  options?: SelectOption[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string
}

withDefaults(defineProps<Props>(), {
  modelValue: '',
  options: () => [],
  disabled: false,
  required: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const onChange = (event: Event) => {
  const target = event.target as HTMLSelectElement
  emit('update:modelValue', target.value)
}
</script>
