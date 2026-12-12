import { toastService } from '@/lib/services/toast'

interface ToastOptions {
  timeOut?: number
  [key: string]: unknown
}

export const toast = {
  success(message: string, title?: string, _options?: ToastOptions) {
    toastService.success(message, title || 'Éxito')
  },
  error(message: string, title?: string, _options?: ToastOptions) {
    toastService.error(message, title || 'Error')
  },
  warning(message: string, title?: string, _options?: ToastOptions) {
    toastService.warning(message, title || 'Atención')
  },
  info(message: string, title?: string, _options?: ToastOptions) {
    toastService.info(message, title || 'Información')
  },
  clear() {
    toastService.toasts.value = []
  },
}

export default toast
