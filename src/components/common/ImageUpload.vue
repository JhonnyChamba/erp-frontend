<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudUpload,
  Crop,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'
import { compressImageToWebP } from '@/utils/image-processor'
import ImageCropModal from './ImageCropModal.vue'

interface Props {
  modelValue?: string | null
  label?: string
  helpText?: string
  aspectRatio?: number
  cropShape?: 'round' | 'rect'
  maxSizeMB?: number
  enableCrop?: boolean
  enableCamera?: boolean
  uploadFn?: (file: File) => Promise<{ url: string } | string>
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  helpText: 'PNG, JPG o WEBP (se optimizará a WebP automáticamente)',
  aspectRatio: 1,
  cropShape: 'rect',
  maxSizeMB: 10,
  enableCrop: true,
  enableCamera: true,
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
  (e: 'change', val: string): void
  (e: 'file', file: File): void
  (e: 'remove'): void
}>()

const preview = ref<string | null>(props.modelValue || null)
const isDragging = ref(false)
const isUploading = ref(false)
const uploadProgress = ref(0)
const errorMsg = ref<string | null>(null)
const successMsg = ref<string | null>(null)

const isCropOpen = ref(false)
const rawImageForCrop = ref<string | null>(null)
const originalFile = ref<File | null>(null)

const fileInputRef = ref<HTMLInputElement | null>(null)
const cameraInputRef = ref<HTMLInputElement | null>(null)

watch(
  () => props.modelValue,
  (val) => {
    preview.value = val || null
  },
)

const handleFileSelected = async (file: File) => {
  errorMsg.value = null
  successMsg.value = null

  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
    errorMsg.value = 'Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP).'
    return
  }

  if (file.size > props.maxSizeMB * 1024 * 1024) {
    errorMsg.value = `La imagen supera el límite de ${props.maxSizeMB}MB.`
    return
  }

  originalFile.value = file

  if (props.enableCrop) {
    const reader = new FileReader()
    reader.onload = () => {
      rawImageForCrop.value = reader.result as string
      isCropOpen.value = true
    }
    reader.readAsDataURL(file)
  } else {
    try {
      const { file: compressed } = await compressImageToWebP(file)
      await processAndUpload(compressed)
    } catch {
      await processAndUpload(file)
    }
  }
}

const onInputFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void handleFileSelected(file)
}

const handleCropComplete = async (croppedBlob: Blob) => {
  isCropOpen.value = false

  try {
    const baseName = originalFile.value?.name.replace(/\.[^/.]+$/, '') || 'image'
    const fileFromBlob = new File([croppedBlob], `${baseName}.webp`, {
      type: 'image/webp',
    })

    const { file: compressed } = await compressImageToWebP(fileFromBlob)
    await processAndUpload(compressed)
  } catch (err) {
    console.error('Error al procesar recorte:', err)
    errorMsg.value = 'Error al procesar la imagen recortada.'
  }
}

const processAndUpload = async (fileToUpload: File) => {
  emit('file', fileToUpload)

  if (props.uploadFn) {
    try {
      isUploading.value = true
      uploadProgress.value = 25
      errorMsg.value = null

      const res = await props.uploadFn(fileToUpload)
      uploadProgress.value = 100

      const url = typeof res === 'string' ? res : res.url
      preview.value = url
      emit('update:modelValue', url)
      emit('change', url)
      successMsg.value = 'Imagen optimizada y cargada con éxito'
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string }
      console.error('Error al subir imagen:', err)
      errorMsg.value = apiErr?.response?.data?.message || apiErr?.message || 'Error al subir la imagen'
    } finally {
      isUploading.value = false
      setTimeout(() => {
        successMsg.value = null
      }, 3500)
    }
  } else {
    const localUrl = URL.createObjectURL(fileToUpload)
    preview.value = localUrl
    emit('update:modelValue', localUrl)
    emit('change', localUrl)
  }
}

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = true
}

const handleDragLeave = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = false
}

const handleDrop = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    const file = e.dataTransfer.files[0]
    if (file) void handleFileSelected(file)
  }
}

const handleRemove = () => {
  preview.value = null
  emit('update:modelValue', '')
  emit('change', '')
  emit('remove')
  errorMsg.value = null
  if (fileInputRef.value) fileInputRef.value.value = ''
  if (cameraInputRef.value) cameraInputRef.value.value = ''
}

const handleReCrop = () => {
  if (preview.value) {
    rawImageForCrop.value = preview.value
    isCropOpen.value = true
  }
}
</script>

