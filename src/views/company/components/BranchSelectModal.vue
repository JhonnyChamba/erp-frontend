<template>
  <Modal :open="open" size="lg" @close="emit('close')">
    <template #header>
      <div>
        <h3 class="text-base font-bold text-ds-text mb-0">Sucursales Disponibles</h3>
        <p v-if="company" class="text-xs text-ds-text-secondary mt-0.5 mb-0">
          {{ company.razon_social }} (RUC: {{ company.ruc }})
        </p>
      </div>
    </template>

    <DataTable
      :columns="columns"
      :items="branches"
      :loading="loading"
      empty-title="Sin sucursales registradas"
      empty-description="No hay sucursales registradas para esta empresa."
    >
      <template #cell-code="{ item }">
        <Badge variant="primary" class="font-mono font-semibold">{{ item.code }}</Badge>
      </template>

      <template #cell-name="{ item }">
        <span class="font-semibold text-ds-text">{{ item.name }}</span>
      </template>

      <template #cell-address="{ item }">
        <span class="text-xs text-ds-text-secondary">{{ item.address || '-' }}</span>
      </template>

      <template #cell-actions="{ item }">
        <Button size="sm" @click="emit('select', item)">Ingresar</Button>
      </template>

      <template #empty>
        <div class="py-8 text-center space-y-3">
          <p class="text-sm text-ds-text-secondary mb-0">
            No hay sucursales registradas para esta empresa.
          </p>
          <Button variant="outline" size="sm" @click="emit('select', null)">
            Continuar al Dashboard
          </Button>
        </div>
      </template>
    </DataTable>

    <template #footer>
      <div class="w-full flex items-center justify-between gap-3">
        <Button variant="outline" size="sm" :disabled="page <= 1" @click="emit('prev-page')">
          Anterior
        </Button>
        <span class="text-xs font-semibold text-ds-text-secondary">
          Página {{ page }}
        </span>
        <Button
          variant="outline"
          size="sm"
          :disabled="page * limit >= total"
          @click="emit('next-page')"
        >
          Siguiente
        </Button>
      </div>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue'
import Modal from '@/components/ui/Modal.vue'

interface BranchRow {
  id: number
  code: string
  name: string
  address?: string
}

interface Props {
  open: boolean
  company: { razon_social: string; ruc: string } | null
  branches: BranchRow[]
  loading: boolean
  page: number
  limit: number
  total: number
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', branch: BranchRow | null): void
  (e: 'prev-page'): void
  (e: 'next-page'): void
}>()

const columns: DataTableColumn[] = [
  { key: 'code', label: 'Código', width: '90px' },
  { key: 'name', label: 'Nombre' },
  { key: 'address', label: 'Dirección' },
  { key: 'actions', label: 'Acción', align: 'right', width: '110px' },
]
</script>
