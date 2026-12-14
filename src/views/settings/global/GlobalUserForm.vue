<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Camera, Check, Moon, Search, Shield, Sun } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createUser,
  getRoles,
  updateUser,
  type CompanyItem,
  type RoleItem,
  type UserItem,
} from '@/services/config.service'
import { uploadUserPhoto } from '@/services/storage.service'
import { CampeonatoApi } from '@/services/campeonato.service'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { toastService as toast } from '@/lib/services/toast'
import { THEME_COLOR_OPTIONS } from '../settings.types'

const props = defineProps<{
  user: UserItem | null
  isEditing: boolean
  isReadOnly: boolean
  companies: CompanyItem[]
  defaultCompanyId: number
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const authStore = useAuthStore()
const themeStore = useThemeStore()

const loading = ref(false)
const consultingDoc = ref(false)
const photoPreview = ref<string | null>(null)
const pendingPhotoFile = ref<File | null>(null)
const rolesByCompany = ref<Record<number, RoleItem[]>>({})

const form = ref({
  companyId: props.defaultCompanyId,
  num_document: '',
  birth_date: '',
  name_user: '',
  last_name_user: '',
  email: '',
  password: '',
  super_admin: false,
  multi_company: false,
  companyIds: [props.defaultCompanyId] as number[],
  roleId: null as number | null,
  companyRolesMap: {} as Record<number, number | null>,
  theme_color: 'BLUE_THEME',
  theme_mode: 'dark' as 'light' | 'dark',
  photo_url: '',
})

const isCurrentUserSuperAdmin = computed(() =>
  Boolean(authStore.tokenPayload?.super_admin || authStore.tokenPayload?.developer),
)

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Usuario Global'
  return props.isEditing ? 'Editar Usuario Global' : 'Crear Usuario Global'
})

const companyOptions = computed(() =>
  props.companies.map((c) => ({
    value: String(c.id),
    label: `${c.ruc} - ${c.business_name || c.trade_name || ''}`,
  })),
)

const selectedPrimaryCompanyValue = computed({
  get: () => String(form.value.companyId),
  set: async (val: string | number | null | undefined) => {
    const cid = Number(val)
    if (!Number.isNaN(cid) && cid > 0) {
      form.value.companyId = cid
      await ensureRolesForCompany(cid)
      form.value.roleId = rolesByCompany.value[cid]?.[0]?.id ?? null
    }
  },
})

function roleOptionsForCompany(cid: number) {
  return [
    { value: '', label: 'Sin rol específico / Acceso básico' },
    ...(rolesByCompany.value[cid] || []).map((r) => ({
      value: String(r.id),
      label: `${r.code} - ${r.description}`,
    })),
  ]
}

const singleRoleValue = computed({
  get: () => (form.value.roleId ? String(form.value.roleId) : ''),
  set: (val: string | number | null | undefined) => {
    const n = Number(val)
    form.value.roleId = !Number.isNaN(n) && n > 0 ? n : null
  },
})

