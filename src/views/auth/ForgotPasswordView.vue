<template>
  <div class="min-h-dvh w-full flex items-center justify-center bg-ds-bg text-ds-text p-4 sm:p-6">
    <div class="w-full max-w-md rounded-2xl border border-ds-border bg-ds-surface p-6 sm:p-8 shadow-lg">
      <div class="mb-6 flex items-center justify-between">
        <BrandLogo size="sm" />
        <router-link
          to="/login"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-ds-text-secondary hover:text-ds-text no-underline"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          <span>Volver al inicio</span>
        </router-link>
      </div>

      <h1 class="text-xl font-bold text-ds-text mb-1">¿Olvidaste tu contraseña?</h1>
      <p class="text-sm text-ds-text-secondary mb-6">
        Ingresa tu correo registrado y te enviaremos un enlace para restablecerla.
      </p>

      <div
        v-if="sentMessage"
        class="mb-5 flex items-start gap-2.5 rounded-xl border border-ds-success/40 bg-ds-success-soft p-3.5 text-xs text-ds-success"
        role="status"
      >
        <CheckCircle2 class="h-4 w-4 shrink-0 mt-0.5" />
        <span>{{ sentMessage }}</span>
      </div>

      <div
        v-if="errorMsg"
        class="mb-5 flex items-start gap-2.5 rounded-xl border border-ds-danger/40 bg-ds-danger-soft p-3.5 text-xs text-ds-danger"
        role="alert"
      >
        <AlertTriangle class="h-4 w-4 shrink-0 mt-0.5" />
        <span>{{ errorMsg }}</span>
      </div>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <FormField label="Correo electrónico" required>
          <Input
            v-model="email"
            type="email"
            placeholder="usuario@empresa.com"
            autocomplete="email"
            required
          >
            <template #prefix>
              <Mail class="h-4 w-4" />
            </template>
          </Input>
        </FormField>

        <Button type="submit" size="lg" block :loading="loading">
          <span>{{ loading ? 'Enviando...' : 'Enviar enlace de recuperación' }}</span>
        </Button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { AlertTriangle, ArrowLeft, CheckCircle2, Mail } from 'lucide-vue-next'
import BrandLogo from '@/components/common/BrandLogo.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import { forgotPasswordRequest } from '@/services/auth.service'

const email = ref('')
const loading = ref(false)
const sentMessage = ref('')
const errorMsg = ref('')

const handleSubmit = async () => {
  errorMsg.value = ''
  sentMessage.value = ''
  const cleanEmail = email.value.trim()
  if (!cleanEmail) {
    errorMsg.value = 'Ingresa tu correo electrónico.'
    return
  }

  loading.value = true
  try {
    const res = await forgotPasswordRequest(cleanEmail)
    sentMessage.value =
      res.message ||
      'Si el correo está registrado en el sistema, recibirás un enlace para restablecer tu contraseña.'
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
    const m = apiErr?.response?.data?.message || apiErr?.message
    errorMsg.value = (Array.isArray(m) ? m.join('. ') : m) || 'No se pudo procesar la solicitud.'
  } finally {
    loading.value = false
  }
}
</script>
