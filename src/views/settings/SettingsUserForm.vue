<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Camera, Check, Moon, Search, Sun } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createUser,
  updateUser,
  type RoleItem,
  type UserItem,
} from '@/services/config.service'
import { uploadUserPhoto } from '@/services/storage.service'
import { CampeonatoApi } from '@/services/campeonato.service'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { toastService as toast } from '@/lib/services/toast'
import {
  initialUserForm,
  THEME_COLOR_OPTIONS,
  USER_DOC_TYPE_OPTIONS,
  type UserFormState,
} from './settings.types'

const props = defineProps<{
  user: UserItem | null
  isEditing: boolean
  isReadOnly: boolean
  currentCompanyId: number
  companyName: string
  roles: RoleItem[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const authStore = useAuthStore()
const themeStore = useThemeStore()

const form = ref<UserFormState>(initialUserForm())
const loading = ref(false)
const consultingDoc = ref(false)
const photoPreview = ref<string | null>(null)
const pendingPhotoFile = ref<File | null>(null)
const errorMsg = ref('')

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Usuario'
  return props.isEditing ? 'Editar Usuario del Sistema' : 'Crear Usuario del Sistema'
})

const roleOptions = computed(() => [
  { value: '', label: 'Sin rol específico / Acceso básico' },
  ...props.roles.map((r) => ({ value: String(r.id), label: `${r.code} - ${r.description}` })),
])

const selectedRoleValue = computed({
  get: () => (form.value.roleId ? String(form.value.roleId) : ''),
  set: (val: string | number | null | undefined) => {
    const n = Number(val)
    form.value.roleId = !Number.isNaN(n) && n > 0 ? n : null
  },
})

function resolveAvatarUrl(url?: string | null): string {
  if (url && url.trim().length > 0) return url
  return '/images/profile/user-1.jpg'
}

function handleAvatarError(e: Event) {
  const img = e.target as HTMLImageElement
  if (img && !img.src.endsWith('/images/profile/user-1.jpg')) {
    img.src = '/images/profile/user-1.jpg'
  }
}

watch(
  () => [props.user, props.isEditing, props.isReadOnly],
  () => {
    errorMsg.value = ''
    pendingPhotoFile.value = null
    if (!props.user) {
      form.value = initialUserForm()
      photoPreview.value = null
      return
    }
    const u = props.user
    const activeCompanyRole = Array.isArray(u.companyRoles)
      ? u.companyRoles.find((cr) => Number(cr.companyId) === Number(props.currentCompanyId))
      : null

    const docType = (u as UserItem & { tipo_documento?: string }).tipo_documento
    form.value = {
      tipo_documento: docType || (String(u.num_document || '').length === 10 ? '05' : '08'),
      num_document: u.num_document || '',
      name_user: u.name_user || '',
      last_name_user: u.last_name_user || '',
      email: u.email || '',
      birth_date: u.birth_date ? String(u.birth_date).slice(0, 10) : '',
      password: '',
      enabled: u.enabled !== false,
      theme_color: u.theme_color || 'BLUE_THEME',
      theme_mode: u.theme_mode === 'light' ? 'light' : 'dark',
      roleId: activeCompanyRole ? Number(activeCompanyRole.roleId) : u.roleId ? Number(u.roleId) : null,
      photo_url: u.photo_url || '',
    }
    photoPreview.value = u.photo_url || null
  },
  { immediate: true },
)

function onPhotoChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    toast.warning('La fotografía no puede superar los 5 MB.')
    return
  }
  pendingPhotoFile.value = file
  const reader = new FileReader()
  reader.onload = () => {
    photoPreview.value = typeof reader.result === 'string' ? reader.result : null
  }
  reader.readAsDataURL(file)
}

function onDocInput() {
  if (form.value.tipo_documento === '05') {
    form.value.num_document = form.value.num_document.replace(/\D/g, '').slice(0, 10)
  }
}

