<template>
  <label
    :for="id"
    :class="[
      'inline-flex items-center gap-2.5 select-none',
      disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
    ]"
  >
    <input
      :id="id"
      type="checkbox"
      :checked="modelValue"
      :disabled="disabled"
      class="sr-only"
      @change="onChange"
    />
    <span
      :class="[
        'w-4 h-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors',
        modelValue
          ? 'bg-ds-primary border-ds-primary text-white'
          : 'bg-ds-surface border-ds-border-strong',
      ]"
    >
      <Check v-if="modelValue" class="w-3 h-3 stroke-[3]" />
    </span>
    <span v-if="label || $slots.default" class="text-sm text-ds-text">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<script setup lang="ts">
import { Check } from 'lucide-vue-next'

interface Props {
  modelValue?: boolean
  id?: string
  label?: string
  disabled?: boolean
}

withDefaults(defineProps<Props>(), {
  modelValue: false,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const onChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.checked)
}
</script>
