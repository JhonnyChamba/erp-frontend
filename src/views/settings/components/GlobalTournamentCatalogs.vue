<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Eye, Pencil, Plus, Search, Trash2, Upload, User } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import { CampeonatoApi, uploadPlayerPhoto } from '@/services/campeonato.service'
import { compressImageToWebP } from '@/utils/image-processor'
import { validarCedulaEcuador } from '@/lib/services/ecuador-id'
import { toastService as toast } from '@/lib/services/toast'

export type TournamentCatalogTab =
  | 'referee_guilds'
  | 'global_referees'
  | 'player_classifications'
  | 'demarcations'
  | 'global_players'
  | 'stage_formats'
  | 'competition_types'
  | 'competition_laps'
  | 'tie_breaker_criteria'

interface CatalogRow {
  id: number
  code?: string
  name?: string
  lastName?: string
  description?: string
  acronyms?: string
  identification?: string
  documentType?: string
  isForeigner?: boolean
  birthDate?: string
  ageYears?: number
  ageMonths?: number
  photo?: string
  phone?: string
  email?: string
  address?: string
  gender?: string
  bloodType?: string
  dominantFoot?: string
  jerseyNumber?: number
  demarcationId?: number | string
  playerClassificationId?: number | string
  emergencyContactName?: string
  emergencyContactPhone?: string
  medicalClearanceExpiry?: string
  passOwnerType?: string
  guildId?: number | string
  guild?: { description?: string; acronyms?: string }
  demarcation?: { name?: string }
  playerClassification?: { description?: string }
  category?: string
  zone?: string
  order?: number
  maxPlayers?: number
  formatType?: string
  defaultLaps?: number
  defaultTieBreaker?: string
  requiresGroups?: boolean
  numberOfLaps?: number
  observation?: string
  isActive?: boolean
}

const props = defineProps<{
  tab: TournamentCatalogTab
}>()

const emit = defineEmits<{
  (e: 'update:formOpen', val: boolean): void
}>()

const items = ref<CatalogRow[]>([])
const guildsList = ref<CatalogRow[]>([])
const demarcationsList = ref<CatalogRow[]>([])
const classificationsList = ref<CatalogRow[]>([])
const loading = ref(false)
const saving = ref(false)
const uploadingPhoto = ref(false)
const consultingCedula = ref(false)

const searchQuery = ref('')
const filterStatus = ref('')
const filterIdentification = ref('')
const filterName = ref('')
const filterLastName = ref('')

const showModal = ref(false)
const isEditing = ref(false)
const isReadOnly = ref(false)
const editingId = ref<number | null>(null)
const formData = ref<Record<string, unknown>>({})

const itemToDelete = ref<CatalogRow | null>(null)
const deleting = ref(false)

watch(showModal, (val) => {
  emit('update:formOpen', val)
})

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const playerDocumentTypeOptions = [
  { value: '05', label: 'Cédula de Identidad (05)' },
  { value: '06', label: 'Pasaporte (06)' },
  { value: '08', label: 'Identificación del Exterior / DNI (08)' },
]

const zoneOptions = [
  { value: 'GOALKEEPER', label: 'Portero' },
  { value: 'DEFENDER', label: 'Defensa' },
  { value: 'MIDFIELDER', label: 'Mediocampo' },
  { value: 'FORWARD', label: 'Delantero' },
]

const dominantFootOptions = [
  { value: 'RIGHT', label: 'Derecho' },
  { value: 'LEFT', label: 'Zurdo' },
  { value: 'BOTH', label: 'Ambidiestro' },
]

const genderOptions = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Femenino' },
]

const statusOptions = [
  { value: '', label: 'Todos los estados' },
  { value: 'true', label: 'Activos' },
  { value: 'false', label: 'Inactivos' },
]

