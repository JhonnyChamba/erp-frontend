<template>
  <router-view />
  <FullScreenLoader />
  <ToastContainer />
</template>

<script setup lang="ts">
import FullScreenLoader from '@/components/common/FullScreenLoader.vue'
import ToastContainer from '@/components/ui/ToastContainer.vue'
</script>