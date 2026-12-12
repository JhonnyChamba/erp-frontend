<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowRightLeft, Award, Check, Clock, User } from 'lucide-vue-next'
import FormHeader from '@/components/layout/FormHeader.vue'
import Badge from '@/components/ui/Badge.vue'
import { CampeonatoApi } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'

interface HistoryTimelineItem {
  id?: number
  action?: string
  createdAt?: string
  comments?: string
  previousStatus?: string
  newStatus?: string
  performedByName?: string
}

interface HistoryRegistrationItem {
  id: number
  jerseyNumber?: number
  status?: string
  teamRegistration?: { categoryEdition?: { name?: string }; team?: { name?: string } }
  playerClassification?: { description?: string }
}

interface HistoryTransferItem {
  id: number
  createdAt?: string
  status?: string
  originTeam?: { name?: string }
  destinationTeam?: { name?: string }
}

interface SportsHistoryData {
  player?: {
    name?: string
    lastName?: string
    code?: string
    photo?: string
    identification?: string
    ageYears?: number
    ageMonths?: number
    demarcation?: { name?: string }
    currentTeam?: { name?: string }
    passOwnerType?: string
    passOwnerTeam?: { name?: string }
  }
  timeline?: HistoryTimelineItem[]
  registrations?: HistoryRegistrationItem[]
  transfers?: HistoryTransferItem[]
}

