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
          <span>Ir a Iniciar Sesión</span>
        </router-link>
      </div>

      <h1 class="text-xl font-bold text-ds-text mb-1">Restablecer contraseña</h1>
      <p class="text-sm text-ds-text-secondary mb-6">
        Ingresa una nueva contraseña segura (mínimo 8 caracteres).
      </p>

      <div
        v-if="successMsg"
        class="mb-5 space-y-3 rounded-xl border border-ds-success/40 bg-ds-success-soft p-4 text-xs text-ds-success"
        role="status"
      >
        <div class="flex items-start gap-2.5">
          <CheckCircle2 class="h-4 w-4 shrink-0 mt-0.5" />
          <span>{{ successMsg }}</span>
        </div>
        <Button type="button" size="sm" block @click="router.push('/login')">
          Iniciar sesión ahora
        </Button>
      </div>

      <div
        v-if="errorMsg"
        class="mb-5 flex items-start gap-2.5 rounded-xl border border-ds-danger/40 bg-ds-danger-soft p-3.5 text-xs text-ds-danger"
        role="alert"
      >
        <AlertTriangle class="h-4 w-4 shrink-0 mt-0.5" />
        <span>{{ errorMsg }}</span>
      </div>

      <form v-if="!successMsg" class="space-y-4" @submit.prevent="handleSubmit">
        <FormField v-if="!hasQueryToken" label="Token de recuperación" required>
          <Input v-model="token" type="text" placeholder="Pega el token del enlace recibido" required />
        </FormField>

        <FormField label="Nueva contraseña" required>
          <Input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Mínimo 8 caracteres"
            autocomplete="new-password"
            required
          >
            <template #prefix>
              <Lock class="h-4 w-4" />
            </template>
            <template #suffix>
              <button
                type="button"
                class="text-ds-text-muted hover:text-ds-text cursor-pointer"
                :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="h-4 w-4" />
                <Eye v-else class="h-4 w-4" />
              </button>
            </template>
          </Input>
        </FormField>

        <FormField label="Confirmar contraseña" required>
          <Input
            v-model="confirmPassword"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Repite la nueva contraseña"
            autocomplete="new-password"
            required
          >
            <template #prefix>
              <Lock class="h-4 w-4" />
            </template>
          </Input>
        </FormField>

        <Button type="submit" size="lg" block :loading="loading">
          <span>{{ loading ? 'Guardando...' : 'Guardar nueva contraseña' }}</span>
        </Button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertTriangle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-vue-next'
import BrandLogo from '@/components/common/BrandLogo.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import { resetPasswordRequest } from '@/services/auth.service'

const route = useRoute()
const router = useRouter()

const queryToken = computed(() => String(route.query.token || '').trim())
const hasQueryToken = computed(() => queryToken.value.length > 0)

const token = ref(queryToken.value)
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const loading = ref(false)
const successMsg = ref('')
const errorMsg = ref('')

const handleSubmit = async () => {
  errorMsg.value = ''
  const activeToken = (queryToken.value || token.value).trim()
  if (!activeToken) {
    errorMsg.value = 'El enlace o token de recuperación es inválido.'
    return
  }
  if (password.value.length < 8) {
    errorMsg.value = 'La contraseña debe tener al menos 8 caracteres.'
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Las contraseñas no coinciden.'
    return
  }

  loading.value = true
  try {
    const res = await resetPasswordRequest(activeToken, password.value)
    successMsg.value = res.message || 'Contraseña actualizada correctamente.'
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
    const m = apiErr?.response?.data?.message || apiErr?.message
    errorMsg.value =
      (Array.isArray(m) ? m.join('. ') : m) || 'No se pudo restablecer la contraseña.'
  } finally {
    loading.value = false
  }
}
</script>
