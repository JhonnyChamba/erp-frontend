<script setup lang="ts">
import { Search, X } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Button from '@/components/ui/Button.vue'
import type { BranchItem } from '@/services/config.service'
import type { SalesReportFiltersState } from '../sales-report.types'

defineProps<{
  filters: SalesReportFiltersState
  branchesList: BranchItem[]
  loading: boolean
}>()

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
        <Select v-model="filters.branchId">
          <option value="ALL">Todas las Sucursales</option>
          <option v-for="b in branchesList" :key="b.id" :value="String(b.id)">
            {{ b.name || 'Sucursal' }} ({{ b.code || '001' }})
          </option>
        </Select>
      </FormField>

      <FormField label="Tipo de Comprobante">
        <Select v-model="filters.docType">
          <option value="ALL">Todos (Facturas y Notas de Crédito)</option>
          <option value="INVOICE">Solo Facturas (01)</option>
          <option value="CREDIT_NOTE">Solo Notas de Crédito (04)</option>
        </Select>
      </FormField>

      <FormField label="Estado SRI">
        <Select v-model="filters.sriStatus">
          <option value="ALL">Todos los Estados</option>
          <option value="AUTHORIZED">Solo Autorizados SRI</option>
          <option value="IN_PROCESS">En Proceso / Enviados</option>
          <option value="RETURNED">Devueltos / Con Error</option>
          <option value="NOT_SENT">No Enviados</option>
          <option value="CANCELED">Anulados Internamente</option>
        </Select>
      </FormField>

      <FormField label="Forma de Pago SRI">
        <Select v-model="filters.paymentMethod">
          <option value="ALL">Todas las Formas de Pago</option>
          <option value="01">01 - Efectivo / Sin Sist. Financiero</option>
          <option value="16">16 - Tarjeta de Débito</option>
          <option value="19">19 - Tarjeta de Crédito</option>
          <option value="20">20 - Transferencia / Otros con Sist. Financiero</option>
          <option value="17">17 - Dinero Electrónico</option>
          <option value="21">21 - Endoso de Títulos</option>
        </Select>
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
