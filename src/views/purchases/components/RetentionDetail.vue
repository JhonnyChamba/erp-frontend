<script setup lang="ts">
import { Printer } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import Button from '@/components/ui/Button.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import type { RetentionItem } from '@/services/retentions.service'

defineProps<{
  retention: RetentionItem
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'print-ride', ret: RetentionItem): void
}>()
</script>

<template>
  <Card padding="lg" class="space-y-6">
    <FormHeader
      badge="DETALLE RETENCIÓN SRI"
      :title="retention.retention_number"
      :is-read-only="true"
      show-back-in-read-only
      back-label="Volver al Listado"
      @back="emit('back')"
    >
      <template #actions>
        <Button type="button" variant="outline" size="sm" @click="emit('print-ride', retention)">
          <Printer class="h-4 w-4" />
          Imprimir RIDE
        </Button>
      </template>
    </FormHeader>

    <div class="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Sujeto Retenido</div>
        <div class="font-semibold text-[var(--text-primary)]">{{ retention.subject_name }}</div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Identificación</div>
        <div class="font-mono text-sm text-[var(--text-primary)]">
          {{ retention.subject_id_number }}
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Estado SRI</div>
        <div class="mt-0.5">
          <StatusPill :status="retention.status === 'CANCELED' ? 'CANCELED' : retention.sri_status" />
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Fecha Emisión</div>
        <div class="text-sm text-[var(--text-primary)]">
          {{ formatDateShort(retention.issue_date) }}
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Documento Sustento</div>
        <div class="font-mono text-sm text-[var(--text-primary)]">
          {{ retention.support_doc_number }}
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Total Retenido</div>
        <div class="font-mono text-base font-bold text-[var(--text-primary)]">
          {{ formatMoney(Number(retention.total_retained || 0)) }}
        </div>
      </div>
      <div class="sm:col-span-2 lg:col-span-3">
        <div class="text-xs text-[var(--text-secondary)]">Clave de Acceso</div>
        <div class="break-all font-mono text-xs text-[var(--text-primary)]">
          {{ retention.access_key || '—' }}
        </div>
      </div>
    </div>

    <div
      v-if="retention.sri_messages?.length"
      class="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-xs text-[var(--text-primary)]"
    >
      <div class="mb-1 font-semibold">Mensajes del SRI:</div>
      <ul class="list-disc space-y-1 pl-4">
        <li v-for="(m, i) in retention.sri_messages" :key="i">
          [{{ m.identificador }}] {{ m.mensaje }}
          {{ m.informacionAdicional ? `(${m.informacionAdicional})` : '' }}
        </li>
      </ul>
    </div>

    <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
      <table class="w-full border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <th class="px-4 py-3">Impuesto</th>
            <th class="px-4 py-3">Código SRI</th>
            <th class="px-4 py-3">Descripción</th>
            <th class="px-4 py-3 text-right">Base Imponible</th>
            <th class="px-4 py-3 text-right">%</th>
            <th class="px-4 py-3 text-right">Valor Retenido</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--border-subtle)]">
          <tr v-for="d in retention.details || []" :key="d.id">
            <td class="px-4 py-2.5 text-xs">
              {{ d.tax_code === '1' ? 'Renta' : d.tax_code === '2' ? 'IVA' : 'ISD' }}
            </td>
            <td class="px-4 py-2.5 font-mono text-xs">{{ d.retention_code }}</td>
            <td class="px-4 py-2.5 text-[var(--text-primary)]">{{ d.description }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-xs">
              {{ formatMoney(Number(d.tax_base || 0)) }}
            </td>
            <td class="px-4 py-2.5 text-right font-mono text-xs">
              {{ Number(d.retention_percentage || 0).toFixed(2) }}%
            </td>
            <td class="px-4 py-2.5 text-right font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(d.retained_value || 0)) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Card>
</template>