const props = defineProps<{
  playerId: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const loading = ref(false)
const data = ref<SportsHistoryData | null>(null)
const activeSubTab = ref<'timeline' | 'registrations' | 'transfers'>('timeline')

async function loadHistory() {
  if (!props.playerId) return
  try {
    loading.value = true
    const res = await CampeonatoApi.playerTransfers.getSportsHistory(props.playerId)
    data.value = res.data as SportsHistoryData
  } catch {
    toast.error('Error al cargar historial deportivo del futbolista.')
  } finally {
    loading.value = false
  }
}

onMounted(loadHistory)
</script>

<template>
  <div class="rounded-xl border border-border-subtle bg-surface p-6 space-y-6">
    <FormHeader
      badge="MOD-010 • HISTORIAL DEPORTIVO"
      title="Trayectoria e Historial Deportivo del Futbolista"
      subtitle="Trazabilidad completa de inscripciones oficiales, clubes y transferencias ejecutadas."
      back-label="Cerrar Historial"
      @back="emit('close')"
    />

    <div v-if="loading" class="py-12 text-center text-sm text-text-secondary">
      Cargando trayectoria deportiva...
    </div>

    <div v-else-if="data" class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- Player Profile Card -->
      <div class="rounded-xl border border-border-subtle bg-app p-5 text-center space-y-4">
        <div class="mx-auto flex h-28 w-24 items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-surface">
          <img
            v-if="data.player?.photo"
            :src="data.player.photo"
            alt="Foto"
            class="h-full w-full object-cover"
          />
          <User v-else class="h-8 w-8 text-text-secondary" />
        </div>

        <div>
          <h4 class="text-base font-bold text-text-primary">
            {{ data.player?.name }} {{ data.player?.lastName }}
          </h4>
          <Badge variant="info" class="mt-1 font-mono">{{ data.player?.code || 'JUG-00000' }}</Badge>
        </div>

        <div class="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface p-3 text-left text-xs">
          <div class="flex justify-between py-2">
            <span class="text-text-secondary">Identificación:</span>
            <span class="font-mono font-semibold text-text-primary">{{ data.player?.identification || '—' }}</span>
          </div>
          <div class="flex justify-between py-2">
            <span class="text-text-secondary">Edad:</span>
            <span class="font-semibold text-text-primary">
              {{ data.player?.ageYears ?? 0 }} años ({{ data.player?.ageMonths ?? 0 }} meses)
            </span>
          </div>
          <div class="flex justify-between py-2">
            <span class="text-text-secondary">Posición:</span>
            <span class="font-semibold text-text-primary">{{ data.player?.demarcation?.name || '—' }}</span>
          </div>
          <div class="flex justify-between py-2">
            <span class="text-text-secondary">Club Actual:</span>
            <Badge variant="success">{{ data.player?.currentTeam?.name || 'Sin club' }}</Badge>
          </div>
          <div class="flex justify-between py-2">
            <span class="text-text-secondary">Titularidad:</span>
            <Badge variant="neutral">
              {{
                data.player?.passOwnerType === 'TEAM'
                  ? data.player?.passOwnerTeam?.name || 'Club'
                  : 'Pase Libre'
              }}
            </Badge>
          </div>
        </div>
      </div>

      <!-- Trajectory Tabs -->
      <div class="lg:col-span-2 space-y-4">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
            :class="
              activeSubTab === 'timeline'
                ? 'bg-primary text-white'
                : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
            "
            @click="activeSubTab = 'timeline'"
          >
            <Clock class="h-4 w-4" />
            <span>Línea de Tiempo ({{ data.timeline?.length || 0 }})</span>
          </button>

          <button
            type="button"
            class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
            :class="
              activeSubTab === 'registrations'
                ? 'bg-primary text-white'
                : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
            "
            @click="activeSubTab = 'registrations'"
          >
            <Award class="h-4 w-4" />
            <span>Inscripciones ({{ data.registrations?.length || 0 }})</span>
          </button>

          <button
            type="button"
            class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors"
            :class="
              activeSubTab === 'transfers'
                ? 'bg-primary text-white'
                : 'border border-border-subtle bg-app text-text-secondary hover:text-text-primary'
            "
            @click="activeSubTab = 'transfers'"
          >
            <ArrowRightLeft class="h-4 w-4" />
            <span>Transferencias ({{ data.transfers?.length || 0 }})</span>
          </button>
        </div>

        <!-- Timeline -->
        <div v-if="activeSubTab === 'timeline'" class="rounded-xl border border-border-subtle bg-app p-4">
          <p v-if="!data.timeline?.length" class="py-8 text-center text-sm text-text-secondary">
            No hay eventos registrados en la línea de tiempo.
          </p>
          <div v-else class="space-y-4 border-l-2 border-primary pl-5">
            <div v-for="(t, idx) in data.timeline" :key="t.id || idx" class="relative space-y-1">
              <span class="absolute -left-[29px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                <Check class="h-3 w-3" />
              </span>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">{{ t.action }}</span>
                <span class="font-mono text-xs text-text-secondary">
                  {{ t.createdAt ? new Date(t.createdAt).toLocaleString() : '' }}
                </span>
              </div>
              <p v-if="t.comments" class="text-xs text-text-secondary">{{ t.comments }}</p>
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <Badge v-if="t.previousStatus" variant="neutral">Anterior: {{ t.previousStatus }}</Badge>
                <Badge v-if="t.newStatus" variant="info">Nuevo: {{ t.newStatus }}</Badge>
                <span class="text-text-secondary">Por: {{ t.performedByName || 'Sistema' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Registrations -->
        <div v-else-if="activeSubTab === 'registrations'" class="overflow-x-auto rounded-xl border border-border-subtle bg-app p-4">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
                <th class="px-3 py-2">Torneo</th>
                <th class="px-3 py-2">Equipo</th>
                <th class="px-3 py-2">Dorsal</th>
                <th class="px-3 py-2">Clasificación</th>
                <th class="px-3 py-2">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border-subtle">
              <tr v-for="r in data.registrations" :key="r.id">
                <td class="px-3 py-2 font-medium text-text-primary">
                  {{ r.teamRegistration?.categoryEdition?.name || 'Torneo' }}
                </td>
                <td class="px-3 py-2 text-text-secondary">{{ r.teamRegistration?.team?.name }}</td>
                <td class="px-3 py-2 font-mono text-text-primary">#{{ r.jerseyNumber }}</td>
                <td class="px-3 py-2">
                  <Badge variant="info">{{ r.playerClassification?.description || 'General' }}</Badge>
                </td>
                <td class="px-3 py-2">
                  <Badge :variant="r.status === 'ELIGIBLE' ? 'success' : 'neutral'">{{ r.status }}</Badge>
                </td>
              </tr>
              <tr v-if="!data.registrations?.length">
                <td colspan="5" class="px-3 py-8 text-center text-sm text-text-secondary">
                  No cuenta con inscripciones previas.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Transfers -->
        <div v-else class="overflow-x-auto rounded-xl border border-border-subtle bg-app p-4">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
                <th class="px-3 py-2">Origen</th>
                <th class="px-3 py-2">Destino</th>
                <th class="px-3 py-2">Fecha</th>
                <th class="px-3 py-2">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border-subtle">
              <tr v-for="tr in data.transfers" :key="tr.id">
                <td class="px-3 py-2 text-text-primary">{{ tr.originTeam?.name || 'Libre' }}</td>
                <td class="px-3 py-2 text-text-primary">{{ tr.destinationTeam?.name || '—' }}</td>
                <td class="px-3 py-2 text-xs text-text-secondary">
                  {{ tr.createdAt ? new Date(tr.createdAt).toLocaleDateString() : '—' }}
                </td>
                <td class="px-3 py-2">
                  <Badge :variant="tr.status === 'EXECUTED' ? 'success' : 'neutral'">
                    {{ tr.status }}
                  </Badge>
                </td>
              </tr>
              <tr v-if="!data.transfers?.length">
                <td colspan="4" class="px-3 py-8 text-center text-sm text-text-secondary">
                  No registra transferencias.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
