<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, Crop, Loader2, RotateCw, ZoomIn, ZoomOut } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import { createCroppedImage, type CropArea } from '@/utils/image-processor'

interface Props {
  isOpen: boolean
  imageSrc: string
  aspectRatio?: number
  cropShape?: 'round' | 'rect'
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  aspectRatio: 1,
  cropShape: 'rect',
  title: 'Ajustar y Recortar Imagen',
})

const emit = defineEmits<{
  (e: 'crop-complete', blob: Blob, previewUrl: string): void
  (e: 'cancel'): void
}>()

const zoom = ref(1)
const rotation = ref(0)
const position = ref({ x: 0, y: 0 })
const isDragging = ref(false)
const dragStart = ref({ x: 0, y: 0 })
const isProcessing = ref(false)

const containerRef = ref<HTMLDivElement | null>(null)
const imageRef = ref<HTMLImageElement | null>(null)

watch(
  () => props.isOpen,
  (val) => {
    if (val) {
      zoom.value = 1
      rotation.value = 0
      position.value = { x: 0, y: 0 }
    }
  },
)

const handleMouseDown = (e: MouseEvent) => {
  e.preventDefault()
  isDragging.value = true
  dragStart.value = {
    x: e.clientX - position.value.x,
    y: e.clientY - position.value.y,
  }
}

const handleMouseMove = (e: MouseEvent) => {
  if (!isDragging.value) return
  position.value = {
    x: e.clientX - dragStart.value.x,
    y: e.clientY - dragStart.value.y,
  }
}

const handleMouseUp = () => {
  isDragging.value = false
}

const handleTouchStart = (e: TouchEvent) => {
  if (e.touches.length === 1) {
    const touch = e.touches[0]
    if (!touch) return
    isDragging.value = true
    dragStart.value = {
      x: touch.clientX - position.value.x,
      y: touch.clientY - position.value.y,
    }
  }
}

const handleTouchMove = (e: TouchEvent) => {
  if (!isDragging.value || e.touches.length !== 1) return
  const touch = e.touches[0]
  if (!touch) return
  position.value = {
    x: touch.clientX - dragStart.value.x,
    y: touch.clientY - dragStart.value.y,
  }
}

const handleWheel = (e: WheelEvent) => {
  e.preventDefault()
  const delta = e.deltaY > 0 ? -0.1 : 0.1
  zoom.value = Math.min(Math.max(1, zoom.value + delta), 3)
}

const handleRotate = () => {
  rotation.value = (rotation.value + 90) % 360
}

const handleApply = async () => {
  if (!imageRef.value || !containerRef.value) return

  try {
    isProcessing.value = true
    const img = imageRef.value
    const container = containerRef.value

    const containerRect = container.getBoundingClientRect()
    const cropSize = Math.min(containerRect.width, containerRect.height) * 0.82
    const cropWidth = cropSize
    const cropHeight = cropSize / props.aspectRatio

    const displayedWidth = img.width * zoom.value
    const displayedHeight = img.height * zoom.value

    const scaleX = img.naturalWidth / displayedWidth
    const scaleY = img.naturalHeight / displayedHeight

    const centerX = containerRect.width / 2
    const centerY = containerRect.height / 2

    const imgLeft = centerX + position.value.x - displayedWidth / 2
    const imgTop = centerY + position.value.y - displayedHeight / 2

    const cropLeft = centerX - cropWidth / 2
    const cropTop = centerY - cropHeight / 2

    const sourceX = Math.max(0, (cropLeft - imgLeft) * scaleX)
    const sourceY = Math.max(0, (cropTop - imgTop) * scaleY)
    const sourceWidth = Math.min(img.naturalWidth - sourceX, cropWidth * scaleX)
    const sourceHeight = Math.min(img.naturalHeight - sourceY, cropHeight * scaleY)

    const cropArea: CropArea = {
      x: Math.round(sourceX),
      y: Math.round(sourceY),
      width: Math.round(sourceWidth),
      height: Math.round(sourceHeight),
    }

    const croppedBlob = await createCroppedImage(
      props.imageSrc,
      cropArea,
      rotation.value,
      'image/webp',
      0.9,
    )

    const previewUrl = URL.createObjectURL(croppedBlob)
    emit('crop-complete', croppedBlob, previewUrl)
  } catch (err) {
    console.error('Error al aplicar recorte:', err)
  } finally {
    isProcessing.value = false
  }
}
</script>

<template>
  <Modal
    :open="isOpen"
    size="md"
    :title="title"
    subtitle="Arrastra y usa el zoom para centrar"
    @close="emit('cancel')"
  >
    <div class="space-y-3">
      <div
        ref="containerRef"
        class="relative flex h-[320px] w-full touch-none select-none items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]"
        @mousedown="handleMouseDown"
        @mousemove="handleMouseMove"
        @mouseup="handleMouseUp"
        @mouseleave="handleMouseUp"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleMouseUp"
        @wheel="handleWheel"
      >
        <img
          ref="imageRef"
          :src="imageSrc"
          alt="Recortar"
          class="pointer-events-none max-h-[85%] max-w-[85%] origin-center object-contain transition-transform duration-75 ease-out"
          :style="{
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
            cursor: isDragging ? 'grabbing' : 'grab',
          }"
          draggable="false"
        />

        <div
          class="pointer-events-none absolute z-[2] h-[250px] w-[250px] border-2 border-[var(--color-primary)] shadow-[0_0_0_9999px_var(--bg-backdrop)]"
          :class="cropShape === 'round' ? 'rounded-full' : 'rounded-xl'"
          :style="{ aspectRatio: String(aspectRatio) }"
        >
          <span class="absolute inset-y-0 left-1/2 w-px bg-[var(--border-strong)]" />
          <span class="absolute inset-x-0 top-1/2 h-px bg-[var(--border-strong)]" />
        </div>
      </div>

      <div
        class="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-4 py-2.5"
      >
        <div class="flex flex-1 items-center gap-2">
          <ZoomOut class="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            v-model.number="zoom"
            type="range"
            min="1"
            max="3"
            step="0.05"
            class="w-full accent-[var(--color-primary)]"
          />
          <ZoomIn class="h-4 w-4 text-[var(--text-secondary)]" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          title="Rotar 90 grados"
          @click="handleRotate"
        >
          <RotateCw class="h-3.5 w-3.5" />
          Rotar
        </Button>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" @click="emit('cancel')">
          Cancelar
        </Button>
        <Button type="button" variant="primary" :disabled="isProcessing" @click="handleApply">
          <Loader2 v-if="isProcessing" class="h-4 w-4 animate-spin" />
          <CheckCircle2 v-else class="h-4 w-4" />
          <span>{{ isProcessing ? 'Procesando...' : 'Aplicar Recorte' }}</span>
        </Button>
      </div>
    </template>
  </Modal>
</template>
