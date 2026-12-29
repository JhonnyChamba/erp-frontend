<template>
  <div class="space-y-6">
    <Card>
      <FormHeader
        :badge="badge"
        :title="title"
        :subtitle="subtitle"
        back-label="Volver"
        @back="emit('close')"
      />

      <div class="space-y-4">
        <slot />
      </div>

      <div
        v-if="$slots.footer"
        class="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-ds-border pt-4"
      >
        <slot name="footer" />
      </div>
    </Card>

    <Card>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-semibold text-ds-text mb-0">
            Historial de Cargas Realizadas
          </h3>
          <p class="text-xs text-ds-text-secondary mb-0">
            Registro de archivos importados y su resultado ({{ total }} en total)
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" :loading="loadingHistory" @click="loadHistory">
          <RefreshCw class="h-3.5 w-3.5" />
          Actualizar
        </Button>
      </div>

      <div v-if="loadingHistory && items.length === 0" class="py-8 text-center text-xs text-ds-text-muted">
        Cargando historial...
      </div>

      <div
        v-else-if="items.length === 0"
        class="rounded-xl border border-dashed border-ds-border py-8 text-center text-xs text-ds-text-muted"
      >
        Aún no hay cargas masivas registradas en esta sección.
      </div>

      <div v-else class="overflow-x-auto rounded-lg border border-ds-border">
        <table class="w-full text-xs">
          <thead class="bg-ds-surface-alt">
            <tr class="text-left text-ds-text-secondary border-b border-ds-border">
              <th class="px-3 py-2.5 font-semibold">Fecha</th>
              <th class="px-3 py-2.5 font-semibold">Usuario</th>
              <th class="px-3 py-2.5 font-semibold">Archivo</th>
              <th class="px-3 py-2.5 font-semibold">Filas</th>
              <th class="px-3 py-2.5 font-semibold">Resultado</th>
              <th class="px-3 py-2.5 font-semibold text-right">Descarga</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ds-border">
            <tr v-for="item in items" :key="item.id" class="hover:bg-ds-surface-hover/50">
              <td class="px-3 py-2.5 whitespace-nowrap text-ds-text-secondary">
                {{ formatDate(item.createdAt) }}
              </td>
              <td class="px-3 py-2.5 text-ds-text">
                {{ item.createdUserName || (item.createdBy ? `Usuario #${item.createdBy}` : '—') }}
              </td>
              <td class="px-3 py-2.5">
                <div v-if="item.fileName" class="flex items-center gap-1.5 text-ds-text">
                  <FileSpreadsheet class="h-3.5 w-3.5 shrink-0 text-ds-primary" />
                  <span class="font-medium truncate max-w-[220px]" :title="item.fileName">
                    {{ item.fileName }}
                  </span>
                  <span class="text-ds-text-muted">({{ formatBytes(item.fileSize) }})</span>
                </div>
                <span v-else class="text-ds-text-muted">Pegado directo (sin archivo)</span>
              </td>
              <td class="px-3 py-2.5 font-mono text-ds-text">
                {{ item.totalRows }}
              </td>
              <td class="px-3 py-2.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <Badge variant="success">{{ item.createdCount }} creada(s)</Badge>
                  <Badge v-if="item.skippedCount > 0" variant="warning">
                    {{ item.skippedCount }} omitida(s)
                  </Badge>
                </div>
              </td>
              <td class="px-3 py-2.5 text-right">
                <Button
                  v-if="item.fileName && item.fileSize > 0"
                  type="button"
                  variant="outline"
                  size="sm"
                  :loading="downloadingId === item.id"
                  @click="handleDownload(item)"
                >
                  <Download class="h-3.5 w-3.5" />
                  Descargar
                </Button>
                <span v-else class="text-ds-text-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="total > limit" class="mt-4">
        <Pagination
          :page="page"
          :total-items="total"
          :page-size="limit"
          @update:page="onPageChange"
        />
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { Download, FileSpreadsheet, RefreshCw } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Pagination from '@/components/ui/Pagination.vue'
import { toastService } from '@/lib/services/toast'
import {
  downloadBulkImportFile,
  getBulkImports,
  type BulkImportLogItem,
} from '@/services/bulk-imports.service'

const props = defineProps<{
  title: string
  badge?: string
  subtitle?: string
  module: string
  entityType: string
  companyId?: number
  refreshKey?: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const items = ref<BulkImportLogItem[]>([])
const total = ref(0)
const page = ref(1)
const limit = 10
const loadingHistory = ref(false)
const downloadingId = ref<number | null>(null)

const loadHistory = async () => {
  loadingHistory.value = true
  try {
    const res = await getBulkImports({
      companyId: props.companyId,
      module: props.module,
      entityType: props.entityType,
      page: page.value,
      limit,
    })
    items.value = res.items || []
    total.value = res.total || 0
  } catch {
    items.value = []
    total.value = 0
  } finally {
    loadingHistory.value = false
  }
}

const onPageChange = (nextPage: number) => {
  page.value = nextPage
  void loadHistory()
}

const handleDownload = async (item: BulkImportLogItem) => {
  if (!item.fileName) return
  downloadingId.value = item.id
  try {
    await downloadBulkImportFile(item.id, item.fileName, props.companyId)
  } catch {
    toastService.error('No se pudo descargar el archivo de la carga masiva.')
  } finally {
    downloadingId.value = null
  }
}

const formatDate = (iso: string): string => {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

onMounted(() => {
  void loadHistory()
})

watch(
  () => [props.companyId, props.module, props.entityType, props.refreshKey],
  () => {
    page.value = 1
    void loadHistory()
  },
)
</script>
