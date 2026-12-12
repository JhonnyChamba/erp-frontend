<template>
  <div class="inline-block relative">
    <button
      ref="triggerRef"
      type="button"
      class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ds-border bg-transparent text-ds-text-secondary hover:bg-ds-bg hover:text-ds-text cursor-pointer transition-colors"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      aria-label="Acciones"
      @click.stop="toggle"
    >
      <MoreVertical class="h-4 w-4" />
    </button>

    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="menuRef"
        role="menu"
        :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
        class="fixed z-[9999] min-w-[180px] rounded-xl border border-ds-border bg-ds-surface p-1.5 shadow-lg"
      >
        <template v-for="(item, index) in visibleItems" :key="index">
          <div
            v-if="item.divider"
            class="my-1 h-px bg-ds-border"
            role="separator"
          />
          <button
            v-else
            type="button"
            role="menuitem"
            :disabled="item.disabled"
            :class="[
              'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              item.danger
                ? 'text-ds-danger hover:bg-ds-danger-soft'
                : 'text-ds-text hover:bg-ds-surface-hover',
            ]"
            @click="onSelect(item)"
          >
            <component
              :is="item.icon"
              v-if="item.icon"
              :class="[
                'h-4 w-4 shrink-0',
                item.danger ? 'text-ds-danger' : 'text-ds-text-secondary',
              ]"
            />
            <span class="truncate">{{ item.label }}</span>
          </button>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, type Component } from 'vue'
import { MoreVertical } from 'lucide-vue-next'

export interface UiActionMenuItem {
  label?: string
  icon?: Component
  danger?: boolean
  disabled?: boolean
  visible?: boolean
  divider?: boolean
  onClick?: () => void
}

interface Props {
  items: UiActionMenuItem[]
}

const props = defineProps<Props>()

const isOpen = ref(false)
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const pos = ref({ top: 0, left: 0 })

const visibleItems = computed(() =>
  props.items.filter((item) => item.visible !== false),
)

const updatePosition = () => {
  if (!triggerRef.value || !menuRef.value) return
  const rect = triggerRef.value.getBoundingClientRect()
  const menuRect = menuRef.value.getBoundingClientRect()
  const padding = 8

  let left = rect.right - menuRect.width
  if (left < padding) left = padding
  if (left + menuRect.width > window.innerWidth - padding) {
    left = window.innerWidth - menuRect.width - padding
  }

  let top = rect.bottom + 6
  if (top + menuRect.height > window.innerHeight - padding) {
    top = Math.max(padding, rect.top - menuRect.height - 6)
  }

  pos.value = { top, left }
}

const toggle = async () => {
  if (isOpen.value) {
    isOpen.value = false
    return
  }
  isOpen.value = true
  await nextTick()
  updatePosition()
}

const onSelect = (item: UiActionMenuItem) => {
  if (item.disabled) return
  isOpen.value = false
  item.onClick?.()
}

const onClickOutside = (event: MouseEvent) => {
  if (!isOpen.value) return
  const target = event.target as Node
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) {
    return
  }
  isOpen.value = false
}

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onClickOutside, true)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('resize', () => {
    if (isOpen.value) isOpen.value = false
  })
})

onUnmounted(() => {
  document.removeEventListener('click', onClickOutside, true)
  window.removeEventListener('keydown', onKeyDown)
})
</script>