async function consultarDocumento() {
  if (form.value.tipo_documento !== '05') return
  const doc = form.value.num_document.trim()
  if (doc.length !== 10) {
    toast.warning('Ingresa una cédula válida de 10 dígitos.')
    return
  }
  consultingDoc.value = true
  try {
    const res = await CampeonatoApi.players.consultaRegistroCivil(doc)
    const player = res?.data?.player
    const fullName = player?.full_name || player?.nombre || [player?.names, player?.surnames].filter(Boolean).join(' ')
    if (fullName) {
      const parts = String(fullName).trim().split(/\s+/)
      if (parts.length >= 3) {
        form.value.last_name_user = parts.slice(0, 2).join(' ')
        form.value.name_user = parts.slice(2).join(' ')
      } else if (parts.length === 2) {
        form.value.last_name_user = parts[0] || ''
        form.value.name_user = parts[1] || ''
      } else {
        form.value.name_user = fullName
      }
      toast.success('Datos consultados correctamente.')
    } else {
      toast.info(res?.data?.message || 'No se encontraron datos para esta cédula.')
    }
  } catch {
    toast.warning('No se pudo consultar el Registro Civil.')
  } finally {
    consultingDoc.value = false
  }
}

function previewThemeColor(colorId: string) {
  if (props.isReadOnly) return
  form.value.theme_color = colorId
  authStore.applyTheme(colorId, form.value.theme_mode)
}

function previewThemeMode(mode: 'light' | 'dark') {
  if (props.isReadOnly) return
  form.value.theme_mode = mode
  authStore.applyTheme(form.value.theme_color, mode)
  themeStore.applyThemeMode(mode, false)
}

