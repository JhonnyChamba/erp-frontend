<script setup lang="ts">
import { Printer } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import { formatMoney } from '@/lib/services/formatters'
import type { DailyCashSummary } from '../invoice.types'

defineProps<{
  open: boolean
  summary: DailyCashSummary
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'print'): void
}>()
</script>

<template>
  <Modal
    :open="open"
    size="md"
    title="Cuadre de Caja Diario"
    :subtitle="`Resumen de recaudación del día ${summary.date}`"
    @close="emit('close')"
  >
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-3 text-center">
        <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div class="text-xs text-[var(--text-secondary)]">Emitidas</div>
          <div class="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
            {{ summary.countIssued }}
          </div>
        </div>
        <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div class="text-xs text-[var(--text-secondary)]">Anuladas</div>
          <div class="mt-1 font-mono text-lg font-bold text-[var(--color-danger)]">
            {{ summary.countCanceled }}
          </div>
        </div>
        <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div class="text-xs text-[var(--text-secondary)]">Total Docs</div>
          <div class="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
            {{ summary.countTotal }}
          </div>
        </div>
      </div>

      <div class="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm">
        <div class="flex justify-between">
          <span class="text-[var(--text-secondary)]">Efectivo (01):</span>
          <span class="font-mono font-semibold text-[var(--text-primary)]">
            {{ formatMoney(summary.totalCash) }}
          </span>
        </div>
        <div class="flex justify-between">
          <span class="text-[var(--text-secondary)]">Tarjetas Débito/Crédito (16/19):</span>
          <span class="font-mono font-semibold text-[var(--text-primary)]">
            {{ formatMoney(summary.totalCards) }}
          </span>
        </div>
        <div class="flex justify-between">
          <span class="text-[var(--text-secondary)]">Transferencias / Otros (20):</span>
          <span class="font-mono font-semibold text-[var(--text-primary)]">
            {{ formatMoney(summary.totalTransfer) }}
          </span>
        </div>
        <div v-if="summary.totalOther > 0" class="flex justify-between">
          <span class="text-[var(--text-secondary)]">Otras Formas de Pago:</span>
          <span class="font-mono font-semibold text-[var(--text-primary)]">
            {{ formatMoney(summary.totalOther) }}
          </span>
        </div>
        <div class="flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-base font-bold">
          <span class="text-[var(--text-primary)]">TOTAL RECAUDADO:</span>
          <span class="font-mono text-[var(--text-primary)]">
            {{ formatMoney(summary.grandTotal) }}
          </span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" @click="emit('close')">Cerrar</Button>
        <Button type="button" variant="primary" @click="emit('print')">
          <Printer class="h-4 w-4" />
          Imprimir Cierre (80mm)
        </Button>
      </div>
    </template>
  </Modal>
</template>
