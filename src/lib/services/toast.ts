import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  type: ToastType
  title?: string
  message: string
  duration: number
}

const toasts = ref<ToastItem[]>([])
let nextId = 1

const remove = (id: number) => {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

const show = (type: ToastType, message: string, title?: string, duration = 4500) => {
  const id = nextId++
  toasts.value.push({ id, type, title, message, duration })
  if (duration > 0) {
    setTimeout(() => remove(id), duration)
  }
  return id
}

export const toastService = {
  toasts,
  remove,
  success: (message: string, title?: string) => show('success', message, title, 4000),
  error: (message: string, title?: string) => show('error', message, title, 6000),
  warning: (message: string, title?: string) => show('warning', message, title, 5000),
  info: (message: string, title?: string) => show('info', message, title, 4500),
}
