<template>
  <div class="relative flex items-center w-full">
    <span
      v-if="$slots.prefix"
      class="absolute left-3 flex items-center text-ds-text-secondary pointer-events-none"
    >
      <slot name="prefix" />
    </span>
    <input
      :id="id"
      :type="type"
      :value="modelValue ?? ''"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :maxlength="maxlength"
      :min="min"
      :max="max"
      :step="step"
      :inputmode="inputmode"
      :autocomplete="autocomplete"
      :class="[
        'w-full h-10 rounded-lg border bg-ds-input text-sm text-ds-text placeholder:text-ds-text-muted transition-colors',
        'focus:outline-none focus:ring-2 focus:ring-ds-primary/25 focus:border-ds-primary',
        'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-ds-surface-hover',
        error ? 'border-ds-danger focus:border-ds-danger focus:ring-ds-danger/25' : 'border-ds-border',
        $slots.prefix ? 'pl-9' : 'px-3',
        $slots.suffix ? 'pr-9' : '',
        mono ? 'font-mono' : '',
      ]"
      @input="onInput"
    />
    <span
      v-if="$slots.suffix"
      class="absolute right-2.5 flex items-center text-ds-text-secondary"
    >
      <slot name="suffix" />
    </span>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue?: string | number | null
  id?: string
  type?: string
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  error?: string
  maxlength?: number | string
  min?: number | string
  max?: number | string
  step?: number | string
  inputmode?: 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'search' | 'url'
  autocomplete?: string
  mono?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  type: 'text',
  disabled: false,
  readonly: false,
  required: false,
  mono: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const onInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>
