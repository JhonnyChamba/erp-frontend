<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Building2,
  FileCheck2,
  KeyRound,
  Mail,
  Search,
  Trash2,
  Upload,
} from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import {
  createCompany,
  inspectCompanyCert,
  updateCompany,
  type CompanyItem,
} from '@/services/config.service'
import { uploadCompanyLogo } from '@/services/storage.service'
import { CampeonatoApi } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'
import {
  initialCompanyForm,
  SRI_ENVIRONMENT_OPTIONS,
  TAX_REGIME_OPTIONS,
  type CompanyFormState,
  type CompanyFormTab,
} from './settings.types'

const props = defineProps<{
  company: CompanyItem | null
  isEditing: boolean
  isReadOnly: boolean
  currentCompanyId: number
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'saved', updated: CompanyItem | null): void
}>()

const form = ref<CompanyFormState>(initialCompanyForm())
const activeTab = ref<CompanyFormTab>('general')
const loading = ref(false)
const inspectingCert = ref(false)
const consultingRuc = ref(false)
const logoPreview = ref<string | null>(null)
const pendingLogoFile = ref<File | null>(null)
const errorMsg = ref('')

const tabs: { id: CompanyFormTab; label: string; icon: typeof Building2 }[] = [
  { id: 'general', label: 'Datos Generales', icon: Building2 },
  { id: 'fiscal', label: 'Fiscal / SRI', icon: FileCheck2 },
  { id: 'firma', label: 'Firma Electrónica', icon: KeyRound },
  { id: 'correo', label: 'Correo SMTP', icon: Mail },
]

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Empresa'
  return props.isEditing ? 'Editar Empresa y Configuración SRI' : 'Registrar Nueva Empresa'
})

function populateFromCompany(comp: CompanyItem | null) {
  errorMsg.value = ''
  activeTab.value = 'general'
  pendingLogoFile.value = null
  if (!comp) {
    form.value = initialCompanyForm()
    logoPreview.value = null
    return
  }
  const f = comp.fiscal || {}
  form.value = {
    ruc: comp.ruc || '',
    business_name: comp.business_name || '',
    trade_name: comp.trade_name || '',
    description: comp.description || '',
    address_matriz: f.address_matriz || '',
    phone: f.phone || '',
    email: f.email || '',
    obligated_accounting: Boolean(f.obligated_accounting),
    special_taxpayer: f.special_taxpayer || '',
    tax_regime: f.tax_regime || 'GENERAL',
    sri_environment: f.sri_environment || '1',
    auto_send_sri: Boolean(f.auto_send_sri),
    default_establishment: f.default_establishment || '001',
    default_emission_point: f.default_emission_point || '001',
    cert_p12_base64: '',
    cert_file_name: f.cert_file_name || '',
    cert_password: '',
    cert_expires_at: f.cert_expires_at ? String(f.cert_expires_at).slice(0, 10) : '',
    has_certificate: Boolean(f.has_certificate),
    remove_certificate: false,
    smtp_host: f.smtp_host || '',
    smtp_port: Number(f.smtp_port) || 587,
    smtp_secure: f.smtp_secure !== undefined ? Boolean(f.smtp_secure) : true,
    smtp_user: f.smtp_user || '',
    smtp_password: '',
    has_smtp_password: Boolean(f.has_smtp_password),
    smtp_from_name: f.smtp_from_name || '',
    smtp_from_email: f.smtp_from_email || '',
  }
  logoPreview.value = comp.logo_url || f.logo_url || null
}