<template>
  <div class="w-full space-y-2">
    <div v-if="label" class="flex items-center justify-between">
      <label class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {{ label }}
      </label>
      <span
        v-if="preview && !isUploading"
        class="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--color-success)]"
      >
        <CheckCircle2 class="h-3.5 w-3.5" />
        <span>Listo</span>
      </span>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      accept="image/png, image/jpeg, image/webp"
      class="hidden"
      @change="onInputFileChange"
    />

    <input
      ref="cameraInputRef"
      type="file"
      accept="image/*"
      capture="user"
      class="hidden"
      @change="onInputFileChange"
    />

    <div
      class="relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200"
      :class="[
        errorMsg
          ? 'border-[var(--color-danger)] bg-[var(--color-danger-bg)]'
          : preview && !isUploading
            ? 'border-solid border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            : isDragging
              ? 'scale-[1.01] border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/50',
      ]"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    >
      <div v-if="isUploading" class="px-4 py-6 text-center">
        <Loader2 class="mx-auto mb-2 h-8 w-8 animate-spin text-[var(--color-primary)]" />
        <h6 class="text-sm font-semibold text-[var(--text-primary)]">
          Optimizando y subiendo imagen...
        </h6>
        <p class="mt-1 text-xs text-[var(--text-secondary)]">
          Comprimiendo a WebP y transfiriendo al almacenamiento seguro
        </p>
        <div class="mx-auto mt-3 h-1.5 max-w-[200px] overflow-hidden rounded-full bg-[var(--bg-app)]">
          <div
            class="h-full bg-[var(--color-primary)] transition-all duration-300"
            :style="{ width: `${uploadProgress}%` }"
          />
        </div>
      </div>

      <div v-else-if="preview" class="flex flex-col items-center gap-4 p-4 sm:flex-row">
        <div
          class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-app)]"
          :class="cropShape === 'round' ? 'rounded-full' : 'rounded-xl'"
        >
          <img :src="preview" alt="Vista previa" class="h-full w-full object-cover" />
        </div>

        <div class="flex-1 text-center sm:text-left">
          <h6 class="text-sm font-semibold text-[var(--text-primary)]">Imagen lista</h6>
          <p class="mt-0.5 text-xs text-[var(--text-secondary)]">
            Formato WebP optimizado para máxima velocidad de carga
          </p>

          <div class="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Button type="button" variant="outline" size="sm" @click="fileInputRef?.click()">
              <RefreshCw class="h-3.5 w-3.5" />
              Cambiar
            </Button>

            <Button
              v-if="enableCrop"
              type="button"
              variant="outline"
              size="sm"
              @click="handleReCrop"
            >
              <Crop class="h-3.5 w-3.5" />
              Recortar
            </Button>

            <Button type="button" variant="danger" size="sm" @click="handleRemove">
              <Trash2 class="h-3.5 w-3.5" />
              Quitar
            </Button>
          </div>
        </div>
      </div>

      <div v-else class="p-6 text-center">
        <div
          class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
        >
          <CloudUpload class="h-6 w-6" />
        </div>

        <p class="text-sm font-medium text-[var(--text-primary)]">
          Arrastra tu imagen aquí, o
          <button
            type="button"
            class="ml-1 font-semibold text-[var(--color-primary)] hover:underline"
            @click="fileInputRef?.click()"
          >
            selecciona un archivo
          </button>
        </p>
        <p class="mt-1 text-xs text-[var(--text-secondary)]">{{ helpText }}</p>

        <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" size="sm" @click="fileInputRef?.click()">
            <ImageIcon class="h-3.5 w-3.5" />
            Explorar Archivos
          </Button>

          <Button
            v-if="enableCamera"
            type="button"
            variant="outline"
            size="sm"
            @click="cameraInputRef?.click()"
          >
            <Camera class="h-3.5 w-3.5" />
            Tomar Foto
          </Button>
        </div>
      </div>
    </div>

    <div
      v-if="errorMsg"
      class="flex items-center gap-2 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-2 text-xs text-[var(--color-danger)]"
    >
      <AlertTriangle class="h-4 w-4 shrink-0" />
      <span>{{ errorMsg }}</span>
    </div>

    <div
      v-if="successMsg"
      class="flex items-center gap-2 rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] px-3 py-2 text-xs text-[var(--color-success)]"
    >
      <CheckCircle2 class="h-4 w-4 shrink-0" />
      <span>{{ successMsg }}</span>
    </div>

    <ImageCropModal
      v-if="rawImageForCrop"
      :is-open="isCropOpen"
      :image-src="rawImageForCrop"
      :aspect-ratio="aspectRatio"
      :crop-shape="cropShape"
      :title="label ? `Recortar ${label}` : 'Ajustar Imagen'"
      @crop-complete="handleCropComplete"
      @cancel="isCropOpen = false"
    />
  </div>
</template>
