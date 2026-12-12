<script setup lang="ts">
import { Printer } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import { formatMoney } from '@/lib/services/formatters'
import type { WorkOrder } from '@/services/technical-service.service'

defineProps<{
  open: boolean
  order: WorkOrder | null
  companyName: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const printTicket = () => {
  const content = document.getElementById('printableWorkOrderTicket')
  if (!content) return
  const printWindow = window.open('', '_blank', 'width=400,height=600')
  if (!printWindow) return
  printWindow.document.write(`
    <html>
      <head>
        <title>Imprimir Orden de Trabajo</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 10px; color: #0f172a; }
          .ticket-receipt { text-align: center; max-width: 280px; margin: 0 auto; }
          .text-start { text-align: left; }
          .text-end { text-align: right; }
          .fw-bold { font-weight: bold; }
          .border-top { border-top: 1px solid #0f172a; }
          .border-bottom { border-bottom: 1px solid #0f172a; }
          .border-dashed { border-top: 1px dashed #64748b; }
          table { width: 100%; border-collapse: collapse; }
          th, td { padding: 3px 0; }
        </style>
      </head>
      <body>
        ${content.innerHTML}
      </body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()
  setTimeout(() => {
    printWindow.print()
    printWindow.close()
  }, 250)
}
</script>

<template>
  <Modal
    :open="open"
    size="sm"
    title="Comprobante de Servicio Técnico"
    @close="emit('close')"
  >
    <div v-if="order" id="printableWorkOrderTicket" class="mx-auto max-w-[280px] text-center font-mono text-xs text-[var(--text-primary)]">
      <div class="text-base font-bold">{{ companyName }}</div>
      <div class="mb-2 text-[11px] text-[var(--text-secondary)]">SERVICIO TÉCNICO & ELECTRÓNICA</div>

      <div class="my-2 border-y border-[var(--border-strong)] py-1.5 text-sm font-bold">
        {{ order.order_number }}
      </div>

      <div class="mb-2 space-y-0.5 text-left text-[11px]">
        <div><strong>Fecha Ingreso:</strong> {{ order.entry_date }}</div>
        <div><strong>Cliente:</strong> {{ order.customer_name }}</div>
        <div v-if="order.customer_phone"><strong>Teléfono:</strong> {{ order.customer_phone }}</div>
        <div><strong>Técnico:</strong> {{ order.technician_name || 'Por Asignar' }}</div>
      </div>

      <div class="mb-2 space-y-0.5 border-t border-[var(--border-strong)] pt-2 text-left text-[11px]">
        <div class="mb-1 font-bold">EQUIPO RECEPCIONADO:</div>
        <div><strong>Dispositivo:</strong> {{ order.equipment_type }}</div>
        <div><strong>Marca / Modelo:</strong> {{ order.brand }} {{ order.model || '' }}</div>
        <div v-if="order.serial_number"><strong>S/N / IMEI:</strong> {{ order.serial_number }}</div>
        <div v-if="order.accessories"><strong>Accesorios:</strong> {{ order.accessories }}</div>
        <div><strong>Falla Reportada:</strong> {{ order.reported_failure }}</div>
      </div>

      <div v-if="order.items && order.items.length > 0" class="mb-2 border-t border-[var(--border-strong)] pt-2 text-left">
        <table class="w-full text-[11px]">
          <thead>
            <tr class="border-b border-[var(--border-subtle)]">
              <th class="py-1 text-left">Detalle</th>
              <th class="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in order.items" :key="item.id">
              <td class="py-1 text-left">
                {{ item.description }}
                <div class="text-[10px] text-[var(--text-secondary)]">Cant: {{ item.quantity }}</div>
              </td>
              <td class="py-1 text-right">{{ formatMoney(Number(item.total || 0)) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="space-y-1 border-t border-[var(--border-strong)] pt-2 text-[11px]">
        <div class="flex justify-between">
          <span>Mano de Obra:</span>
          <span>{{ formatMoney(Number(order.labor_cost || 0)) }}</span>
        </div>
        <div class="flex justify-between">
          <span>Repuestos:</span>
          <span>{{ formatMoney(Number(order.parts_cost || 0)) }}</span>
        </div>
        <div class="mt-1 flex justify-between border-t border-[var(--border-subtle)] pt-1 text-xs font-bold">
          <span>TOTAL ESTIMADO:</span>
          <span>{{ formatMoney(Number(order.total_amount || 0)) }}</span>
        </div>
        <div class="flex justify-between text-[var(--color-success)]">
          <span>Abono:</span>
          <span>{{ formatMoney(Number(order.advance_payment || 0)) }}</span>
        </div>
        <div class="mt-1 flex justify-between border-t border-[var(--border-subtle)] pt-1 font-bold text-[var(--color-danger)]">
          <span>SALDO PENDIENTE:</span>
          <span>{{ formatMoney(Number(order.pending_balance || 0)) }}</span>
        </div>
      </div>

      <div class="mt-4 border-t border-dashed border-[var(--border-strong)] pt-2 text-center text-[10px] text-[var(--text-secondary)]">
        Garantía: {{ order.warranty_days || 30 }} días en mano de obra y repuestos sustituidos.<br />
        Conserve este comprobante para retirar su equipo.
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" size="sm" @click="emit('close')">
          Cerrar
        </Button>
        <Button type="button" variant="primary" size="sm" @click="printTicket">
          <Printer class="h-3.5 w-3.5" />
          Imprimir Ticket
        </Button>
      </div>
    </template>
  </Modal>
</template>
