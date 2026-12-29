<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileCheck2,
  KeyRound,
  Layers,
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
  getCompanyModules,
  inspectCompanyCert,
  updateCompany,
  updateCompanyModules,
  type CompanyItem,
  type ModuleItem,
  type SubModuleItem,
} from '@/services/config.service'
import { useAuthStore } from '@/stores/auth.store'
import { getActiveCompanyId } from '@/lib/services/company-context'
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
  modules?: ModuleItem[]
  subModules?: SubModuleItem[]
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

const tabs = computed<{ id: CompanyFormTab; label: string; icon: typeof Building2 }[]>(() => {
  const base: { id: CompanyFormTab; label: string; icon: typeof Building2 }[] = [
    { id: 'general', label: 'Datos Generales', icon: Building2 },
    { id: 'fiscal', label: 'Fiscal / SRI', icon: FileCheck2 },
    { id: 'firma', label: 'Firma Electrónica', icon: KeyRound },
    { id: 'correo', label: 'Correo SMTP', icon: Mail },
  ]
  if ((props.modules?.length ?? 0) > 0) {
    base.push({ id: 'suscripcion', label: 'Suscripción', icon: CreditCard })
  }
  return base
})

// Estado de Módulos y Submódulos (Suscripción)
const subModuleSearch = ref('')
const expandedSubModules = ref<Record<number, boolean>>({})
const selectedModuleIds = ref<number[]>([])
const selectedSubModuleIds = ref<number[]>([])
const subscriptionDirty = ref(false)
const loadingSubscription = ref(false)

function getSubModulesForModule(modId: number): SubModuleItem[] {
  return (props.subModules || []).filter(
    (sm) =>
      Number(sm.moduleId) === Number(modId) &&
      sm.enabled !== false &&
      !/[?&]tab=(modules|submodules|subscriptions|taxes|document_types)(&|$)/i.test(sm.url_desc || ''),
  )
}

const activeCatalogModules = computed(() =>
  (props.modules || []).filter((m) => m.enabled !== false),
)

const filteredSubscriptionModules = computed(() => {
  const q = subModuleSearch.value.trim().toLowerCase()
  if (!q) return activeCatalogModules.value
  return activeCatalogModules.value.filter((mod) => {
    if (String(mod.description || '').toLowerCase().includes(q)) return true
    return getSubModulesForModule(mod.id).some((sm) =>
      String(sm.description || '').toLowerCase().includes(q),
    )
  })
})

function isSubscriptionModuleExpanded(modId: number): boolean {
  if (subModuleSearch.value.trim().length > 0) return true
  return Boolean(expandedSubModules.value[modId])
}

function toggleSubscriptionAccordion(modId: number) {
  expandedSubModules.value = {
    ...expandedSubModules.value,
    [modId]: !expandedSubModules.value[modId],
  }
}

function getSubscriptionModuleCounts(modId: number): { selected: number; total: number } {
  const subs = getSubModulesForModule(modId)
  const selected = subs.filter((sm) => selectedSubModuleIds.value.includes(sm.id)).length
  return { selected, total: subs.length }
}

function toggleSubscriptionModule(modId: number) {
  if (props.isReadOnly) return
  subscriptionDirty.value = true
  const idx = selectedModuleIds.value.indexOf(modId)
  const childIds = getSubModulesForModule(modId).map((sm) => sm.id)
  if (idx >= 0) {
    selectedModuleIds.value.splice(idx, 1)
    selectedSubModuleIds.value = selectedSubModuleIds.value.filter((id) => !childIds.includes(id))
  } else {
    selectedModuleIds.value.push(modId)
    for (const id of childIds) {
      if (!selectedSubModuleIds.value.includes(id)) selectedSubModuleIds.value.push(id)
    }
  }
}

function toggleSubscriptionSubModule(subMod: SubModuleItem) {
  if (props.isReadOnly) return
  subscriptionDirty.value = true
  const idx = selectedSubModuleIds.value.indexOf(subMod.id)
  if (idx >= 0) {
    selectedSubModuleIds.value.splice(idx, 1)
  } else {
    selectedSubModuleIds.value.push(subMod.id)
    if (subMod.moduleId && !selectedModuleIds.value.includes(subMod.moduleId)) {
      selectedModuleIds.value.push(subMod.moduleId)
    }
  }
}

function toggleAllSubscriptionModules(checked: boolean) {
  if (props.isReadOnly) return
  subscriptionDirty.value = true
  if (checked) {
    selectedModuleIds.value = activeCatalogModules.value.map((m) => m.id)
    const subIds: number[] = []
    for (const m of activeCatalogModules.value) {
      for (const sm of getSubModulesForModule(m.id)) {
        subIds.push(sm.id)
      }
    }
    selectedSubModuleIds.value = subIds
  } else {
    selectedModuleIds.value = []
    selectedSubModuleIds.value = []
  }
}