async function ensureRolesForCompany(companyId: number) {
  if (rolesByCompany.value[companyId]) return
  try {
    const res = await getRoles(companyId, { page: 1, limit: 100 })
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
    rolesByCompany.value = { ...rolesByCompany.value, [companyId]: list }
  } catch {
    rolesByCompany.value = { ...rolesByCompany.value, [companyId]: [] }
  }
}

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
  async () => {
    pendingPhotoFile.value = null
    if (!props.user) {
      const cid = props.defaultCompanyId || props.companies[0]?.id || 1
      await ensureRolesForCompany(cid)
      form.value = {
        companyId: cid,
        num_document: '',
        birth_date: '',
        name_user: '',
        last_name_user: '',
        email: '',
        password: '',
        super_admin: false,
        multi_company: false,
        companyIds: [cid],
        roleId: rolesByCompany.value[cid]?.[0]?.id ?? null,
        companyRolesMap: { [cid]: rolesByCompany.value[cid]?.[0]?.id ?? null },
        theme_color: 'BLUE_THEME',
        theme_mode: 'dark',
        photo_url: '',
      }
      photoPreview.value = null
      return
    }

    const u = props.user
    const primaryCid = Number(
      u.company_id ||
        u.companyId ||
        (u.companyIds && u.companyIds.length > 0 ? u.companyIds[0] : null) ||
        props.defaultCompanyId ||
        props.companies[0]?.id ||
        1,
    )
    const targetCids =
      u.companyIds && u.companyIds.length > 0 ? u.companyIds.map(Number) : [primaryCid]

    await Promise.all(Array.from(new Set([primaryCid, ...targetCids])).map(ensureRolesForCompany))

    const roleMap: Record<number, number | null> = {}
    if (Array.isArray(u.companyRoles)) {
      for (const cr of u.companyRoles) {
        roleMap[Number(cr.companyId)] = cr.roleId ? Number(cr.roleId) : null
      }
    }
    for (const cId of targetCids) {
      if (roleMap[cId] === undefined) {
        roleMap[cId] =
          cId === primaryCid && u.roleId
            ? Number(u.roleId)
            : rolesByCompany.value[cId]?.[0]?.id ?? null
      }
    }

    const isSuper = isCurrentUserSuperAdmin.value ? Boolean(u.super_admin || u.developer) : false
    form.value = {
      companyId: primaryCid,
      num_document: u.num_document || '',
      birth_date: u.birth_date ? String(u.birth_date).slice(0, 10) : '',
      name_user: u.name_user || '',
      last_name_user: u.last_name_user || '',
      email: u.email || '',
      password: '',
      super_admin: isSuper,
      multi_company: isSuper ? false : Boolean(u.multi_company),
      companyIds: isSuper ? [] : targetCids,
      roleId: isSuper
        ? null
        : u.roleId !== undefined && u.roleId !== null
          ? Number(u.roleId)
          : roleMap[primaryCid] ?? null,
      companyRolesMap: isSuper ? {} : roleMap,
      theme_color: u.theme_color || 'BLUE_THEME',
      theme_mode: u.theme_mode === 'light' ? 'light' : 'dark',
      photo_url: u.photo_url || '',
    }
    photoPreview.value = u.photo_url || null
  },
  { immediate: true },
)

async function toggleMultiCompanySelection(cid: number) {
  if (props.isReadOnly) return
  const idx = form.value.companyIds.indexOf(cid)
  if (idx >= 0) {
    form.value.companyIds.splice(idx, 1)
  } else {
    form.value.companyIds.push(cid)
    await ensureRolesForCompany(cid)
    if (form.value.companyRolesMap[cid] === undefined) {
      form.value.companyRolesMap[cid] = rolesByCompany.value[cid]?.[0]?.id ?? null
    }
  }
}

function onPhotoChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    toast.warning('La fotografía no puede superar los 5 MB.')
    return
  }
  pendingPhotoFile.value = file
  photoPreview.value = URL.createObjectURL(file)
}