const metaMap: Record<TournamentCatalogTab, { title: string; subtitle: string; entityName: string }> = {
  global_players: {
    title: 'Futbolistas',
    subtitle: 'Registro centralizado de futbolistas del sistema.',
    entityName: 'Futbolista',
  },
  referee_guilds: {
    title: 'Gremios y Núcleos Arbitrales',
    subtitle: 'Catálogo global de asociaciones, colegios y núcleos arbitrales.',
    entityName: 'Gremio Arbitral',
  },
  global_referees: {
    title: 'Árbitros',
    subtitle: 'Registro centralizado de jueces y colegiados deportivos.',
    entityName: 'Árbitro',
  },
  player_classifications: {
    title: 'Clasificación Global de Futbolistas',
    subtitle: 'Catálogo maestro de clasificaciones deportivas.',
    entityName: 'Clasificación',
  },
  demarcations: {
    title: 'Demarcaciones y Posiciones en Campo',
    subtitle: 'Catálogo global de zonas y demarcaciones tácticas de juego.',
    entityName: 'Demarcación',
  },
  stage_formats: {
    title: 'Formatos de Disputa del Campeonato',
    subtitle: 'Catálogo global de modalidades de juego.',
    entityName: 'Formato de Disputa',
  },
  competition_types: {
    title: 'Tipos Principales de Competencia',
    subtitle: 'Catálogo global de modalidades y sistemas de disputa deportiva.',
    entityName: 'Tipo de Competencia',
  },
  competition_laps: {
    title: 'Vueltas y Modalidades de Juego',
    subtitle: 'Catálogo global de ruedas y vueltas reglamentarias.',
    entityName: 'Modalidad de Vueltas',
  },
  tie_breaker_criteria: {
    title: 'Criterios de Desempate del Campeonato',
    subtitle: 'Catálogo global de criterios para dirimir empates.',
    entityName: 'Criterio de Desempate',
  },
}

const currentMeta = computed(() => metaMap[props.tab] || metaMap.global_players)

const guildOptions = computed(() => [
  { value: '', label: 'Sin gremio asignado' },
  ...guildsList.value.map((g) => ({ value: String(g.id), label: g.description || g.name || '' })),
])

const demarcationOptions = computed(() => [
  { value: '', label: 'Seleccionar demarcación...' },
  ...demarcationsList.value.map((d) => ({ value: String(d.id), label: d.name || '' })),
])

const classificationOptions = computed(() => [
  { value: '', label: 'Seleccionar clasificación...' },
  ...classificationsList.value.map((c) => ({ value: String(c.id), label: c.description || '' })),
])

const isCedulaType = computed(
  () => !formData.value.documentType || formData.value.documentType === '05',
)

function strField(key: string): string {
  const val = formData.value[key]
  return val !== undefined && val !== null ? String(val) : ''
}

function setField(key: string, val: unknown) {
  formData.value[key] = val
}

function calculateAge(birthDateStr?: string | null): { years: number; months: number } | null {
  if (!birthDateStr) return null
  const bDate = new Date(birthDateStr)
  if (Number.isNaN(bDate.getTime())) return null
  const now = new Date()
  let years = now.getFullYear() - bDate.getFullYear()
  let months = (now.getFullYear() - bDate.getFullYear()) * 12 + (now.getMonth() - bDate.getMonth())
  const mDiff = now.getMonth() - bDate.getMonth()
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < bDate.getDate())) years--
  if (now.getDate() < bDate.getDate()) months--
  return { years: Math.max(0, years), months: Math.max(0, months) }
}

function onBirthDateChange() {
  const calc = calculateAge(strField('birthDate'))
  if (calc) {
    formData.value.ageYears = calc.years
    formData.value.ageMonths = calc.months
  }
}

function onIdentificationInput(val: string | number) {
  if (!isCedulaType.value) {
    formData.value.identification = String(val)
    return
  }
  formData.value.identification = String(val).replace(/\D/g, '').slice(0, 10)
}