async function loadCompanySubscriptionModules(companyId: number) {
  if ((props.modules?.length ?? 0) === 0) return
  loadingSubscription.value = true
  try {
    const res = await getCompanyModules(companyId)
    selectedModuleIds.value = Array.isArray(res?.moduleIds) ? res.moduleIds.map(Number) : []
    selectedSubModuleIds.value = Array.isArray(res?.subModuleIds)
      ? res.subModuleIds.map(Number)
      : []
  } catch {
    // Silencioso: si no tiene módulos asignados aún, queda vacía
  } finally {
    loadingSubscription.value = false
  }
}

const headerTitle = computed(() => {
  if (props.isReadOnly) return 'Detalle de Empresa'
  return props.isEditing ? 'Editar Empresa y Configuración SRI' : 'Registrar Nueva Empresa'
})

const certExpiryAlert = computed(() => {
  if (!form.value.cert_expires_at || form.value.remove_certificate) return null
  const exp = new Date(`${String(form.value.cert_expires_at).slice(0, 10)}T23:59:59`)
  if (Number.isNaN(exp.getTime())) return null
  const diffDays = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) {
    return {
      kind: 'expired' as const,
      days: diffDays,
      message: `La firma electrónica caducó el ${form.value.cert_expires_at}. No podrás emitir comprobantes hasta renovarla.`,
    }
  }
  if (diffDays <= 30) {
    return {
      kind: 'expiring' as const,
      days: diffDays,
      message: `La firma electrónica vence en ${diffDays} día(s) (${form.value.cert_expires_at}). Renuévala pronto para evitar interrupciones.`,
    }
  }
  return null
})

