<template>
  <div class="space-y-3">
    <p class="text-sm font-semibold text-ds-text mb-0">
      Área de Carga y Configuración
    </p>

    <div
      class="relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer"
      :class="
        isDragging
          ? 'border-ds-primary bg-ds-primary-soft/60'
          : 'border-ds-primary/35 bg-ds-primary-soft/20 hover:border-ds-primary/60 hover:bg-ds-primary-soft/35'
      "
      @click="openFilePicker"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <input
        ref="fileInputRef"
        type="file"
        :accept="accept"
        class="hidden"
        @change="onInputChange"
      />

      <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ds-success-soft text-ds-success">
        <FileSpreadsheet class="h-7 w-7" />
      </div>

      <p class="text-sm font-semibold text-ds-text mb-1">
        Arrastra tu archivo aquí o haz clic para examinar
      </p>
      <p class="text-xs text-ds-text-secondary mb-4">
        Soporta formatos Excel (.xlsx) o CSV (hasta {{ maxSizeLabel }})
      </p>

      <div class="flex flex-wrap items-center justify-center gap-2.5" @click.stop>
        <Button type="button" variant="primary" size="sm" @click="openFilePicker">
          <UploadCloud class="h-4 w-4" />
          Seleccionar Archivo
        </Button>
        <Button type="button" variant="outline" size="sm" @click="emit('download-template')">
          <Download class="h-4 w-4" />
          Descargar Plantilla (.xlsx)
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Download, FileSpreadsheet, UploadCloud } from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'

const props = withDefaults(
  defineProps<{
    fileName?: string
    accept?: string
    maxSizeLabel?: string
  }>(),
  {
    fileName: '',
    accept: '.xlsx,.xls,.csv,.txt',
    maxSizeLabel: '2 MB',
  },
)

const emit = defineEmits<{
  (e: 'file-selected', file: File): void
  (e: 'download-template'): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)

const openFilePicker = () => {
  fileInputRef.value?.click()
}

const onInputChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('file-selected', file)
}

const onDrop = (event: DragEvent) => {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) emit('file-selected', file)
}

watch(
  () => props.fileName,
  (val) => {
    if (!val && fileInputRef.value) {
      fileInputRef.value.value = ''
    }
  },
)
</script>
