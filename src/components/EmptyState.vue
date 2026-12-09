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
  width: 56px;
  height: 56px;
  border-radius: 9999px;
  background-color: var(--bg-app);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.35rem;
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