function populateFromCompany(comp: CompanyItem | null) {
  errorMsg.value = ''
  activeTab.value = 'general'
  pendingLogoFile.value = null
  subModuleSearch.value = ''
  expandedSubModules.value = {}
  selectedModuleIds.value = []
  selectedSubModuleIds.value = []
  subscriptionDirty.value = false
  if (!comp) {
    form.value = initialCompanyForm()
    logoPreview.value = null
    return
  }
  void loadCompanySubscriptionModules(comp.id)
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
    retention_agent: f.retention_agent || '',
    tax_regime: f.tax_regime || 'GENERAL',
    sri_environment: f.sri_environment || '1',
    auto_send_sri: Boolean(f.auto_send_sri),
    auto_send_email: f.auto_send_email !== false,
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
      retention_agent: form.value.retention_agent.trim() || undefined,
      tax_regime: form.value.tax_regime,
      sri_environment: form.value.sri_environment,
      auto_send_sri: form.value.auto_send_sri,
      auto_send_email: form.value.auto_send_email,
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

    const shouldSyncSubscription =
      Boolean(targetId) &&
      (props.modules?.length ?? 0) > 0 &&
      (subscriptionDirty.value ||
        (!props.isEditing &&
          (selectedModuleIds.value.length > 0 || selectedSubModuleIds.value.length > 0)))

    if (shouldSyncSubscription && targetId) {
      await updateCompanyModules(targetId, {
        moduleIds: selectedModuleIds.value,
        subModuleIds: selectedSubModuleIds.value,
      })
    }

    if (targetId && targetId === getActiveCompanyId()) {
      const authStore = useAuthStore()
      await authStore.fetchCompanyAccess(targetId).catch(() => null)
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

      <div
        v-if="certExpiryAlert"
        class="mb-4 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm"
        :class="
          certExpiryAlert.kind === 'expired'
            ? 'border-danger/30 bg-danger/10 text-danger'
            : 'border-warning/30 bg-warning/10 text-warning'
        "
      >
        <AlertTriangle class="h-4 w-4 shrink-0" />
        <span>{{ certExpiryAlert.message }}</span>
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
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Ambiente SRI">
                <SearchableSelect v-model="form.sri_environment" :options="SRI_ENVIRONMENT_OPTIONS" :searchable="false" />
              </FormField>
              <FormField label="Régimen Tributario">
                <SearchableSelect v-model="form.tax_regime" :options="TAX_REGIME_OPTIONS" :searchable="false" />
              </FormField>
              <FormField label="Contribuyente Especial (Resolución)">
                <Input v-model="form.special_taxpayer" placeholder="Ej. 5368 (opcional)" />
              </FormField>
              <FormField label="Agente de Retención (Resolución SRI)">
                <Input v-model="form.retention_agent" maxlength="20" placeholder="Ej. 1 (opcional)" />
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

            <div class="space-y-3 border-t border-border-subtle pt-4">
              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.smtp_secure"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Usar conexión segura (TLS / SSL)</span>
              </label>

              <label class="flex cursor-pointer items-center gap-3 text-sm text-text-primary">
                <input
                  v-model="form.auto_send_email"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
                <span>Enviar automáticamente el comprobante (RIDE PDF + XML) al correo del comprador cuando se autorice</span>
              </label>
            </div>
          </div>

          <!-- TAB: SUSCRIPCIÓN (Módulos y Submódulos) -->
          <div v-show="activeTab === 'suscripcion'" class="space-y-4">
            <div>
              <h3 class="text-base font-semibold text-text-primary">Módulos y Submódulos</h3>
              <p class="text-xs text-text-secondary">
                Selecciona los módulos y submódulos autorizados para esta empresa
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="relative min-w-56 flex-1">
                <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                <input
                  v-model="subModuleSearch"
                  type="text"
                  :disabled="false"
                  placeholder="Filtrar módulos..."
                  class="h-9.5 w-full rounded-lg border border-border-subtle bg-input pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
                />
              </div>

              <div v-if="!isReadOnly" class="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" @click="toggleAllSubscriptionModules(true)">
                  Marcar todo
                </Button>
                <Button type="button" variant="outline" size="sm" @click="toggleAllSubscriptionModules(false)">
                  Limpiar
                </Button>
              </div>
            </div>

            <div v-if="loadingSubscription" class="py-8 text-center text-sm text-text-secondary">
              Cargando módulos de la suscripción...
            </div>

            <div v-else-if="filteredSubscriptionModules.length > 0" class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div
                v-for="mod in filteredSubscriptionModules"
                :key="mod.id"
                class="rounded-xl border border-border-subtle bg-app p-4"
              >
                <div
                  class="flex cursor-pointer items-center justify-between gap-2"
                  @click="toggleSubscriptionAccordion(mod.id)"
                >
                  <div class="flex min-w-0 items-center gap-2">
                    <Layers class="h-4 w-4 shrink-0 text-text-secondary" />
                    <span class="truncate text-sm font-semibold text-text-primary">
                      {{ mod.description }}
                    </span>
                  </div>

                  <div class="flex shrink-0 items-center gap-2">
                    <span class="rounded-md bg-surface px-2 py-0.5 text-xs text-text-secondary">
                      {{ getSubscriptionModuleCounts(mod.id).selected }}/{{ getSubscriptionModuleCounts(mod.id).total }}
                    </span>

                    <button
                      type="button"
                      role="switch"
                      :aria-checked="selectedModuleIds.includes(mod.id)"
                      :disabled="isReadOnly"
                      class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                      :class="selectedModuleIds.includes(mod.id) ? 'bg-primary' : 'bg-border-subtle'"
                      @click.stop="toggleSubscriptionModule(mod.id)"
                    >
                      <span
                        class="inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform"
                        :class="selectedModuleIds.includes(mod.id) ? 'translate-x-4.5' : 'translate-x-1'"
                      />
                    </button>

                    <button
                      type="button"
                      class="rounded p-0.5 text-text-secondary hover:text-text-primary"
                      @click.stop="toggleSubscriptionAccordion(mod.id)"
                    >
                      <ChevronDown v-if="isSubscriptionModuleExpanded(mod.id)" class="h-4 w-4" />
                      <ChevronRight v-else class="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div v-if="isSubscriptionModuleExpanded(mod.id)" class="mt-3 border-t border-border-subtle pt-2.5">
                  <div v-if="getSubModulesForModule(mod.id).length > 0" class="space-y-1">
                    <label
                      v-for="sm in getSubModulesForModule(mod.id)"
                      :key="sm.id"
                      class="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-xs hover:bg-surface"
                    >
                      <input
                        type="checkbox"
                        class="sr-only"
                        :checked="selectedSubModuleIds.includes(sm.id)"
                        :disabled="isReadOnly"
                        @change="toggleSubscriptionSubModule(sm)"
                      />
                      <span
                        class="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
                        :class="
                          selectedSubModuleIds.includes(sm.id)
                            ? 'border-primary bg-primary text-white'
                            : 'border-border-subtle bg-surface'
                        "
                      >
                        <Check v-if="selectedSubModuleIds.includes(sm.id)" class="h-3 w-3" />
                      </span>
                      <span class="text-text-primary">{{ sm.description }}</span>
                    </label>
                  </div>
                  <p v-else class="text-xs italic text-text-secondary">
                    Sin submódulos asociados.
                  </p>
                </div>
              </div>
            </div>

            <p v-else class="py-8 text-center text-sm text-text-secondary">
              No se encontraron módulos que coincidan con la búsqueda.
            </p>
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
