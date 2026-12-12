<script setup lang="ts">
import { computed } from 'vue'
import { Award, BarChart2, Shield, Target, Trophy } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'

export interface StandingRow {
  teamId: number
  teamName: string
  logoUrl?: string
  pj: number
  pg: number
  pe: number
  pp: number
  gf: number
  gc: number
  gd: number
  pts: number
}

export interface TopScorerRow {
  playerId: number
  playerName: string
  teamName: string
  goals: number
}

export interface StageOptionItem {
  id: number | string
  name: string
}

const props = defineProps<{
  standingsList: StandingRow[]
  topScorersList: TopScorerRow[]
  stagesList: StageOptionItem[]
  selectedStageId: string | number
  standingsViewScope: 'general' | 'home' | 'away'
  loadingStandings: boolean
  standingsLeader: StandingRow | null
  totalStandingsMatches: number
  totalStandingsGoals: number
  standingsGoalsAverage: string
}>()

const emit = defineEmits<{
  (e: 'update:selectedStageId', value: string): void
  (e: 'update:standingsViewScope', value: 'general' | 'home' | 'away'): void
  (e: 'change-stage'): void
}>()

const stageOptions = computed(() => [
  { value: '', label: 'Todas las etapas' },
  ...props.stagesList.map((s) => ({ value: String(s.id), label: s.name })),
])

const stageModel = computed({
  get: () => String(props.selectedStageId ?? ''),
  set: (val: string) => {
    emit('update:selectedStageId', val)
    emit('change-stage')
  },
})

const scorerColumns: DataTableColumn[] = [
  { key: 'playerName', label: 'Jugador' },
  { key: 'goals', label: 'Goles', align: 'right' },
]
</script>