async function consultarCedulaRegistroCivil() {
  if (!isCedulaType.value) {
    toast.info('La consulta oficial aplica únicamente para Cédula de Identidad (Ecuador).')
    return
  }
  const ident = strField('identification').trim()
  if (!ident) {
    toast.warning('Ingresa el número de cédula para consultar.')
    return
  }
  if (!validarCedulaEcuador(ident)) {
    toast.error('La cédula ingresada no es válida.')
    return
  }
  try {
    consultingCedula.value = true
    const res = await CampeonatoApi.players.consultaRegistroCivil(ident)
    const data = res.data
    if (data?.exists && data?.player) {
      const p = data.player
      if (p.name) formData.value.name = p.name
      if (p.lastName) formData.value.lastName = p.lastName
      if (p.code) formData.value.code = p.code
      if (p.birthDate) {
        formData.value.birthDate = String(p.birthDate).slice(0, 10)
        onBirthDateChange()
      }
      if (p.photo) formData.value.photo = p.photo
      if (p.gender) formData.value.gender = p.gender
      if (p.demarcationId) formData.value.demarcationId = String(p.demarcationId)
      if (p.playerClassificationId) {
        formData.value.playerClassificationId = String(p.playerClassificationId)
      }
      if (p.dominantFoot) formData.value.dominantFoot = p.dominantFoot
      if (p.bloodType) formData.value.bloodType = p.bloodType
      if (p.phone) formData.value.phone = p.phone
      if (p.email) formData.value.email = p.email
      if (p.address || p.direccion || p.domicilio) {
        formData.value.address = p.address || p.direccion || p.domicilio
      }
      toast.success(`Datos cargados: ${p.name || ''} ${p.lastName || ''}`.trim())
      return
    }
    toast.info('Cédula verificada. Puedes ingresar los datos manualmente.')
  } catch {
    toast.error('Error al realizar la consulta de la cédula.')
  } finally {
    consultingCedula.value = false
  }
}

async function onPhotoSelected(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    uploadingPhoto.value = true
    const { file: compressed } = await compressImageToWebP(file, {
      maxWidth: 800,
      maxHeight: 1000,
      quality: 0.85,
    })
    const url = await uploadPlayerPhoto(compressed)
    formData.value.photo = url
    toast.success('Foto cargada exitosamente.')
  } catch {
    toast.error('Error al procesar la fotografía.')
  } finally {
    uploadingPhoto.value = false
  }
}

async function loadData() {
  try {
    loading.value = true
    const query: Record<string, string | number | undefined> = {
      limit: 100,
      search: searchQuery.value.trim() || undefined,
    }
    if (props.tab === 'global_players') {
      query.global = 'true'
      query.status = filterStatus.value || undefined
      query.identification = filterIdentification.value.trim() || undefined
      query.name = filterName.value.trim() || undefined
      query.lastName = filterLastName.value.trim() || undefined
      const [plRes, dmRes, pcRes] = await Promise.all([
        CampeonatoApi.players.list(query),
        CampeonatoApi.demarcations.list({ limit: 100 }).catch(() => ({ data: { data: [] } })),
        CampeonatoApi.playerClassifications.list({ limit: 100 }).catch(() => ({ data: { data: [] } })),
      ])
      items.value = plRes.data?.data || []
      demarcationsList.value = dmRes.data?.data || []
      classificationsList.value = pcRes.data?.data || []
    } else if (props.tab === 'referee_guilds') {
      const res = await CampeonatoApi.refereeGuilds.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'global_referees') {
      query.global = 'true'
      const [refRes, gRes] = await Promise.all([
        CampeonatoApi.referees.list(query),
        CampeonatoApi.refereeGuilds.list({ limit: 100 }).catch(() => ({ data: { data: [] } })),
      ])
      items.value = refRes.data?.data || []
      guildsList.value = gRes.data?.data || []
    } else if (props.tab === 'player_classifications') {
      const res = await CampeonatoApi.playerClassifications.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'demarcations') {
      const res = await CampeonatoApi.demarcations.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'stage_formats') {
      const res = await CampeonatoApi.stageFormats.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'competition_types') {
      const res = await CampeonatoApi.competitionTypes.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'competition_laps') {
      const res = await CampeonatoApi.competitionLaps.list(query)
      items.value = res.data?.data || []
    } else if (props.tab === 'tie_breaker_criteria') {
      const res = await CampeonatoApi.tieBreakerCriteria.list(query)
      items.value = res.data?.data || []
    }
  } catch {
    toast.error('Error al cargar información del catálogo.')
  } finally {
    loading.value = false
  }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    loadData()
  }, 350)
}

