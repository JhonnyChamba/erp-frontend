<template>
  <div class="flex flex-col gap-1.5 w-full">
    <label
      v-if="label"
      :for="htmlFor"
      class="text-xs font-medium text-ds-text-secondary"
    >
      {{ label }}
      <span v-if="required" class="text-ds-danger ml-0.5">*</span>
    </label>
    <slot />
    <p v-if="error" class="text-xs text-ds-danger mb-0">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-ds-text-muted mb-0">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
interface Props {
  label?: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
}

withDefaults(defineProps<Props>(), {
  required: false,
})
</script>
