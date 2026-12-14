<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import { CampeonatoApi } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'

interface TeamRegOption {
  id: number
  team?: { name?: string }
  categoryEdition?: { name?: string }
}

interface PlayerOptionItem {
  id: number
  name?: string
  lastName?: string
  identification?: string
}

interface ClassificationOptionItem {
  id: number
  description?: string
}

const props = defineProps<{
  teamRegistrations: TeamRegOption[]
  players: PlayerOptionItem[]
  classifications: ClassificationOptionItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved'): void
}>()

const selectedTeamRegId = ref('')
const rosterData = ref<{ totalRegistered?: number; maxPlayers?: number } | null>(null)
const loadingRoster = ref(false)
const saving = ref(false)

const rows = ref<
  Array<{
    _uid: string
    playerId: string
    playerClassificationId: string
    jerseyNumber: number | null
    isCaptain: boolean
    carnetCode: string
  }>
>([])

const teamRegOptions = computed(() => [
  { value: '', label: 'Seleccionar equipo inscrito...' },
  ...props.teamRegistrations.map((tr) => ({
    value: String(tr.id),
    label: `${tr.team?.name || 'Equipo'} — ${tr.categoryEdition?.name || 'Categoría'}`,
  })),
])

const playerOptions = computed(() => [
  { value: '', label: 'Seleccionar futbolista...' },
  ...props.players.map((p) => ({
    value: String(p.id),
    label: `${p.identification || ''} - ${p.name || ''} ${p.lastName || ''}`.trim(),
  })),
])

const classificationOptions = computed(() =>
  props.classifications.map((c) => ({
    value: String(c.id),
    label: c.description || '',
  })),
)

async function onTeamSelected() {
  if (!selectedTeamRegId.value) return
  try {
    loadingRoster.value = true
    const res = await CampeonatoApi.playerRegistrations.getRoster(Number(selectedTeamRegId.value))
    rosterData.value = res.data as { totalRegistered?: number; maxPlayers?: number }
    if (rows.value.length === 0) addRow()
  } catch {
    toast.error('Error al cargar balance de cupos del equipo.')
  } finally {
    loadingRoster.value = false
  }
}

function addRow() {
  rows.value.push({
    _uid: `row_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    playerId: '',
    playerClassificationId: props.classifications[0]?.id ? String(props.classifications[0].id) : '',
    jerseyNumber: rows.value.length + 1,
    isCaptain: rows.value.length === 0,
    carnetCode: '',
  })
}

function removeRow(idx: number) {
  rows.value.splice(idx, 1)
}

async function submitMass() {
  if (!selectedTeamRegId.value) {
    toast.warning('Selecciona un equipo para inscribir.')
    return
  }
  if (rows.value.length === 0) {
    toast.warning('Agrega al menos un futbolista a la nómina.')
    return
  }
  for (let i = 0; i < rows.value.length; i++) {
    const r = rows.value[i]
    if (!r || !r.playerId) {
      toast.warning(`Selecciona el futbolista en la fila #${i + 1}.`)
      return
    }
    if (!r.jerseyNumber || r.jerseyNumber <= 0) {
      toast.warning(`Ingresa el número de dorsal en la fila #${i + 1}.`)
      return
    }
  }
  const pIds = rows.value.map((r) => r.playerId)
  if (pIds.some((id, idx) => pIds.indexOf(id) !== idx)) {
    toast.error('No puedes incluir al mismo jugador más de una vez.')
    return
  }
  const jerseys = rows.value.map((r) => r.jerseyNumber)
  if (jerseys.some((num, idx) => jerseys.indexOf(num) !== idx)) {
    toast.error('No se permiten dorsales duplicados.')
    return
  }

  try {
    saving.value = true
    const res = await CampeonatoApi.playerRegistrations.massCreate({
      teamRegistrationId: Number(selectedTeamRegId.value),
      registrations: rows.value.map((r) => ({
        playerId: Number(r.playerId),
        jerseyNumber: Number(r.jerseyNumber),
        playerClassificationId: r.playerClassificationId
          ? Number(r.playerClassificationId)
          : undefined,
        isCaptain: Boolean(r.isCaptain),
        carnetCode: r.carnetCode || undefined,
      })),
    })
    toast.success(res.data?.message || 'Nómina inscrita con éxito.')
    emit('saved')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al procesar inscripción masiva.'
    toast.error(msg)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="rounded-xl border border-border-subtle bg-surface p-6 space-y-6">
    <FormHeader
      badge="MOD-010 • INSCRIPCIÓN MASIVA"
      title="Inscripción Masiva de Nómina"
      subtitle="Registra múltiples futbolistas simultáneamente para un equipo inscrito."
      back-label="Volver"
      @back="emit('close')"
    />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="Equipo Inscrito" required>
        <SearchableSelect v-model="selectedTeamRegId" :options="teamRegOptions" required @change="onTeamSelected" />
      </FormField>

      <div
        v-if="rosterData"
        class="flex items-center justify-between rounded-lg border border-border-subtle bg-app px-4 py-2.5 text-xs"
      >
        <span class="text-text-secondary">Cupos actuales del equipo:</span>
        <Badge variant="info">
          {{ rosterData.totalRegistered ?? 0 }} / {{ rosterData.maxPlayers ?? '∞' }}
        </Badge>
      </div>
    </div>

    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h4 class="text-sm font-semibold text-text-primary">Futbolistas a Inscribir</h4>
        <Button type="button" variant="outline" size="sm" @click="addRow">
          <Plus class="h-4 w-4" />
          <span>Agregar Fila</span>
        </Button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
              <th class="px-2 py-2">#</th>
              <th class="px-2 py-2">Futbolista</th>
              <th class="px-2 py-2">Clasificación</th>
              <th class="px-2 py-2 w-24">Dorsal</th>
              <th class="px-2 py-2 w-24 text-center">Capitán</th>
              <th class="px-2 py-2 w-32">Carnet</th>
              <th class="px-2 py-2 w-12"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border-subtle">
            <tr v-for="(row, idx) in rows" :key="row._uid">
              <td class="px-2 py-2 text-xs text-text-secondary">{{ idx + 1 }}</td>
              <td class="px-2 py-2 min-w-56">
                <SearchableSelect v-model="row.playerId" :options="playerOptions" />
              </td>
              <td class="px-2 py-2 min-w-44">
                <SearchableSelect v-model="row.playerClassificationId" :options="classificationOptions" :searchable="false" />
              </td>
              <td class="px-2 py-2">
                <Input v-model.number="row.jerseyNumber" type="number" min="1" />
              </td>
              <td class="px-2 py-2 text-center">
                <input
                  v-model="row.isCaptain"
                  type="checkbox"
                  class="h-4 w-4 rounded border-border-subtle text-primary"
                />
              </td>
              <td class="px-2 py-2">
                <Input v-model="row.carnetCode" placeholder="Opcional" />
              </td>
              <td class="px-2 py-2 text-right">
                <Button type="button" variant="ghost" size="sm" @click="removeRow(idx)">
                  <Trash2 class="h-4 w-4 text-danger" />
                </Button>
              </td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="7" class="px-3 py-8 text-center text-sm text-text-secondary">
                Selecciona un equipo o haz clic en "Agregar Fila" para comenzar.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <FormActions
      :is-read-only="false"
      :loading="saving"
      submit-label="Inscribir Nómina"
      @cancel="emit('close')"
      @submit="submitMass"
    />
  </div>
</template>
