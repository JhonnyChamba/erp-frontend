<template>
  <div class="inline-flex items-center gap-2.5 select-none">
    <!-- Isotipo monograma "D" con flecha de crecimiento y nodos (Dusk Blue, Ebony, White) -->
    <svg
      :class="size === 'sm' ? 'w-8 h-8' : 'w-10 h-10'"
      class="shrink-0"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <!-- Cuerpo de la D (Dusk Blue / Blanco en modo oscuro) -->
      <path
        d="M8 8H21.5C30.6127 8 37 14.2 37 22C37 29.8 30.6127 36 21.5 36H8V8ZM14.5 14.2V29.8H21C26.3 29.8 30.2 26.5 30.2 22C30.2 17.5 26.3 14.2 21 14.2H14.5Z"
        class="fill-[#384766] dark:fill-white"
      />
      <!-- Segmento curvo Ebony -->
      <path
        d="M21.5 8C30.6127 8 37 14.2 37 22C37 25.5 35.7 28.8 33.4 31.3L28.7 26.6C29.6 25.3 30.2 23.7 30.2 22C30.2 17.5 26.3 14.2 21 14.2H19.5V8H21.5Z"
        fill="#60675D"
      />
      <!-- Flecha de crecimiento y nodos -->
      <path
        d="M6.5 30.5L16.5 21L22.5 25L35 12"
        class="stroke-[#60675D] dark:stroke-[#9DB0D4]"
        stroke-width="2.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M28.5 11.5H35.5V18.5"
        class="stroke-[#60675D] dark:stroke-[#9DB0D4]"
        stroke-width="2.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle
        cx="16.5"
        cy="21"
        r="2.7"
        fill="#384766"
        class="stroke-white dark:stroke-[#181e29]"
        stroke-width="1.2"
      />
      <circle cx="22.5" cy="25" r="2.7" class="fill-[#60675D] dark:fill-[#9DB0D4]" />
    </svg>

    <div class="flex flex-col leading-none">
      <span
        :class="[
          'font-extrabold tracking-tight text-[#384766] dark:text-white',
          size === 'sm' ? 'text-lg' : 'text-xl',
        ]"
      >
        Deskounta
      </span>
      <span class="text-[9px] font-semibold tracking-[0.16em] text-[#60675D] dark:text-[#B4BAB2] mt-0.5 uppercase">
        SISTEMA ERP EMPRESARIAL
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
