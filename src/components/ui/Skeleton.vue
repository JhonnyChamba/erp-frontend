<template>
  <div
    :class="[
      'animate-pulse rounded-md bg-ds-surface-hover',
      heightClass,
      widthClass,
    ]"
  />
</template>

<script setup lang="ts">
interface Props {
  heightClass?: string
  widthClass?: string
}

withDefaults(defineProps<Props>(), {
  heightClass: 'h-4',
  widthClass: 'w-full',
})
</script>
