<template>
  <div class="action-menu-wrapper d-inline-block">
    <button
      ref="triggerRef"
      type="button"
      class="btn btn-sm d-inline-flex align-items-center justify-content-center action-menu-trigger"
      :aria-expanded="isOpen"
      aria-haspopup="menu"
      :title="title"
      @click.stop="toggleMenu"
    >
      <iconify-icon icon="solar:menu-dots-vertical-bold" class="fs-4"></iconify-icon>
    </button>

    <Teleport to="body">
      <ul
        v-if="isOpen"
        ref="menuRef"
        class="dropdown-menu show shadow-lg py-1 action-menu-portal"
        :style="menuStyle"
        role="menu"
        @click.stop
      >
        <template v-if="visibleItems.length > 0">
          <template v-for="(item, idx) in visibleItems" :key="idx">
            <li v-if="item.divider" role="separator">
              <hr class="dropdown-divider my-1" />
            </li>
            <li v-else role="none">
              <button
                type="button"
                role="menuitem"
                class="dropdown-item py-2 d-flex align-items-center gap-2"
                :class="item.itemClass"
                :disabled="item.disabled"
                @click="handleItemClick(item)"
              >
                <iconify-icon
                  v-if="item.icon"
                  :icon="item.icon"
                  class="fs-5"
                  :class="item.iconClass"
                ></iconify-icon>
                <span>{{ item.label }}</span>
              </button>
            </li>
          </template>
        </template>
        <slot v-else :close="closeMenu" />
      </ul>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

export interface ActionMenuItem {
  label?: string
  icon?: string
  iconClass?: string
  itemClass?: string
  divider?: boolean
  disabled?: boolean
  visible?: boolean
  onClick?: () => void
}

interface Props {
  items?: ActionMenuItem[]
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  title: 'Acciones',
})

const isOpen = ref(false)
const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLUListElement | null>(null)
const menuCoords = ref({ top: 0, left: 0 })

const visibleItems = computed(() =>
  props.items.filter((item) => item.visible !== false)
)

const menuStyle = computed(() => ({
  position: 'fixed' as const,
  top: `${menuCoords.value.top}px`,
  left: `${menuCoords.value.left}px`,
  zIndex: 10060,
  minWidth: '190px',
  margin: 0,
}))

function updatePosition() {
  const trigger = triggerRef.value
  const menu = menuRef.value
  if (!trigger) return

  const rect = trigger.getBoundingClientRect()
  const menuWidth = menu?.offsetWidth || 200
  const menuHeight = menu?.offsetHeight || 180
  const viewportW = window.innerWidth
  const viewportH = window.innerHeight
  const gap = 6

  let left = rect.right - menuWidth
  if (left < 8) left = 8
  if (left + menuWidth > viewportW - 8) {
    left = viewportW - menuWidth - 8
  }

  let top = rect.bottom + gap
  if (top + menuHeight > viewportH - 8 && rect.top - menuHeight - gap > 8) {
    top = rect.top - menuHeight - gap
  }

  menuCoords.value = { top, left }
}

function handleDocumentClick(event: MouseEvent) {
  const target = event.target as Node | null
  if (!target) return
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) {
    return
  }
  closeMenu()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

function handleViewportChange() {
  if (isOpen.value) {
    closeMenu()
  }
}

function attachListeners() {
  document.addEventListener('click', handleDocumentClick, true)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('scroll', handleViewportChange, true)
  window.addEventListener('resize', handleViewportChange)
}

function detachListeners() {
  document.removeEventListener('click', handleDocumentClick, true)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('scroll', handleViewportChange, true)
  window.removeEventListener('resize', handleViewportChange)
}

async function openMenu() {
  isOpen.value = true
  await nextTick()
  updatePosition()
  attachListeners()
}

function closeMenu() {
  isOpen.value = false
  detachListeners()
}

function toggleMenu() {
  if (isOpen.value) {
    closeMenu()
  } else {
    openMenu()
  }
}

function handleItemClick(item: ActionMenuItem) {
  if (item.disabled) return
  closeMenu()
  item.onClick?.()
}

onBeforeUnmount(() => {
  detachListeners()
})
</script>

<style scoped>
.action-menu-trigger {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0 !important;
  border-radius: 8px !important;
  background: transparent !important;
  border: 1px solid var(--border-subtle) !important;
  color: var(--text-secondary) !important;
  box-shadow: none !important;
}

.action-menu-trigger:hover,
.action-menu-trigger:focus {
  background: var(--bg-app) !important;
  color: var(--text-primary) !important;
  border-color: var(--border-strong, var(--border-subtle)) !important;
}
</style>

<style>
.action-menu-portal .dropdown-item {
  color: var(--text-primary);
  font-weight: 500;
}

.action-menu-portal .dropdown-item iconify-icon {
  color: var(--text-secondary);
}

.action-menu-portal .dropdown-item:hover {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
}

.action-menu-portal .dropdown-item.text-danger,
.action-menu-portal .dropdown-item.text-danger iconify-icon {
  color: var(--color-danger) !important;
}
</style>