async function openCreateModal() {
  isReadOnly.value = false
  isEditing.value = false
  editingId.value = null
  if (props.tab === 'global_players') {
    if (demarcationsList.value.length === 0 || classificationsList.value.length === 0) {
      try {
        const [dmRes, pcRes] = await Promise.all([
          CampeonatoApi.demarcations.list({ limit: 100 }),
          CampeonatoApi.playerClassifications.list({ limit: 100 }),
        ])
        demarcationsList.value = dmRes.data?.data || []
        classificationsList.value = pcRes.data?.data || []
      } catch {
        // ignore
      }
    }
    formData.value = {
      documentType: '05',
      isActive: true,
      dominantFoot: 'RIGHT',
      gender: 'M',
      demarcationId: '',
      playerClassificationId: '',
      passOwnerType: 'PLAYER',
    }
  } else if (props.tab === 'global_referees') {
    if (guildsList.value.length === 0) {
      try {
        const gRes = await CampeonatoApi.refereeGuilds.list({ limit: 100 })
        guildsList.value = gRes.data?.data || []
      } catch {
        // ignore
      }
    }
    formData.value = { isActive: true, guildId: '' }
  } else if (props.tab === 'demarcations') {
    formData.value = { zone: 'DEFENDER', maxPlayers: 0, order: items.value.length + 1 }
  } else if (props.tab === 'competition_laps') {
    formData.value = { description: '', code: '', numberOfLaps: 1, observation: '', isActive: true }
  } else {
    formData.value = { description: '', code: '', observation: '', isActive: true }
  }
  showModal.value = true
}

function populateFormForItem(item: CatalogRow) {
  formData.value = {
    ...item,
    demarcationId: item.demarcationId ? String(item.demarcationId) : '',
    playerClassificationId: item.playerClassificationId ? String(item.playerClassificationId) : '',
    guildId: item.guildId ? String(item.guildId) : '',
  }
  if (props.tab === 'global_players') {
    if (!formData.value.documentType) {
      formData.value.documentType = item.isForeigner ? '06' : '05'
    }
    if (item.birthDate) {
      formData.value.birthDate = String(item.birthDate).slice(0, 10)
      onBirthDateChange()
    }
  }
}

function openViewModal(item: CatalogRow) {
  isReadOnly.value = true
  isEditing.value = true
  editingId.value = item.id
  populateFormForItem(item)
  showModal.value = true
}

function openEditModal(item: CatalogRow) {
  isReadOnly.value = false
  isEditing.value = true
  editingId.value = item.id
  populateFormForItem(item)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  formData.value = {}
  isReadOnly.value = false
  isEditing.value = false
  editingId.value = null
}

const catalogDtoFields = ['description', 'code', 'observation', 'isActive']
const dtoFieldsByTab: Record<TournamentCatalogTab, string[]> = {
  global_players: [
    'code', 'ageYears', 'ageMonths', 'demarcationId', 'playerClassificationId', 'name',
    'lastName', 'identification', 'isForeigner', 'birthDate', 'gender', 'jerseyNumber',
    'address', 'phone', 'email', 'photo', 'bloodType', 'dominantFoot',
    'emergencyContactName', 'emergencyContactPhone', 'medicalClearanceExpiry', 'isActive',
    'currentTeamId', 'passOwnerType', 'passOwnerTeamId',
  ],
  referee_guilds: ['description', 'acronyms', 'isActive'],
  global_referees: [
    'name', 'lastName', 'identification', 'guildId', 'phone', 'email', 'category', 'isActive',
  ],
  player_classifications: catalogDtoFields,
  demarcations: ['name', 'code', 'zone', 'order', 'maxPlayers'],
  stage_formats: [
    'name', 'code', 'description', 'formatType', 'defaultLaps', 'defaultTieBreaker',
    'requiresGroups', 'isActive',
  ],
  competition_types: catalogDtoFields,
  competition_laps: [...catalogDtoFields, 'numberOfLaps'],
  tie_breaker_criteria: catalogDtoFields,
}
const emptyAsNullFields = ['email', 'birthDate', 'medicalClearanceExpiry']

