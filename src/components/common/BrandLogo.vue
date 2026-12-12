<template>
  <div class="inline-flex items-center gap-2.5 select-none">
    <svg
      :class="size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'"
      class="shrink-0"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" class="fill-ds-primary-soft" />
      <path
        d="M11 9H21.5C27.299 9 31 12.9 31 20C31 27.1 27.299 31 21.5 31H11V9Z"
        class="fill-ds-primary"
      />
      <path
        d="M11 9H20.5C24.5 9 27.5 11.4 28.8 15.5L17.5 22.5L11 19V9Z"
        class="fill-ds-primary-hover opacity-90"
      />
      <path
        d="M15.5 14.5H20.8C23.5 14.5 25.3 16.6 25.3 20C25.3 23.4 23.5 25.5 20.8 25.5H15.5V14.5Z"
        class="fill-ds-surface"
      />
    </svg>

    <div class="flex flex-col leading-none">
      <span
        :class="[
          'font-extrabold tracking-tight',
          size === 'sm' ? 'text-lg' : 'text-xl',
        ]"
      >
        <span class="text-ds-text">Desk</span><span class="text-ds-primary">ounta</span>
      </span>
      <span class="text-[10px] font-bold tracking-[0.16em] text-ds-text-secondary mt-0.5">
        ENTERPRISE ERP
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md'
  }>(),
  {
    size: 'md',
  },
)
</script>