async function consultarDocumento() {
  const doc = form.value.num_document.trim()
  if (doc.length !== 10) {
    toast.warning('Ingresa una cédula válida de 10 dígitos.')
    return
  }
  consultingDoc.value = true
  try {
    const res = await CampeonatoApi.players.consultaRegistroCivil(doc)
    const player = res?.data?.player
    const fullName =
      player?.full_name ||
      player?.nombre ||
      [player?.names, player?.surnames].filter(Boolean).join(' ')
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
      toast.info(res?.data?.message || 'No se encontraron datos.')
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
  try {
    const companyIds = form.value.super_admin
      ? []
      : form.value.multi_company
        ? form.value.companyIds
        : [form.value.companyId]

    const companyRoles = form.value.super_admin
      ? []
      : form.value.multi_company
        ? companyIds.map((cId) => ({
            companyId: Number(cId),
            roleId: form.value.companyRolesMap[cId] ?? null,
          }))
        : [{ companyId: Number(form.value.companyId), roleId: form.value.roleId ?? null }]

    const payload = {
      num_document: form.value.num_document.trim(),
      birth_date: form.value.birth_date || undefined,
      name_user: form.value.name_user.trim(),
      last_name_user: form.value.last_name_user.trim(),
      email: form.value.email.trim(),
      super_admin: form.value.super_admin,
      multi_company: form.value.super_admin ? false : form.value.multi_company,
      companyId: form.value.super_admin ? undefined : form.value.companyId,
      companyIds,
      roleId: form.value.super_admin ? null : form.value.roleId,
      companyRoles,
      theme_color: form.value.theme_color,
      theme_mode: form.value.theme_mode,
    }

    let targetUserId = props.user?.id
    if (props.isEditing && targetUserId) {
      await updateUser(targetUserId, {
        ...payload,
        password: form.value.password ? form.value.password : undefined,
      })
    } else {
      const created = await createUser({
        ...payload,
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
        badge="MOD-003 • USUARIOS GLOBALES"
        :title="headerTitle"
        :is-read-only="isReadOnly"
        @back="handleCancel"
      />

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-6">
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
                <p class="text-xs text-text-secondary">PNG, JPG o WEBP (máx. 5 MB).</p>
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

          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Número de Documento" required>
              <div class="flex gap-2">
                <Input v-model="form.num_document" maxlength="20" placeholder="1725620247" required />
                <Button
                  v-if="!isReadOnly"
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
              <Input v-model="form.birth_date" type="date" :max="new Date().toISOString().slice(0, 10)" />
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

          <!-- Access Scope -->
          <div class="space-y-4 border-t border-border-subtle pt-5">
            <div class="flex flex-wrap items-center gap-6">
              <label
                v-if="isCurrentUserSuperAdmin"
                class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-text-primary"
              >
                <input
                  v-model="form.super_admin"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <Shield class="h-4 w-4 text-danger" />
                <span>Super Administrador (Acceso Total)</span>
              </label>

              <label
                v-if="!form.super_admin"
                class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-text-primary"
              >
                <input
                  v-model="form.multi_company"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Usuario Multi-Empresa</span>
              </label>
            </div>

            <div v-if="!form.super_admin && !form.multi_company" class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Empresa Principal" required>
                <SearchableSelect v-model="selectedPrimaryCompanyValue" :options="companyOptions" />
              </FormField>
              <FormField label="Rol en Empresa">
                <SearchableSelect v-model="singleRoleValue" :options="roleOptionsForCompany(form.companyId)" :searchable="false" />
              </FormField>
            </div>

            <div v-if="!form.super_admin && form.multi_company" class="space-y-3">
              <p class="text-xs text-text-secondary">
                Selecciona las empresas autorizadas y el rol para cada una:
              </p>
              <div class="grid max-h-72 grid-cols-1 gap-3 overflow-y-auto md:grid-cols-2">
                <div
                  v-for="comp in companies"
                  :key="comp.id"
                  class="rounded-lg border p-3 transition-colors"
                  :class="
                    form.companyIds.includes(comp.id)
                      ? 'border-primary/40 bg-app'
                      : 'border-border-subtle bg-surface'
                  "
                >
                  <label class="flex cursor-pointer items-center gap-2 text-xs font-semibold text-text-primary">
                    <input
                      type="checkbox"
                      class="h-4 w-4 rounded border-border-subtle text-primary"
                      :checked="form.companyIds.includes(comp.id)"
                      @change="toggleMultiCompanySelection(comp.id)"
                    />
                    <span class="truncate">{{ comp.business_name || comp.trade_name }}</span>
                  </label>
                  <div v-if="form.companyIds.includes(comp.id)" class="mt-2">
                    <SearchableSelect
                      :model-value="form.companyRolesMap[comp.id] ? String(form.companyRolesMap[comp.id]) : ''"
                      :options="roleOptionsForCompany(comp.id)"
                      :searchable="false"
                      @update:model-value="
                        (v) => {
                          const n = Number(v)
                          form.companyRolesMap[comp.id] = !Number.isNaN(n) && n > 0 ? n : null
                        }
                      "
                    />
                  </div>
                </div>
              </div>
            </div>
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
                class="flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium"
                :class="
                  form.theme_mode === 'light'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border-subtle bg-app text-text-secondary'
                "
                @click="previewThemeMode('light')"
              >
                <Sun class="h-4 w-4" />
                <span>Modo Claro</span>
              </button>
              <button
                type="button"
                class="flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium"
                :class="
                  form.theme_mode === 'dark'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border-subtle bg-app text-text-secondary'
                "
                @click="previewThemeMode('dark')"
              >
                <Moon class="h-4 w-4" />
                <span>Modo Oscuro</span>
              </button>
            </div>

            <div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
              <button
                v-for="theme in THEME_COLOR_OPTIONS"
                :key="theme.id"
                type="button"
                class="flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs"
                :class="
                  form.theme_color === theme.id
                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                    : 'border-border-subtle bg-app text-text-secondary'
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