function handleCancel() {
  const savedColor = authStore.tokenPayload?.theme_color || 'BLUE_THEME'
  const savedMode = (authStore.tokenPayload?.theme_mode as 'light' | 'dark') || themeStore.themeMode
  authStore.applyTheme(savedColor, savedMode)
  emit('back')
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  errorMsg.value = ''
  try {
    const existingOtherRoles =
      props.isEditing && Array.isArray(props.user?.companyRoles)
        ? props.user.companyRoles
            .filter((cr) => Number(cr.companyId) !== Number(props.currentCompanyId))
            .map((cr) => ({ companyId: Number(cr.companyId), roleId: Number(cr.roleId) }))
        : []

    const companyRolesPayload = [...existingOtherRoles]
    if (form.value.roleId) {
      companyRolesPayload.push({
        companyId: Number(props.currentCompanyId),
        roleId: Number(form.value.roleId),
      })
    }

    const basePayload = {
      tipo_documento: form.value.tipo_documento,
      num_document: form.value.num_document.trim(),
      name_user: form.value.name_user.trim(),
      last_name_user: form.value.last_name_user.trim(),
      email: form.value.email.trim(),
      birth_date: form.value.birth_date || undefined,
      enabled: form.value.enabled,
      theme_color: form.value.theme_color,
      theme_mode: form.value.theme_mode,
      companyId: Number(props.currentCompanyId),
      roleId: form.value.roleId,
      companyRoles: companyRolesPayload,
    }

    let targetUserId = props.user?.id
    if (props.isEditing && targetUserId) {
      await updateUser(targetUserId, {
        ...basePayload,
        password: form.value.password ? form.value.password : undefined,
      })
    } else {
      const created = await createUser({
        ...basePayload,
        password: form.value.password,
      })
      targetUserId = created?.id
    }

    if (pendingPhotoFile.value && targetUserId) {
      await uploadUserPhoto(targetUserId, pendingPhotoFile.value)
    }

    toast.success(
      props.isEditing ? 'Usuario actualizado correctamente.' : 'Usuario creado correctamente.',
    )
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el usuario.'
    errorMsg.value = msg
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div id="form-page" class="space-y-6">
    <div class="rounded-xl border border-border-subtle bg-surface p-6">
      <FormHeader
        badge="CONFIGURACIÓN • USUARIOS"
        :title="headerTitle"
        :is-read-only="isReadOnly"
        @back="handleCancel"
      />

      <div
        v-if="errorMsg"
        class="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        {{ errorMsg }}
      </div>

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-6">
          <!-- Avatar -->
          <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-subtle bg-app p-4">
            <div class="flex items-center gap-4">
              <div class="h-18 w-18 overflow-hidden rounded-full border-2 border-primary bg-surface">
                <img
                  :src="resolveAvatarUrl(photoPreview || form.photo_url)"
                  alt="Foto del usuario"
                  class="h-full w-full object-cover"
                  @error="handleAvatarError"
                />
              </div>
              <div>
                <h4 class="text-sm font-semibold text-text-primary">Fotografía / Avatar</h4>
                <p class="text-xs text-text-secondary">
                  Visible en la barra superior y perfil del usuario.
                </p>
              </div>
            </div>
            <label
              v-if="!isReadOnly"
              class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-medium text-text-primary hover:bg-app"
            >
              <Camera class="h-4 w-4" />
              <span>{{ photoPreview ? 'Cambiar Foto' : 'Subir Foto' }}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="hidden"
                @change="onPhotoChange"
              />
            </label>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Tipo de Documento" required>
              <SearchableSelect v-model="form.tipo_documento" :options="USER_DOC_TYPE_OPTIONS" :searchable="false" />
            </FormField>

            <FormField label="Número de Documento" required>
              <div class="flex gap-2">
                <Input
                  v-model="form.num_document"
                  :maxlength="form.tipo_documento === '05' ? 10 : 20"
                  placeholder="Ej. 1725620247"
                  required
                  @input="onDocInput"
                  @keyup.enter.prevent="consultarDocumento"
                />
                <Button
                  v-if="!isReadOnly && form.tipo_documento === '05'"
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="consultingDoc"
                  @click="consultarDocumento"
                >
                  <Search class="h-4 w-4" />
                </Button>
              </div>
            </FormField>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Nombres" required>
              <Input v-model="form.name_user" placeholder="Nombres" required />
            </FormField>
            <FormField label="Apellidos" required>
              <Input v-model="form.last_name_user" placeholder="Apellidos" required />
            </FormField>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Correo Electrónico (Login)" required>
              <Input v-model="form.email" type="email" placeholder="usuario@correo.com" required />
            </FormField>
            <FormField label="Fecha de Nacimiento">
              <Input
                v-model="form.birth_date"
                type="date"
                :max="new Date().toISOString().slice(0, 10)"
              />
            </FormField>
            <FormField :label="isEditing ? 'Contraseña (opcional)' : 'Contraseña'" :required="!isEditing">
              <Input
                v-model="form.password"
                type="password"
                :placeholder="isEditing ? '•••••••• (Sin cambios)' : 'Contraseña segura'"
                :required="!isEditing"
              />
            </FormField>
          </div>

          <!-- Rol en la empresa activa -->
          <div class="space-y-3 border-t border-border-subtle pt-5">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-semibold text-text-primary">
                Rol del Usuario en {{ companyName }}
              </h4>
              <Badge variant="info">Empresa #{{ currentCompanyId }}</Badge>
            </div>
            <FormField label="Rol asignado">
              <SearchableSelect v-model="selectedRoleValue" :options="roleOptions" :searchable="false" />
            </FormField>
            <p v-if="roles.length === 0" class="text-xs text-warning">
              No hay roles registrados en esta empresa aún. Crea uno en la pestaña "Roles".
            </p>
          </div>

          <!-- Apariencia -->
          <div class="space-y-4 border-t border-border-subtle pt-5">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-text-primary">Modo de Apariencia</span>
              <Badge :variant="form.theme_mode === 'dark' ? 'neutral' : 'info'">
                {{ form.theme_mode === 'dark' ? 'Modo Oscuro' : 'Modo Claro' }}
              </Badge>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <button
                type="button"
                class="flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors"
                :class="
                  form.theme_mode === 'light'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border-subtle bg-app text-text-secondary hover:text-text-primary'
                "
                @click="previewThemeMode('light')"
              >
                <Sun class="h-4 w-4" />
                <span>Modo Claro</span>
              </button>
              <button
                type="button"
                class="flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors"
                :class="
                  form.theme_mode === 'dark'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border-subtle bg-app text-text-secondary hover:text-text-primary'
                "
                @click="previewThemeMode('dark')"
              >
                <Moon class="h-4 w-4" />
                <span>Modo Oscuro</span>
              </button>
            </div>

            <div class="space-y-2">
              <span class="text-sm font-semibold text-text-primary">Color de Tema de la Interfaz</span>
              <div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
                <button
                  v-for="theme in THEME_COLOR_OPTIONS"
                  :key="theme.id"
                  type="button"
                  class="flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs transition-colors"
                  :class="
                    form.theme_color === theme.id
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border-subtle bg-app text-text-secondary hover:text-text-primary'
                  "
                  @click="previewThemeColor(theme.id)"
                >
                  <span
                    class="flex h-6 w-6 items-center justify-center rounded-full text-white"
                    :style="{ backgroundColor: theme.color }"
                  >
                    <Check v-if="form.theme_color === theme.id" class="h-3.5 w-3.5" />
                  </span>
                  <span>{{ theme.name }}</span>
                </button>
              </div>
            </div>

            <div v-if="isEditing" class="pt-2">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.enabled"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Usuario activo (puede iniciar sesión)</span>
              </label>
            </div>
          </div>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="loading"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar'"
          @cancel="handleCancel"
        />
      </form>
    </div>
  </div>
</template>
