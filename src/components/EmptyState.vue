<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
    title?: string
    subtitle?: string
  }>(),
  {
    icon: 'solar:inbox-line-duotone',
    title: 'No hay registros',
    subtitle: 'No se encontraron resultados para los criterios actuales.',
  }
)
</script>

<template>
  <div class="empty-state">
    <div class="empty-state-icon">
      <iconify-icon :icon="icon" class="fs-2"></iconify-icon>
    </div>
    <h6 class="empty-state-title">{{ title }}</h6>
    <p v-if="subtitle" class="empty-state-subtitle">{{ subtitle }}</p>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2.5rem 1.25rem;
  gap: 0.45rem;
}

.empty-state-icon {
  width: 44px;
  height: 44px;
  border-radius: 0;
  background: transparent;
  border: 0;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.25rem;
}

.empty-state-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
}

.empty-state-subtitle {
  margin: 0;
  font-size: 0.825rem;
  color: var(--text-secondary);
  max-width: 420px;
}
</style>