async function submitForm() {
  if (isReadOnly.value) return
  try {
    saving.value = true
    const allowed = dtoFieldsByTab[props.tab] || []
    const payload: Record<string, unknown> = {}
    for (const key of allowed) {
      const value = formData.value[key]
      if (value === undefined) continue
      if (value === '') {
        if (isEditing.value) {
          payload[key] = key.endsWith('Id') || emptyAsNullFields.includes(key) ? null : ''
        }
        continue
      }
      payload[key] = key.endsWith('Id') && value !== null ? Number(value) : value
    }

    if (!isEditing.value && allowed.includes('isActive')) {
      payload.isActive = true
    }

    if (props.tab === 'global_players') {
      if (!formData.value.birthDate) {
        toast.error('La fecha de nacimiento es obligatoria.')
        return
      }
      const email = strField('email').trim()
      if (email && !EMAIL_REGEX.test(email)) {
        toast.error('Ingresa un correo electrónico válido.')
        return
      }
      if (email) payload.email = email
      payload.isForeigner =
        formData.value.documentType === '06' || formData.value.documentType === '08'
      const calc = calculateAge(strField('birthDate'))
      if (calc) {
        payload.ageYears = calc.years
        payload.ageMonths = calc.months
      }
      if (!payload.code) delete payload.code
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.players.update(editingId.value, payload)
      } else {
        await CampeonatoApi.players.create(payload)
      }
    } else if (props.tab === 'referee_guilds') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.refereeGuilds.update(editingId.value, payload)
      } else {
        await CampeonatoApi.refereeGuilds.create(payload)
      }
    } else if (props.tab === 'global_referees') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.referees.update(editingId.value, payload)
      } else {
        await CampeonatoApi.referees.create(payload)
      }
    } else if (props.tab === 'player_classifications') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.playerClassifications.update(editingId.value, payload)
      } else {
        await CampeonatoApi.playerClassifications.create(payload)
      }
    } else if (props.tab === 'demarcations') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.demarcations.update(editingId.value, payload)
      } else {
        await CampeonatoApi.demarcations.create(payload)
      }
    } else if (props.tab === 'stage_formats') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.stageFormats.update(editingId.value, payload)
      } else {
        await CampeonatoApi.stageFormats.create(payload)
      }
    } else if (props.tab === 'competition_types') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.competitionTypes.update(editingId.value, payload)
      } else {
        await CampeonatoApi.competitionTypes.create(payload)
      }
    } else if (props.tab === 'competition_laps') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.competitionLaps.update(editingId.value, payload)
      } else {
        await CampeonatoApi.competitionLaps.create(payload)
      }
    } else if (props.tab === 'tie_breaker_criteria') {
      if (isEditing.value && editingId.value) {
        await CampeonatoApi.tieBreakerCriteria.update(editingId.value, payload)
      } else {
        await CampeonatoApi.tieBreakerCriteria.create(payload)
      }
    }

    toast.success(
      isEditing.value ? 'Registro actualizado exitosamente.' : 'Registro creado exitosamente.',
    )
    closeModal()
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar el registro.'
    toast.error(msg)
  } finally {
    saving.value = false
  }
}

async function confirmDelete() {
  if (!itemToDelete.value) return
  deleting.value = true
  try {
    const id = itemToDelete.value.id
    if (props.tab === 'global_players') {
      await CampeonatoApi.players.delete(id, undefined, { global: true })
    } else if (props.tab === 'referee_guilds') {
      await CampeonatoApi.refereeGuilds.delete(id)
    } else if (props.tab === 'global_referees') {
      await CampeonatoApi.referees.delete(id, undefined, { global: true })
    } else if (props.tab === 'player_classifications') {
      await CampeonatoApi.playerClassifications.delete(id)
    } else if (props.tab === 'demarcations') {
      await CampeonatoApi.demarcations.delete(id)
    } else if (props.tab === 'stage_formats') {
      await CampeonatoApi.stageFormats.delete(id)
    } else if (props.tab === 'competition_types') {
      await CampeonatoApi.competitionTypes.delete(id)
    } else if (props.tab === 'competition_laps') {
      await CampeonatoApi.competitionLaps.delete(id)
    } else if (props.tab === 'tie_breaker_criteria') {
      await CampeonatoApi.tieBreakerCriteria.delete(id)
    }
    toast.success('Registro eliminado exitosamente.')
    itemToDelete.value = null
    await loadData()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al eliminar el registro.'
    toast.error(msg)
  } finally {
    deleting.value = false
  }
}

function rowMenuItems(item: CatalogRow): UiActionMenuItem[] {
  return [
    { label: 'Ver Detalle', icon: Eye, onClick: () => openViewModal(item) },
    { label: 'Editar', icon: Pencil, onClick: () => openEditModal(item) },
    { divider: true },
    {
      label: 'Eliminar',
      icon: Trash2,
      danger: true,
      onClick: () => {
        itemToDelete.value = item
      },
    },
  ]
}

