<script setup lang="ts">
import { FileCode, RefreshCw, Send } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import Button from '@/components/ui/Button.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import { formatDateShort, formatMoney } from '@/lib/services/formatters'
import type { CreditNoteItem } from '@/services/credit-notes.service'

defineProps<{
  detail: CreditNoteItem
  actionLoadingId: number | null
  hideSendSri?: boolean
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'send-sri', cn: CreditNoteItem): void
  (e: 'check-sri', cn: CreditNoteItem): void
  (e: 'download-xml', cn: CreditNoteItem): void
}>()
</script>

<template>
  <Card padding="lg" class="space-y-6">
    <FormHeader
      badge="DETALLE NOTA DE CRÉDITO SRI"
      :title="detail.credit_note_number"
      :is-read-only="true"
      show-back-in-read-only
      back-label="Volver al Listado"
      @back="emit('back')"
    >
      <template #actions>
        <div class="flex flex-wrap items-center gap-2">
          <Button
            v-if="!hideSendSri && detail.sri_status !== 'AUTHORIZED' && detail.sri_status !== 'IN_PROCESS'"
            type="button"
            variant="primary"
            size="sm"
            :loading="actionLoadingId === detail.id"
            :disabled="actionLoadingId === detail.id"
            @click="emit('send-sri', detail)"
          >
            <Send class="h-3.5 w-3.5" />
            Enviar al SRI
          </Button>
          <Button
            v-if="detail.sri_status === 'IN_PROCESS'"
            type="button"
            variant="outline"
            size="sm"
            :loading="actionLoadingId === detail.id"
            :disabled="actionLoadingId === detail.id"
            @click="emit('check-sri', detail)"
          >
            <RefreshCw class="h-3.5 w-3.5" />
            Consultar SRI
          </Button>
          <Button
            v-if="detail.sign_status === 'SIGNED'"
            type="button"
            variant="outline"
            size="sm"
            @click="emit('download-xml', detail)"
          >
            <FileCode class="h-3.5 w-3.5" />
            Descargar XML
          </Button>
        </div>
      </template>
    </FormHeader>

    <div class="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Cliente</div>
        <div class="font-semibold text-[var(--text-primary)]">{{ detail.customer_name }}</div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Identificación</div>
        <div class="font-mono text-sm text-[var(--text-primary)]">{{ detail.customer_id_number }}</div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Estado SRI</div>
        <div class="mt-0.5">
          <StatusPill :status="detail.sri_status" />
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Factura Modificada</div>
        <div class="font-mono text-sm text-[var(--text-primary)]">
          {{ detail.modified_document_number }}
        </div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Fecha Emisión</div>
        <div class="text-sm text-[var(--text-primary)]">{{ formatDateShort(detail.issue_date) }}</div>
      </div>
      <div>
        <div class="text-xs text-[var(--text-secondary)]">Total</div>
        <div class="font-mono text-base font-bold text-[var(--text-primary)]">
          {{ formatMoney(Number(detail.total || 0)) }}
        </div>
      </div>
      <div class="sm:col-span-2 lg:col-span-3">
        <div class="text-xs text-[var(--text-secondary)]">Motivo SRI</div>
        <div class="text-sm text-[var(--text-primary)]">{{ detail.reason }}</div>
      </div>
      <div class="sm:col-span-2 lg:col-span-3">
        <div class="text-xs text-[var(--text-secondary)]">Clave de Acceso</div>
        <div class="break-all font-mono text-xs text-[var(--text-primary)]">
          {{ detail.access_key || '—' }}
        </div>
      </div>
    </div>

    <div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
      <table class="w-full border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <th class="px-4 py-3">Código</th>
            <th class="px-4 py-3">Descripción</th>
            <th class="px-4 py-3 text-center">Cantidad</th>
            <th class="px-4 py-3 text-right">Precio Unit. ($)</th>
            <th class="px-4 py-3 text-right">Descuento ($)</th>
            <th class="px-4 py-3 text-center">Tarifa IVA</th>
            <th class="px-4 py-3 text-right">Subtotal ($)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--border-subtle)]">
          <tr v-for="d in detail.details || []" :key="d.id">
            <td class="px-4 py-2.5 font-mono text-xs">{{ d.code || '—' }}</td>
            <td class="px-4 py-2.5 text-[var(--text-primary)]">{{ d.description }}</td>
            <td class="px-4 py-2.5 text-center font-mono text-xs">{{ d.quantity }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-xs">
              {{ formatMoney(Number(d.unit_price || 0)) }}
            </td>
            <td class="px-4 py-2.5 text-right font-mono text-xs">
              {{ formatMoney(Number(d.discount || 0)) }}
            </td>
            <td class="px-4 py-2.5 text-center font-mono text-xs">{{ d.tax_rate }}%</td>
            <td class="px-4 py-2.5 text-right font-mono text-xs font-semibold text-[var(--text-primary)]">
              {{ formatMoney(Number(d.subtotal || 0)) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Card>
</template>
