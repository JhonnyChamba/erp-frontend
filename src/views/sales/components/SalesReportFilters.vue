<script setup lang="ts">
import { computed } from 'vue'
import { Search, X } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Button from '@/components/ui/Button.vue'
import type { BranchItem } from '@/services/config.service'
import type { SalesReportFiltersState } from '../sales-report.types'

const props = defineProps<{
  filters: SalesReportFiltersState
  branchesList: BranchItem[]
  loading: boolean
}>()

const branchOptions = computed<SearchableSelectOption[]>(() => [
  { value: 'ALL', label: 'Todas las Sucursales' },
  ...props.branchesList.map((b) => ({
    value: String(b.id),
    label: `${b.name || 'Sucursal'} (${b.code || '001'})`,
  })),
])

const docTypeOptions: SearchableSelectOption[] = [
  { value: 'ALL', label: 'Todos (Facturas y Notas de Crédito)' },
  { value: 'INVOICE', label: 'Solo Facturas (01)' },
  { value: 'CREDIT_NOTE', label: 'Solo Notas de Crédito (04)' },
]

const sriStatusOptions: SearchableSelectOption[] = [
  { value: 'ALL', label: 'Todos los Estados' },
  { value: 'AUTHORIZED', label: 'Solo Autorizados SRI' },
  { value: 'IN_PROCESS', label: 'En Proceso / Enviados' },
  { value: 'RETURNED', label: 'Devueltos / Con Error' },
  { value: 'NOT_SENT', label: 'No Enviados' },
  { value: 'CANCELED', label: 'Anulados Internamente' },
]

const paymentMethodOptions: SearchableSelectOption[] = [
  { value: 'ALL', label: 'Todas las Formas de Pago' },
  { value: '01', label: '01 - Efectivo / Sin Sist. Financiero' },
  { value: '16', label: '16 - Tarjeta de Débito' },
  { value: '19', label: '19 - Tarjeta de Crédito' },
  { value: '20', label: '20 - Transferencia / Otros con Sist. Financiero' },
  { value: '17', label: '17 - Dinero Electrónico' },
  { value: '21', label: '21 - Endoso de Títulos' },
]

const emit = defineEmits<{
  (e: 'consult'): void
}>()
</script>

<template>
  <Card padding="md">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="Fecha Desde">
        <Input v-model="filters.dateFrom" type="date" />
      </FormField>

      <FormField label="Fecha Hasta">
        <Input v-model="filters.dateTo" type="date" />
      </FormField>

      <FormField label="Sucursal / Establecimiento">
        <SearchableSelect v-model="filters.branchId" :options="branchOptions" :searchable="false" />
      </FormField>

      <FormField label="Tipo de Comprobante">
        <SearchableSelect v-model="filters.docType" :options="docTypeOptions" :searchable="false" />
      </FormField>

      <FormField label="Estado SRI">
        <SearchableSelect v-model="filters.sriStatus" :options="sriStatusOptions" :searchable="false" />
      </FormField>

      <FormField label="Forma de Pago SRI">
        <SearchableSelect v-model="filters.paymentMethod" :options="paymentMethodOptions" :searchable="false" />
      </FormField>

      <FormField label="Búsqueda Rápida" class="lg:col-span-1">
        <div class="flex items-center gap-2">
          <div class="relative flex-1">
            <Search
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              v-model="filters.search"
              placeholder="Cliente, RUC/cédula, N°..."
              class="pl-9"
            />
          </div>
          <Button
            v-if="filters.search"
            type="button"
            variant="outline"
            size="sm"
            title="Limpiar búsqueda"
            @click="filters.search = ''"
          >
            <X class="h-4 w-4" />
          </Button>
        </div>
      </FormField>

      <div class="flex items-end">
        <Button
          type="button"
          variant="primary"
          class="w-full"
          :disabled="loading"
          :loading="loading"
          @click="emit('consult')"
        >
          <Search v-if="!loading" class="h-4 w-4" />
          <span>{{ loading ? 'Procesando...' : 'Buscar / Procesar' }}</span>
        </Button>
      </div>
    </div>
  </Card>
</template>
