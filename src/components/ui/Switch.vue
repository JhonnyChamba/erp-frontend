<template>
  <div class="flex items-center justify-between gap-3">
    <div v-if="label || description" class="min-w-0">
      <label
        :for="id"
        class="block text-sm font-medium text-ds-text cursor-pointer"
      >
        {{ label }}
      </label>
      <p v-if="description" class="text-xs text-ds-text-secondary mt-0.5 mb-0">
        {{ description }}
      </p>
    </div>
    <button
      :id="id"
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :disabled="disabled"
      :class="[
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-primary/40',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        modelValue
          ? 'bg-ds-primary border-ds-primary'
          : 'bg-ds-surface-hover border-ds-border-strong',
      ]"
      @click="toggle"
    >
      <span
        :class="[
          'inline-block h-3.5 w-3.5 rounded-full transition-transform',
          modelValue
            ? 'translate-x-[18px] bg-white'
            : 'translate-x-[2px] bg-ds-text-secondary',
        ]"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue?: boolean
  id?: string
  label?: string
  description?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const toggle = () => {
  if (props.disabled) return
  emit('update:modelValue', !props.modelValue)
}
</script>
