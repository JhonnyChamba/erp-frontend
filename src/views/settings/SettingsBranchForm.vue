<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Info, Store, Upload } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createBranch,
  updateBranch,
  type BranchItem,
  type CompanyItem,
} from '@/services/config.service'
import { uploadBranchLogo } from '@/services/storage.service'
import { toastService as toast } from '@/lib/services/toast'
import { initialBranchForm, type BranchFormState } from './settings.types'

const props = defineProps<{
  branch: BranchItem | null
  isEditing: boolean
  isReadOnly: boolean
  currentCompanyId: number
  companies: CompanyItem[]
  branches: BranchItem[]
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved'): void
}>()

const form = ref<BranchFormState>(initialBranchForm(props.currentCompanyId))
const loading = ref(false)
const logoPreview = ref<string | null>(null)
const pendingLogoFile = ref<File | null>(null)
const errorMsg = ref('')

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Sucursal'
  return props.isEditing ? 'Editar Sucursal' : 'Registrar Nueva Sucursal'
})

const companyOptions = computed(() =>
  props.companies.map((c) => ({
    value: String(c.id),
    label: `${c.ruc} - ${c.business_name || c.trade_name || c.description || ''}`,
  })),
)

const selectedCompanyValue = computed({
  get: () => String(form.value.companyId),
  set: (val: string | number | null | undefined) => {
    const n = Number(val)
    if (!Number.isNaN(n) && n > 0) form.value.companyId = n
  },
})

const hasMatrix = computed(() => props.branches.some((b) => b.isMatrix))
const matrixSwitchLocked = computed(() => {
  if (props.branches.length === 0 && !props.isEditing) return true
  if (props.isEditing && props.branch?.isMatrix) return true
  if (hasMatrix.value && !props.isEditing) return true
  if (hasMatrix.value && props.isEditing && !props.branch?.isMatrix) return true
  return false
})

function onlyDigits3(val: string): string {
  return String(val || '').replace(/\D/g, '').slice(0, 3)
}

function nextBranchCode(): string {
  const nums = props.branches
    .map((b) => parseInt(String(b.code || ''), 10))
    .filter((n) => !Number.isNaN(n) && n >= 1)
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1
  return String(next).padStart(3, '0')
}

watch(
  () => [props.branch, props.isEditing, props.isReadOnly, props.currentCompanyId],
  () => {
    errorMsg.value = ''
    pendingLogoFile.value = null
    if (!props.branch) {
      form.value = {
        ...initialBranchForm(props.currentCompanyId),
        code: nextBranchCode(),
        is_matrix: props.branches.length === 0,
      }
      logoPreview.value = null
      return
    }
    form.value = {
      companyId: props.branch.companyId || props.currentCompanyId,
      code: props.branch.code || '001',
      name: props.branch.name || '',
      address: props.branch.address || '',
      phone: props.branch.phone || '',
      email: props.branch.email || '',
      is_matrix: Boolean(props.branch.isMatrix),
      enabled: props.branch.enabled !== false,
    }
    logoPreview.value = props.branch.logo_url || null
  },
  { immediate: true },
)

function onLogoChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    toast.warning('El logotipo no puede superar los 5 MB.')
    return
  }
  pendingLogoFile.value = file
  const reader = new FileReader()
  reader.onload = () => {
    logoPreview.value = typeof reader.result === 'string' ? reader.result : null
  }
  reader.readAsDataURL(file)
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  errorMsg.value = ''
  try {
    let targetId = props.branch?.id
    const targetCompanyId = Number(form.value.companyId)
    if (props.isEditing && targetId) {
      await updateBranch(targetCompanyId, targetId, {
        code: form.value.code,
        name: form.value.name.trim(),
        address: form.value.address.trim(),
        phone: form.value.phone.trim() || undefined,
        email: form.value.email.trim() || undefined,
        is_matrix: form.value.is_matrix,
        enabled: form.value.enabled,
      })
    } else {
      const created = await createBranch(targetCompanyId, {
        code: form.value.code,
        name: form.value.name.trim(),
        address: form.value.address.trim(),
        phone: form.value.phone.trim() || undefined,
        email: form.value.email.trim() || undefined,
        is_matrix: form.value.is_matrix,
      })
      targetId = created?.id
    }

    if (pendingLogoFile.value && targetId) {
      await uploadBranchLogo(targetId, targetCompanyId, pendingLogoFile.value)
    }

    toast.success(
      props.isEditing ? 'Sucursal actualizada correctamente.' : 'Sucursal registrada correctamente.',
    )
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar la sucursal.'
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
        badge="CONFIGURACIÓN • SUCURSALES"
        :title="headerTitle"
        :is-read-only="isReadOnly"
        @back="emit('back')"
      />

      <div
        v-if="errorMsg"
        class="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        {{ errorMsg }}
      </div>

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-subtle bg-app p-4">
            <div class="flex items-center gap-4">
              <div class="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-surface">
                <img
                  v-if="logoPreview"
                  :src="logoPreview"
                  alt="Logo Sucursal"
                  class="h-full w-full object-contain"
                />
                <Store v-else class="h-8 w-8 text-text-secondary" />
              </div>
              <div>
                <h4 class="text-sm font-semibold text-text-primary">Logotipo Propio de la Sucursal</h4>
                <p class="text-xs text-text-secondary">
                  Prioridad #1 en la impresión RIDE. Si no se sube, se usa el de la empresa.
                </p>
              </div>
            </div>
            <label
              v-if="!isReadOnly"
              class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-medium text-text-primary hover:bg-app"
            >
              <Upload class="h-4 w-4" />
              <span>{{ logoPreview ? 'Cambiar Logotipo' : 'Subir Logotipo' }}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="hidden"
                @change="onLogoChange"
              />
            </label>
          </div>

          <div class="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-xs text-text-primary">
            <Info class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              El número de establecimiento (3 dígitos) identifica la sucursal ante el SRI (ej: 001, 002).
              Los puntos de emisión se configuran en el módulo Puntos de Emisión.
            </span>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
            <FormField label="Empresa" required class="md:col-span-2">
              <SearchableSelect
                v-model="selectedCompanyValue"
                :options="companyOptions"
                :disabled="isEditing"
                required
              />
            </FormField>

            <FormField label="Establecimiento (3 dígitos)" required>
              <Input
                v-model="form.code"
                maxlength="3"
                minlength="3"
                placeholder="001"
                required
                @input="form.code = onlyDigits3(form.code)"
              />
            </FormField>

            <FormField label="Nombre de la Sucursal" required>
              <Input
                v-model="form.name"
                maxlength="150"
                minlength="3"
                placeholder="Ej. Sucursal Norte"
                required
              />
            </FormField>
          </div>

          <FormField label="Dirección del Establecimiento" required>
            <Input
              v-model="form.address"
              maxlength="300"
              minlength="5"
              placeholder="Calle principal, número y secundaria, ciudad"
              required
            />
          </FormField>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Teléfono">
              <Input
                v-model="form.phone"
                maxlength="10"
                placeholder="Ej. 022998800"
                @input="form.phone = String(form.phone || '').replace(/\D/g, '').slice(0, 10)"
              />
            </FormField>
            <FormField label="Correo Electrónico">
              <Input
                v-model="form.email"
                type="email"
                maxlength="150"
                placeholder="sucursal@empresa.com"
              />
            </FormField>
          </div>

          <div class="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
            <div>
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.is_matrix"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                  :disabled="matrixSwitchLocked"
                />
                <span>Es la matriz de la empresa</span>
              </label>
              <p class="mt-1 text-xs text-text-secondary">
                Una empresa solo puede tener una matriz.
              </p>
            </div>

            <div v-if="isEditing">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.enabled"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Sucursal activa (se puede facturar con ella)</span>
              </label>
            </div>
          </div>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="loading"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar'"
          @cancel="emit('back')"
        />
      </form>
    </div>
  </div>
</template>
