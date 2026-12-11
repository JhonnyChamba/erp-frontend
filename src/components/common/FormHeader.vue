<template>
  <div class="form-header pb-3 border-bottom border-secondary-subtle mb-3">
    <div class="d-flex flex-column align-items-start min-w-0">
      <div v-if="badge || $slots.badge" class="d-flex align-items-center gap-2">
        <slot name="badge">
          <span class="form-header-badge">
            {{ badge }}
          </span>
        </slot>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <h2 class="form-header-title">
          {{ title }}
        </h2>
        <span v-if="isReadOnly" class="badge-readonly">
          {{ readOnlyLabel }}
        </span>
      </div>

      <p v-if="subtitle" class="text-muted small mb-0 mt-1">
        {{ subtitle }}
      </p>
    </div>

    <div v-if="shouldShowBack || $slots.actions" class="d-flex align-items-center gap-2 form-header-actions">
      <slot name="actions" />
      <button
        v-if="shouldShowBack"
        type="button"
        class="btn btn-outline-secondary btn-back"
        @click="emit('back')"
      >
        <iconify-icon icon="solar:alt-arrow-left-line-duotone" class="fs-5"></iconify-icon>
        <span>{{ backLabel }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  title: string
  subtitle?: string
  badge?: string
  icon?: string
  isReadOnly?: boolean
  readOnlyLabel?: string
  backLabel?: string
  showBackInReadOnly?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  subtitle: undefined,
  badge: undefined,
  icon: undefined,
  isReadOnly: false,
  readOnlyLabel: 'Solo Lectura',
  backLabel: 'Volver',
  showBackInReadOnly: false,
})

const emit = defineEmits<{
  (e: 'back'): void
}>()

const shouldShowBack = computed(() => !props.isReadOnly || props.showBackInReadOnly)
</script>

<style scoped>
.form-header-badge {
  display: inline-flex;
  align-items: center;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.form-header-title {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-top: 6px;
  margin-bottom: 0;
}

@media (max-width: 768px) {
  .form-header-actions {
    width: 100%;
  }

  .form-header-actions :deep(.btn-back) {
    width: 100%;
  }
}
</style>
