<template>
  <Modal :open="Boolean(order)" title="Ticket de Orden de Servicio" size="sm" @close="emit('close')">
    <div v-if="order" id="printableTicketArea" class="font-mono text-xs text-ds-text space-y-3">
      <div class="text-center">
        <p class="text-sm font-bold text-ds-text mb-0">SPA &amp; CENTRO DE BELLEZA</p>
        <p class="text-[11px] text-ds-text-secondary mb-2">ORDEN DE ATENCIÓN</p>
        <div class="border-y border-ds-border-strong py-1.5 my-2">
          <span class="text-base font-bold text-ds-text">{{ order.order_number }}</span>
        </div>
      </div>

      <div class="space-y-0.5 text-[11px]">
        <div><strong>Fecha:</strong> {{ order.appointment_date }}</div>
        <div><strong>Hora:</strong> {{ formatTime(order.start_time) }} - {{ formatTime(order.end_time) }}</div>
        <div><strong>Cliente:</strong> {{ order.customer?.razon_social }}</div>
        <div><strong>Cédula:</strong> {{ order.customer?.num_document }}</div>
        <div><strong>Especialista:</strong> {{ order.employee?.first_name }} {{ order.employee?.last_name }}</div>
      </div>

      <div class="border-t border-ds-border-strong pt-2">
        <table class="w-full text-[11px]">
          <thead>
            <tr class="border-b border-ds-border text-ds-text-secondary">
              <th class="text-left pb-1">Servicio</th>
              <th class="text-right pb-1">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ds-border">
            <tr v-for="item in order.items" :key="item.id">
              <td class="py-1.5 pr-2">
                <div>{{ item.service_name }}</div>
                <div class="text-[10px] text-ds-text-secondary">({{ item.duration_minutes }} min)</div>
              </td>
              <td class="py-1.5 text-right whitespace-nowrap">
                {{ formatMoney(item.total || item.price * 1.15) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="border-t border-ds-border-strong pt-2 space-y-1 text-[11px]">
        <div class="flex justify-between">
          <span>Subtotal:</span>
          <span>{{ formatMoney(order.subtotal) }}</span>
        </div>
        <div class="flex justify-between">
          <span>IVA 15%:</span>
          <span>{{ formatMoney(order.tax_amount) }}</span>
        </div>
        <div class="flex justify-between font-bold text-sm border-t border-ds-border pt-1.5 mt-1">
          <span>TOTAL:</span>
          <span>{{ formatMoney(order.total_estimated) }}</span>
        </div>
      </div>

      <div v-if="order.notes" class="border-t border-ds-border pt-2 text-[11px] text-ds-text-secondary">
        <strong>Notas:</strong> {{ order.notes }}
      </div>

      <div class="border-t border-dashed border-ds-border pt-3 text-center text-[10px] text-ds-text-secondary">
        ¡Gracias por su visita!<br />
        Este ticket es una orden de trabajo interna.
      </div>
    </div>

    <template #footer>
      <Button variant="outline" size="sm" @click="emit('close')">Cerrar</Button>
      <Button size="sm" @click="printTicket">
        <Printer class="h-3.5 w-3.5" />
        <span>Imprimir</span>
      </Button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { Printer } from 'lucide-vue-next'
import type { Appointment } from '@/services/appointments.service'
import { formatMoney } from '@/lib/services/formatters'
import Button from '@/components/ui/Button.vue'
import Modal from '@/components/ui/Modal.vue'

interface Props {
  order: Appointment | null
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const formatTime = (timeStr?: string) => (timeStr ? timeStr.substring(0, 5) : '')

const printTicket = () => {
  window.print()
}
</script>
