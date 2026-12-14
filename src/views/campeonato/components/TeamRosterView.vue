<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CheckCircle, Eye, History, User, XCircle } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import ActionMenu, { type UiActionMenuItem } from '@/components/ui/ActionMenu.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import FormField from '@/components/ui/FormField.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import { CampeonatoApi } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'

interface TeamRegOption {
  id: number
  team?: { name?: string }
  categoryEdition?: { name?: string }
}

interface RosterPlayerItem {
  id: number
  playerId?: number
  jerseyNumber?: number
  isCaptain?: boolean
  status?: string
  carnetCode?: string
  player?: {
    id?: number
    name?: string
    lastName?: string
    identification?: string
    photo?: string
    ageYears?: number
  }
  playerClassification?: { description?: string }
}

interface RosterData {
  teamRegistration?: TeamRegOption
  totalRegistered?: number
  maxPlayers?: number
  classificationsSummary?: { description: string; count: number; max?: number }[]
  players?: RosterPlayerItem[]
}

const props = defineProps<{
  teamRegistrations: TeamRegOption[]
  initialTeamRegId?: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'view-history', playerId: number): void
}>()

const selectedTeamRegId = ref<string>(props.initialTeamRegId ? String(props.initialTeamRegId) : '')
const roster = ref<RosterData | null>(null)
const loading = ref(false)

const teamRegOptions = computed(() =>
  props.teamRegistrations.map((tr) => ({
    value: String(tr.id),
    label: `${tr.team?.name || 'Equipo'} — ${tr.categoryEdition?.name || 'Categoría'}`,
  })),
)

async function loadRoster() {
  if (!selectedTeamRegId.value) return
  try {
    loading.value = true
    const res = await CampeonatoApi.playerRegistrations.getRoster(Number(selectedTeamRegId.value))
    roster.value = res.data as RosterData
  } catch {
    toast.error('Error al cargar la plantilla del equipo.')
  } finally {
    loading.value = false
  }
}

async function updateStatus(item: RosterPlayerItem, status: string) {
  try {
    await CampeonatoApi.playerRegistrations.updateStatus(item.id, { status })
    toast.success('Estado actualizado correctamente.')
    await loadRoster()
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al actualizar estado.'
    toast.error(msg)
  }
}

function rowMenu(item: RosterPlayerItem): UiActionMenuItem[] {
  const pid = item.player?.id || item.playerId
  const items: UiActionMenuItem[] = []
  if (pid) {
    items.push({
      label: 'Ver Historial Deportivo',
      icon: History,
      onClick: () => emit('view-history', pid),
    })
  }
  if (item.status !== 'ELIGIBLE') {
    items.push({
      label: 'Habilitar (ELIGIBLE)',
      icon: CheckCircle,
      onClick: () => updateStatus(item, 'ELIGIBLE'),
    })
  }
  if (item.status !== 'SUSPENDED') {
    items.push({
      label: 'Suspender',
      icon: XCircle,
      danger: true,
      onClick: () => updateStatus(item, 'SUSPENDED'),
    })
  }
  if (items.length === 0) {
    items.push({ label: 'Sin acciones', icon: Eye, disabled: true })
  }
  return items
}

onMounted(() => {
  if (props.teamRegistrations.length > 0 && props.teamRegistrations[0] && !selectedTeamRegId.value) {
    selectedTeamRegId.value = String(props.teamRegistrations[0].id)
    loadRoster()
  } else if (selectedTeamRegId.value) {
    loadRoster()
  }
})

const rosterColumns: DataTableColumn[] = [
  { key: 'player', label: 'Futbolista' },
  { key: 'jerseyNumber', label: 'Dorsal' },
  { key: 'identification', label: 'Cédula' },
  { key: 'classification', label: 'Clasificación' },
  { key: 'carnetCode', label: 'Carnet' },
  { key: 'status', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' },
]
</script>

<template>
  <div class="rounded-xl border border-border-subtle bg-surface p-6 space-y-6">
    <FormHeader
      badge="MOD-010 • PLANTILLA OFICIAL"
      title="Nómina y Plantilla de Equipo"
      subtitle="Consulta de jugadores inscritos, dorsales, clasificaciones y estado reglamentario."
      back-label="Volver"
      @back="emit('close')"
    />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="Equipo Inscrito">
        <SearchableSelect v-model="selectedTeamRegId" :options="teamRegOptions" @change="loadRoster" />
      </FormField>

      <div
        v-if="roster"
        class="flex flex-wrap items-center gap-3 rounded-lg border border-border-subtle bg-app px-4 py-2.5"
      >
        <div class="text-xs text-text-secondary">
          Inscritos:
          <strong class="text-text-primary">{{ roster.totalRegistered ?? roster.players?.length ?? 0 }}</strong>
          <span v-if="roster.maxPlayers"> / {{ roster.maxPlayers }}</span>
        </div>
        <div v-if="roster.classificationsSummary?.length" class="flex flex-wrap gap-1.5">
          <Badge v-for="c in roster.classificationsSummary" :key="c.description" variant="neutral">
            {{ c.description }}: {{ c.count }}{{ c.max ? `/${c.max}` : '' }}
          </Badge>
        </div>
      </div>
    </div>

    <DataTable
      :columns="rosterColumns"
      :items="roster?.players || []"
      :loading="loading"
      empty-title="Sin jugadores"
      empty-description="No hay jugadores inscritos en esta plantilla."
    >
      <template #cell-jerseyNumber="{ item }">
        <span class="font-mono font-bold text-text-primary">#{{ item.jerseyNumber ?? '—' }}</span>
      </template>
      <template #cell-player="{ item }">
        <div class="flex items-center gap-2.5">
          <div class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-app">
            <img
              v-if="item.player?.photo"
              :src="item.player.photo"
              alt="Foto"
              class="h-full w-full object-cover"
            />
            <User v-else class="h-4 w-4 text-text-secondary" />
          </div>
          <div>
            <div class="font-medium text-text-primary">
              {{ item.player?.name }} {{ item.player?.lastName }}
            </div>
            <Badge v-if="item.isCaptain" variant="warning" class="mt-0.5">Capitán</Badge>
          </div>
        </div>
      </template>
      <template #cell-identification="{ item }">
        <span class="font-mono text-xs text-text-secondary">
          {{ item.player?.identification || '—' }}
        </span>
      </template>
      <template #cell-classification="{ item }">
        <Badge variant="info">{{ item.playerClassification?.description || 'General' }}</Badge>
      </template>
      <template #cell-carnetCode="{ item }">
        <span class="font-mono text-xs text-text-secondary">{{ item.carnetCode || '—' }}</span>
      </template>
      <template #cell-status="{ item }">
        <Badge :variant="item.status === 'ELIGIBLE' ? 'success' : 'warning'">
          {{ item.status || 'ELIGIBLE' }}
        </Badge>
      </template>
      <template #cell-actions="{ item }">
        <ActionMenu :items="rowMenu(item)" />
      </template>
    </DataTable>
  </div>
</template>