<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
    <!-- 4 TARJETAS KPI DE RESUMEN -->
    <div class="md:col-span-12">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card class="flex items-center gap-3 p-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-warning-soft,rgba(245,158,11,0.14))] text-[var(--color-warning)]">
            <Trophy class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="block truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Puntero / Líder
            </span>
            <span class="block truncate text-base font-bold text-[var(--text-primary)]">
              {{ standingsLeader ? standingsLeader.teamName : 'Sin disputar' }}
            </span>
            <span class="font-mono text-xs font-semibold text-[var(--color-warning)]">
              {{
                standingsLeader
                  ? `${standingsLeader.pts} pts (GD: ${standingsLeader.gd > 0 ? '+' + standingsLeader.gd : standingsLeader.gd})`
                  : '0 pts'
              }}
            </span>
          </div>
        </Card>

        <Card class="flex items-center gap-3 p-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <Award class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="block truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Partidos Jugados
            </span>
            <span class="block font-mono text-base font-bold text-[var(--text-primary)]">
              {{ totalStandingsMatches }}
            </span>
            <span class="text-xs text-[var(--text-secondary)]">
              {{ standingsList.length }} clubes activos
            </span>
          </div>
        </Card>

        <Card class="flex items-center gap-3 p-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--ds-success-soft,rgba(16,185,129,0.14))] text-[var(--color-success)]">
            <Target class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="block truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Goles Totales
            </span>
            <span class="block font-mono text-base font-bold text-[var(--color-success)]">
              {{ totalStandingsGoals }}
            </span>
            <span class="text-xs text-[var(--text-secondary)]">En esta etapa</span>
          </div>
        </Card>

        <Card class="flex items-center gap-3 p-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <BarChart2 class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="block truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Promedio de Gol
            </span>
            <span class="block font-mono text-base font-bold text-[var(--color-primary)]">
              {{ standingsGoalsAverage }}
            </span>
            <span class="text-xs text-[var(--text-secondary)]">Goles por encuentro</span>
          </div>
        </Card>
      </div>
    </div>

    <!-- Tabla de Clasificación -->
    <div class="md:col-span-12 lg:col-span-8">
      <Card padding="none" class="overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
          <div class="flex items-center gap-2">
            <Trophy class="h-4 w-4 text-[var(--color-warning)]" />
            <h5 class="m-0 text-sm font-bold text-[var(--text-primary)]">
              Tabla General de Clasificación
            </h5>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1">
              <button
                v-for="scope in [
                  { id: 'general', label: 'General' },
                  { id: 'home', label: 'Local' },
                  { id: 'away', label: 'Visita' },
                ] as const"
                :key="scope.id"
                type="button"
                class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                :class="
                  standingsViewScope === scope.id
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                "
                @click="emit('update:standingsViewScope', scope.id)"
              >
                {{ scope.label }}
              </button>
            </div>

            <div class="w-48">
              <SearchableSelect
                v-model="stageModel"
                :options="stageOptions"
                placeholder="Etapa..."
                search-placeholder="Buscar etapa..."
              />
            </div>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <th class="w-12 px-3 py-2.5">POS</th>
                <th class="px-3 py-2.5">CLUB / EQUIPO</th>
                <th class="px-2.5 py-2.5 text-center" title="Partidos Jugados">PJ</th>
                <th class="px-2.5 py-2.5 text-center text-[var(--color-success)]" title="Partidos Ganados">PG</th>
                <th class="px-2.5 py-2.5 text-center" title="Partidos Empatados">PE</th>
                <th class="px-2.5 py-2.5 text-center text-[var(--color-danger)]" title="Partidos Perdidos">PP</th>
                <th class="px-2.5 py-2.5 text-center" title="Goles a Favor">GF</th>
                <th class="px-2.5 py-2.5 text-center" title="Goles en Contra">GC</th>
                <th class="px-2.5 py-2.5 text-center" title="Diferencia de Gol">GD</th>
                <th class="px-3 py-2.5 text-center font-bold text-[var(--color-primary)]" title="Puntos">PTS</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border-subtle)]">
              <tr v-if="loadingStandings">
                <td colspan="10" class="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                  Calculando posiciones del campeonato...
                </td>
              </tr>
              <tr v-else-if="standingsList.length === 0">
                <td colspan="10" class="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                  No hay partidos finalizados para calcular la tabla de posiciones de esta etapa.
                </td>
              </tr>
              <tr
                v-for="(row, idx) in standingsList"
                v-else
                :key="row.teamId"
                class="transition-colors hover:bg-[var(--bg-hover)]"
                :class="[
                  idx < 4
                    ? 'border-l-4 border-l-[var(--color-success)]'
                    : idx >= standingsList.length - 2 && standingsList.length > 4
                      ? 'border-l-4 border-l-[var(--color-danger)]'
                      : '',
                ]"
              >
                <td class="px-3 py-2.5 font-mono text-xs font-bold">
                  <span
                    v-if="idx < 4"
                    class="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--color-primary-soft)] px-2 py-0.5 text-[var(--color-primary)]"
                  >
                    {{ idx + 1 }}°
                  </span>
                  <span v-else class="text-[var(--text-secondary)]">{{ idx + 1 }}°</span>
                </td>
                <td class="px-3 py-2.5">
                  <div class="flex items-center gap-2">
                    <img
                      v-if="row.logoUrl"
                      :src="row.logoUrl"
                      alt="Escudo"
                      class="h-6 w-6 rounded-full object-cover"
                    />
                    <Shield v-else class="h-4 w-4 text-[var(--text-secondary)]" />
                    <span class="font-semibold text-[var(--text-primary)]">{{ row.teamName }}</span>
                  </div>
                </td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs">{{ row.pj }}</td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs font-semibold text-[var(--color-success)]">{{ row.pg }}</td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs text-[var(--text-secondary)]">{{ row.pe }}</td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs text-[var(--color-danger)]">{{ row.pp }}</td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs">{{ row.gf }}</td>
                <td class="px-2.5 py-2.5 text-center font-mono text-xs">{{ row.gc }}</td>
                <td
                  class="px-2.5 py-2.5 text-center font-mono text-xs"
                  :class="
                    row.gd > 0
                      ? 'text-[var(--color-success)]'
                      : row.gd < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--text-secondary)]'
                  "
                >
                  {{ row.gd > 0 ? '+' + row.gd : row.gd }}
                </td>
                <td class="px-3 py-2.5 text-center font-mono text-sm font-bold text-[var(--color-primary)]">
                  {{ row.pts }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          <span class="flex items-center gap-1.5">
            <span class="inline-block h-3 border-l-4 border-l-[var(--color-success)]" />
            <span>Puestos 1-4: Clasificación / Playoffs</span>
          </span>
          <span class="flex items-center gap-1.5">
            <span class="inline-block h-3 border-l-4 border-l-[var(--color-danger)]" />
            <span>Últimos puestos: Zona de Descenso</span>
          </span>
        </div>
      </Card>
    </div>

    <!-- Tabla de Goleadores -->
    <div class="md:col-span-12 lg:col-span-4">
      <Card padding="none" class="overflow-hidden">
        <div class="flex items-center gap-2 border-b border-[var(--border-subtle)] p-4">
          <Award class="h-4 w-4 text-[var(--color-warning)]" />
          <h5 class="m-0 text-sm font-bold text-[var(--text-primary)]">Máximos Goleadores</h5>
        </div>

        <DataTable
          :columns="scorerColumns"
          :items="topScorersList"
          row-key="playerId"
          empty-title="Sin goles"
          empty-description="Aún no hay goles registrados en los partidos jugados."
        >
          <template #cell-playerName="{ item: sc }">
            <div>
              <div class="text-xs font-semibold text-[var(--text-primary)]">{{ sc.playerName }}</div>
              <div class="text-[11px] text-[var(--text-secondary)]">{{ sc.teamName }}</div>
            </div>
          </template>
          <template #cell-goals="{ item: sc }">
            <span class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--ds-success-soft,rgba(16,185,129,0.14))] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-success)]">
              {{ sc.goals }}
            </span>
          </template>
        </DataTable>
      </Card>
    </div>
  </div>
</template>