watch(
  () => [props.company, props.isEditing, props.isReadOnly],
  () => populateFromCompany(props.company),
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

async function onP12Change(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async () => {
    const result = typeof reader.result === 'string' ? reader.result : ''
    const base64 = result.includes(',') ? result.split(',')[1] || '' : result
    form.value.cert_p12_base64 = base64
    form.value.cert_file_name = file.name
    form.value.remove_certificate = false
    if (form.value.cert_password) {
      await handleInspectCert()
    }
  }
  reader.readAsDataURL(file)
}

async function handleInspectCert() {
  if (!form.value.cert_p12_base64 || !form.value.cert_password) {
    toast.warning('Selecciona el archivo .p12 e ingresa su contraseña para verificar.')
    return
  }
  inspectingCert.value = true
  try {
    const info = await inspectCompanyCert(props.company?.id ?? null, {
      cert_p12_base64: form.value.cert_p12_base64,
      cert_password: form.value.cert_password,
    })
    if (info.expires_at) {
      form.value.cert_expires_at = String(info.expires_at).slice(0, 10)
    }
    form.value.has_certificate = true
    toast.success(
      info.subject_name
        ? `Certificado válido: ${info.subject_name}`
        : 'Certificado .p12 verificado correctamente.',
    )
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'No se pudo validar el certificado .p12 con esa contraseña.'
    toast.error(msg)
  } finally {
    inspectingCert.value = false
  }
}

async function consultarRucCompany() {
  const ruc = form.value.ruc.trim()
  if (ruc.length < 10) {
    toast.warning('Ingresa un RUC válido para consultar.')
    return
  }
  consultingRuc.value = true
  try {
    const res = await CampeonatoApi.players.consultaRegistroCivil(ruc)
    const player = res?.data?.player
    const fullName = player?.full_name || player?.nombre || [player?.names, player?.surnames].filter(Boolean).join(' ')
    if (fullName) {
      if (!form.value.business_name) form.value.business_name = fullName
      if (!form.value.trade_name) form.value.trade_name = fullName
      toast.success('Datos consultados correctamente.')
    } else {
      toast.info(res?.data?.message || 'No se encontraron datos adicionales para este RUC.')
    }
  } catch {
    toast.warning('No se pudo consultar el RUC en este momento.')
  } finally {
    consultingRuc.value = false
  }
}

async function handleSubmit() {
  if (props.isReadOnly) return
  loading.value = true
  errorMsg.value = ''
  try {
    const payload = {
      ruc: form.value.ruc.trim(),
      business_name: form.value.business_name.trim(),
      trade_name: form.value.trade_name.trim(),
      description: form.value.description.trim() || form.value.trade_name.trim(),
      address_matriz: form.value.address_matriz.trim() || undefined,
      phone: form.value.phone.trim() || undefined,
      email: form.value.email.trim() || undefined,
      obligated_accounting: form.value.obligated_accounting,
      special_taxpayer: form.value.special_taxpayer.trim() || undefined,
      tax_regime: form.value.tax_regime,
      sri_environment: form.value.sri_environment,
      auto_send_sri: form.value.auto_send_sri,
      default_establishment: form.value.default_establishment.trim() || '001',
      default_emission_point: form.value.default_emission_point.trim() || '001',
      cert_p12_base64: form.value.cert_p12_base64 || undefined,
      cert_file_name: form.value.cert_file_name || undefined,
      cert_password: form.value.cert_password || undefined,
      cert_expires_at: form.value.cert_expires_at || undefined,
      remove_certificate: form.value.remove_certificate || undefined,
      smtp_host: form.value.smtp_host.trim() || undefined,
      smtp_port: Number(form.value.smtp_port) || 587,
      smtp_secure: form.value.smtp_secure,
      smtp_user: form.value.smtp_user.trim() || undefined,
      smtp_password: form.value.smtp_password || undefined,
      smtp_from_name: form.value.smtp_from_name.trim() || undefined,
      smtp_from_email: form.value.smtp_from_email.trim() || undefined,
    }

    let saved: CompanyItem | null = null
    if (props.isEditing && props.company?.id) {
      saved = await updateCompany(props.company.id, payload)
    } else {
      saved = await createCompany(payload)
    }

    const targetId = saved?.id || props.company?.id
    if (pendingLogoFile.value && targetId) {
      const logoRes = await uploadCompanyLogo(targetId, pendingLogoFile.value)
      if (saved && logoRes?.url) {
        saved.logo_url = logoRes.url
      }
    }

    toast.success(
      props.isEditing ? 'Empresa actualizada correctamente.' : 'Empresa registrada correctamente.',
    )
    emit('saved', saved)
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar la configuración de la empresa.'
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
        badge="CONFIGURACIÓN • EMPRESA Y SRI"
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

      <!-- Sub-tabs -->
      <div class="mb-6 flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
          :class="
            activeTab === tab.id
              ? 'bg-primary text-white'
              : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
          "
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="h-4 w-4" />
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <form @submit.prevent="handleSubmit">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-6">
          <!-- TAB: GENERAL -->
          <div v-show="activeTab === 'general'" class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-subtle bg-app p-4">
              <div class="flex items-center gap-4">
                <div class="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-surface">
                  <img
                    v-if="logoPreview"
                    :src="logoPreview"
                    alt="Logo de la empresa"
                    class="h-full w-full object-contain"
                  />
                  <Building2 v-else class="h-8 w-8 text-text-secondary" />
                </div>
                <div>
                  <h4 class="text-sm font-semibold text-text-primary">Logotipo Institucional</h4>
                  <p class="text-xs text-text-secondary">
                    Se utiliza en el encabezado del RIDE (PDF) y documentos electrónicos.
                  </p>
                  <p class="mt-1 text-xs text-text-secondary">PNG, JPG o WEBP (máx. 5 MB).</p>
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

            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="RUC" required>
                <div class="flex gap-2">
                  <Input
                    v-model="form.ruc"
                    maxlength="13"
                    placeholder="1790011223001"
                    required
                  />
                  <Button
                    v-if="!isReadOnly"
                    type="button"
                    variant="outline"
                    size="sm"
                    :disabled="consultingRuc"
                    @click="consultarRucCompany"
                  >
                    <Search class="h-4 w-4" />
                  </Button>
                </div>
              </FormField>

              <FormField label="Razón Social" required class="md:col-span-2">
                <Input
                  v-model="form.business_name"
                  placeholder="Nombre legal registrado en el SRI"
                  required
                />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Nombre Comercial" required>
                <Input v-model="form.trade_name" placeholder="Nombre comercial" required />
              </FormField>
              <FormField label="Correo Institucional">
                <Input v-model="form.email" type="email" placeholder="facturacion@empresa.com" />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Dirección Matriz" class="md:col-span-2">
                <Input v-model="form.address_matriz" placeholder="Dirección principal de la empresa" />
              </FormField>
              <FormField label="Teléfono">
                <Input v-model="form.phone" placeholder="022998800" />
              </FormField>
            </div>

            <FormField label="Descripción / Actividad Económica">
              <Input v-model="form.description" placeholder="Descripción breve de la empresa" />
            </FormField>
          </div>

          <!-- TAB: FISCAL / SRI -->
          <div v-show="activeTab === 'fiscal'" class="space-y-6">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Ambiente SRI">
                <SearchableSelect v-model="form.sri_environment" :options="SRI_ENVIRONMENT_OPTIONS" :searchable="false" />
              </FormField>
              <FormField label="Régimen Tributario">
                <SearchableSelect v-model="form.tax_regime" :options="TAX_REGIME_OPTIONS" :searchable="false" />
              </FormField>
              <FormField label="Contribuyente Especial (Resolución)">
                <Input v-model="form.special_taxpayer" placeholder="Ej. 5368 (opcional)" />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Establecimiento por Defecto (3 dígitos)">
                <Input v-model="form.default_establishment" maxlength="3" placeholder="001" />
              </FormField>
              <FormField label="Punto de Emisión por Defecto (3 dígitos)">
                <Input v-model="form.default_emission_point" maxlength="3" placeholder="001" />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.obligated_accounting"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Obligado a llevar contabilidad</span>
              </label>

              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.auto_send_sri"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Firmar y enviar automáticamente al SRI al emitir</span>
              </label>
            </div>
          </div>

          <!-- TAB: FIRMA ELECTRÓNICA -->
          <div v-show="activeTab === 'firma'" class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-app p-4">
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-text-primary">Estado del Certificado .p12</span>
                  <Badge :variant="form.has_certificate && !form.remove_certificate ? 'success' : 'neutral'">
                    {{ form.has_certificate && !form.remove_certificate ? 'Cargado' : 'Sin certificado' }}
                  </Badge>
                </div>
                <p class="text-xs text-text-secondary">
                  {{ form.cert_file_name || 'No se ha seleccionado un archivo .p12.' }}
                  <span v-if="form.cert_expires_at"> • Vence: {{ form.cert_expires_at }}</span>
                </p>
              </div>
              <div v-if="!isReadOnly" class="flex items-center gap-2">
                <label class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-medium text-text-primary hover:bg-app">
                  <Upload class="h-4 w-4" />
                  <span>Cargar .p12</span>
                  <input type="file" accept=".p12,.pfx" class="hidden" @change="onP12Change" />
                </label>
                <Button
                  v-if="form.has_certificate && !form.remove_certificate"
                  type="button"
                  variant="outline"
                  size="sm"
                  @click="form.remove_certificate = true; form.cert_p12_base64 = ''"
                >
                  <Trash2 class="h-4 w-4 text-danger" />
                </Button>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Contraseña de la Firma (.p12)">
                <div class="flex gap-2">
                  <Input
                    v-model="form.cert_password"
                    type="password"
                    placeholder="Ingresa la contraseña para actualizar o validar"
                  />
                  <Button
                    v-if="!isReadOnly && form.cert_p12_base64"
                    type="button"
                    variant="outline"
                    :disabled="inspectingCert"
                    @click="handleInspectCert"
                  >
                    Verificar
                  </Button>
                </div>
              </FormField>

              <FormField label="Fecha de Expiración">
                <Input v-model="form.cert_expires_at" type="date" />
              </FormField>
            </div>
          </div>

          <!-- TAB: CORREO SMTP -->
          <div v-show="activeTab === 'correo'" class="space-y-6">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Servidor SMTP (Host)" class="md:col-span-2">
                <Input v-model="form.smtp_host" placeholder="smtp.gmail.com" />
              </FormField>
              <FormField label="Puerto SMTP">
                <Input v-model="form.smtp_port" type="number" placeholder="587" />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Usuario SMTP">
                <Input v-model="form.smtp_user" placeholder="notificaciones@empresa.com" />
              </FormField>
              <FormField label="Contraseña SMTP">
                <Input
                  v-model="form.smtp_password"
                  type="password"
                  :placeholder="form.has_smtp_password ? '•••••••• (Dejar vacío para conservar)' : 'Contraseña de aplicación'"
                />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Nombre del Remitente">
                <Input v-model="form.smtp_from_name" placeholder="Facturación Empresa" />
              </FormField>
              <FormField label="Correo del Remitente">
                <Input v-model="form.smtp_from_email" type="email" placeholder="noreply@empresa.com" />
              </FormField>
            </div>

            <div class="border-t border-border-subtle pt-4">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.smtp_secure"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Usar conexión segura (TLS / SSL)</span>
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