function getZoneLabel(zone?: string): string {
  const map: Record<string, string> = {
    GOALKEEPER: 'Portero',
    DEFENDER: 'Defensa',
    MIDFIELDER: 'Mediocampo',
    FORWARD: 'Delantero',
  }
  return (zone && map[zone]) || zone || 'General'
}

watch(
  () => props.tab,
  () => {
    closeModal()
    searchQuery.value = ''
    filterStatus.value = ''
    filterIdentification.value = ''
    filterName.value = ''
    filterLastName.value = ''
    loadData()
  },
)

onMounted(loadData)
const catalogColumns = computed<DataTableColumn[]>(() => [
  { key: 'name', label: 'Nombre / Descripción' },
  {
    key: 'code',
    label:
      props.tab === 'global_players' || props.tab === 'global_referees'
        ? 'Identificación'
        : 'Código / Siglas',
  },
  { key: 'detail', label: 'Detalle' },
  { key: 'isActive', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
])
</script>

<template>
  <div class="space-y-6">
    <!-- FORM VIEW -->
    <div v-if="showModal" id="form-page" class="rounded-xl border border-border-subtle bg-surface p-6">
      <FormHeader
        badge="CATÁLOGOS DEPORTIVOS"
        :title="
          isReadOnly
            ? `Detalle de ${currentMeta.entityName}`
            : isEditing
              ? `Editar ${currentMeta.entityName}`
              : `Nuevo ${currentMeta.entityName}`
        "
        :is-read-only="isReadOnly"
        @back="closeModal"
      />

      <form @submit.prevent="submitForm">
        <fieldset :disabled="isReadOnly" class="min-w-0 border-0 p-0 m-0 space-y-5">
          <!-- GLOBAL PLAYERS -->
          <template v-if="tab === 'global_players'">
            <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-subtle bg-app p-4">
              <div class="flex items-center gap-4">
                <div class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-surface">
                  <img
                    v-if="strField('photo')"
                    :src="strField('photo')"
                    alt="Foto"
                    class="h-full w-full object-cover"
                  />
                  <User v-else class="h-7 w-7 text-text-secondary" />
                </div>
                <div>
                  <h4 class="text-sm font-semibold text-text-primary">Fotografía del Futbolista</h4>
                  <p class="text-xs text-text-secondary">Se optimiza automáticamente a WebP.</p>
                </div>
              </div>
              <label
                v-if="!isReadOnly"
                class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-medium text-text-primary hover:bg-app"
              >
                <Upload class="h-4 w-4" />
                <span>{{ uploadingPhoto ? 'Subiendo...' : 'Subir Foto' }}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  class="hidden"
                  @change="onPhotoSelected"
                />
              </label>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Tipo de Documento">
                <SearchableSelect
                  :model-value="strField('documentType') || '05'"
                  :options="playerDocumentTypeOptions"
                  :searchable="false"
                  @update:model-value="(v) => setField('documentType', v)"
                />
              </FormField>
              <FormField label="Identificación" required>
                <div class="flex gap-2">
                  <Input
                    :model-value="strField('identification')"
                    placeholder="Cédula o pasaporte"
                    required
                    @update:model-value="onIdentificationInput"
                  />
                  <Button
                    v-if="!isReadOnly && isCedulaType"
                    type="button"
                    variant="outline"
                    size="sm"
                    :disabled="consultingCedula"
                    @click="consultarCedulaRegistroCivil"
                  >
                    <Search class="h-4 w-4" />
                  </Button>
                </div>
              </FormField>
              <FormField label="Fecha de Nacimiento" required>
                <Input
                  :model-value="strField('birthDate')"
                  type="date"
                  required
                  @update:model-value="(v) => { setField('birthDate', v); onBirthDateChange() }"
                />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Nombres" required>
                <Input
                  :model-value="strField('name')"
                  required
                  @update:model-value="(v) => setField('name', v)"
                />
              </FormField>
              <FormField label="Apellidos" required>
                <Input
                  :model-value="strField('lastName')"
                  required
                  @update:model-value="(v) => setField('lastName', v)"
                />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
              <FormField label="Demarcación">
                <SearchableSelect
                  :model-value="strField('demarcationId')"
                  :options="demarcationOptions"
                  @update:model-value="(v) => setField('demarcationId', v)"
                />
              </FormField>
              <FormField label="Clasificación">
                <SearchableSelect
                  :model-value="strField('playerClassificationId')"
                  :options="classificationOptions"
                  @update:model-value="(v) => setField('playerClassificationId', v)"
                />
              </FormField>
              <FormField label="Pie Dominante">
                <SearchableSelect
                  :model-value="strField('dominantFoot') || 'RIGHT'"
                  :options="dominantFootOptions"
                  :searchable="false"
                  @update:model-value="(v) => setField('dominantFoot', v)"
                />
              </FormField>
              <FormField label="Género">
                <SearchableSelect
                  :model-value="strField('gender') || 'M'"
                  :options="genderOptions"
                  :searchable="false"
                  @update:model-value="(v) => setField('gender', v)"
                />
              </FormField>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Teléfono">
                <Input
                  :model-value="strField('phone')"
                  @update:model-value="(v) => setField('phone', String(v).replace(/\D/g, '').slice(0, 12))"
                />
              </FormField>
              <FormField label="Correo Electrónico">
                <Input
                  :model-value="strField('email')"
                  type="email"
                  @update:model-value="(v) => setField('email', v)"
                />
              </FormField>
              <FormField label="Dirección">
                <Input
                  :model-value="strField('address')"
                  @update:model-value="(v) => setField('address', v)"
                />
              </FormField>
            </div>
          </template>

          <!-- REFEREE GUILDS -->
          <template v-else-if="tab === 'referee_guilds'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Nombre / Descripción" required class="md:col-span-2">
                <Input
                  :model-value="strField('description')"
                  required
                  @update:model-value="(v) => setField('description', v)"
                />
              </FormField>
              <FormField label="Siglas / Acrónimo">
                <Input
                  :model-value="strField('acronyms')"
                  @update:model-value="(v) => setField('acronyms', v)"
                />
              </FormField>
            </div>
          </template>

          <!-- GLOBAL REFEREES -->
          <template v-else-if="tab === 'global_referees'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Cédula / Identificación" required>
                <Input
                  :model-value="strField('identification')"
                  required
                  @update:model-value="(v) => setField('identification', v)"
                />
              </FormField>
              <FormField label="Nombres" required>
                <Input
                  :model-value="strField('name')"
                  required
                  @update:model-value="(v) => setField('name', v)"
                />
              </FormField>
              <FormField label="Apellidos" required>
                <Input
                  :model-value="strField('lastName')"
                  required
                  @update:model-value="(v) => setField('lastName', v)"
                />
              </FormField>
            </div>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Gremio Arbitral">
                <SearchableSelect
                  :model-value="strField('guildId')"
                  :options="guildOptions"
                  @update:model-value="(v) => setField('guildId', v)"
                />
              </FormField>
              <FormField label="Teléfono">
                <Input
                  :model-value="strField('phone')"
                  @update:model-value="(v) => setField('phone', v)"
                />
              </FormField>
              <FormField label="Correo Electrónico">
                <Input
                  :model-value="strField('email')"
                  type="email"
                  @update:model-value="(v) => setField('email', v)"
                />
              </FormField>
            </div>
          </template>

          <!-- DEMARCATIONS -->
          <template v-else-if="tab === 'demarcations'">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Código" required>
                <Input
                  :model-value="strField('code')"
                  required
                  @update:model-value="(v) => setField('code', v)"
                />
              </FormField>
              <FormField label="Nombre" required>
                <Input
                  :model-value="strField('name')"
                  required
                  @update:model-value="(v) => setField('name', v)"
                />
              </FormField>
              <FormField label="Zona Táctica">
                <SearchableSelect
                  :model-value="strField('zone') || 'DEFENDER'"
                  :options="zoneOptions"
                  :searchable="false"
                  @update:model-value="(v) => setField('zone', v)"
                />
              </FormField>
            </div>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Orden">
                <Input
                  :model-value="strField('order')"
                  type="number"
                  @update:model-value="(v) => setField('order', Number(v))"
                />
              </FormField>
              <FormField label="Máximo de Jugadores">
                <Input
                  :model-value="strField('maxPlayers')"
                  type="number"
                  @update:model-value="(v) => setField('maxPlayers', Number(v))"
                />
              </FormField>
            </div>
          </template>

          <!-- GENERIC CATALOGS -->
          <template v-else>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Código">
                <Input
                  :model-value="strField('code')"
                  @update:model-value="(v) => setField('code', v)"
                />
              </FormField>
              <FormField label="Descripción" required class="md:col-span-2">
                <Input
                  :model-value="strField('description')"
                  required
                  @update:model-value="(v) => setField('description', v)"
                />
              </FormField>
            </div>
            <div v-if="tab === 'competition_laps'" class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Número de Vueltas" required>
                <Input
                  :model-value="strField('numberOfLaps')"
                  type="number"
                  min="1"
                  required
                  @update:model-value="(v) => setField('numberOfLaps', Number(v))"
                />
              </FormField>
            </div>
            <FormField label="Observación">
              <Input
                :model-value="strField('observation')"
                @update:model-value="(v) => setField('observation', v)"
              />
            </FormField>
          </template>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="saving"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar'"
          @cancel="closeModal"
        />
      </form>
    </div>

    <!-- LIST VIEW -->
    <div v-else class="rounded-xl border border-border-subtle bg-surface p-6">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-semibold text-text-primary">{{ currentMeta.title }}</h3>
          <p class="text-xs text-text-secondary">{{ currentMeta.subtitle }}</p>
        </div>
        <Button @click="openCreateModal">
          <Plus class="h-4 w-4" />
          <span>Nuevo {{ currentMeta.entityName }}</span>
        </Button>
      </div>

      <!-- Filters -->
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <div class="min-w-60 flex-1">
          <Input
            v-model="searchQuery"
            placeholder="Buscar en el catálogo..."
            @input="onSearchInput"
          />
        </div>
        <div v-if="tab === 'global_players'" class="w-44">
          <SearchableSelect
            v-model="filterStatus"
            :options="statusOptions"
            placeholder="Estado..."
            search-placeholder="Buscar estado..."
            @update:model-value="loadData"
          />
        </div>
        <Button variant="outline" :disabled="loading" @click="loadData">
          <Search class="h-4 w-4" />
          <span>Actualizar</span>
        </Button>
      </div>

      <!-- Table -->
      <DataTable
        :columns="catalogColumns"
        :items="items"
        :loading="loading"
        empty-title="Sin registros"
        empty-description="No hay registros en este catálogo."
      >
        <template #cell-code="{ item: row }">
          <span class="font-mono text-xs text-text-primary">
            {{ row.identification || row.code || row.acronyms || '—' }}
          </span>
        </template>
        <template #cell-name="{ item: row }">
          <div class="flex items-center gap-2 font-medium text-text-primary">
            <img
              v-if="row.photo"
              :src="row.photo"
              alt="Foto"
              class="h-7 w-7 rounded-full border border-border-subtle object-cover"
            />
            <span>
              {{
                row.name && row.lastName
                  ? `${row.name} ${row.lastName}`
                  : row.description || row.name || '—'
              }}
            </span>
          </div>
        </template>
        <template #cell-detail="{ item: row }">
          <span class="text-xs text-text-secondary">
            <template v-if="tab === 'demarcations'">{{ getZoneLabel(row.zone) }}</template>
            <template v-else-if="tab === 'global_referees'">
              {{ row.guild?.description || row.email || '—' }}
            </template>
            <template v-else-if="tab === 'global_players'">
              {{ row.demarcation?.name || row.email || '—' }}
            </template>
            <template v-else-if="tab === 'competition_laps'">
              {{ row.numberOfLaps || 1 }} vuelta(s)
            </template>
            <template v-else>{{ row.observation || '—' }}</template>
          </span>
        </template>
        <template #cell-isActive="{ item: row }">
          <Badge :variant="row.isActive !== false ? 'success' : 'danger'">
            {{ row.isActive !== false ? 'Activo' : 'Inactivo' }}
          </Badge>
        </template>
        <template #cell-actions="{ item: row }">
          <ActionMenu :items="rowMenuItems(row)" />
        </template>
      </DataTable>
    </div>

    <ConfirmDialog
      :open="Boolean(itemToDelete)"
      title="Eliminar registro"
      :message="`¿Estás seguro de eliminar '${itemToDelete?.description || itemToDelete?.name || ''}'?`"
      confirm-label="Eliminar"
      :loading="deleting"
      @cancel="itemToDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
