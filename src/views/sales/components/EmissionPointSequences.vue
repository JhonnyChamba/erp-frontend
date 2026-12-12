<template>
  <div class="mx-auto w-full max-w-4xl">
    <Card padding="lg">
      <FormHeader
        :badge="`${point.branch?.code || '001'} - ${point.branch?.name || 'Sucursal'} • SERIE ${point.serie}`"
        :title="`Punto de Emisión: ${point.description}`"
        subtitle="Secuencias activas y correlativos para emisión de documentos electrónicos SRI."
        back-label="Volver al Listado"
        @back="emit('back')"
      />

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-ds-border bg-ds-surface-alt text-xs font-semibold uppercase tracking-wider text-ds-text-secondary">
              <th class="px-3.5 py-2.5 w-12">N°</th>
              <th class="px-3.5 py-2.5">Comprobante</th>
              <th class="px-3.5 py-2.5 text-center">N° de Serie</th>
              <th class="px-3.5 py-2.5 text-center">Correlativo</th>
              <th class="px-3.5 py-2.5 text-center">Próximo a Emitir</th>
              <th class="px-3.5 py-2.5 text-right">Acción</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ds-border">
            <tr
              v-for="(seq, index) in point.sequences"
              :key="seq.id"
              class="hover:bg-ds-surface-hover/50"
            >
              <td class="px-3.5 py-3 text-ds-text-secondary font-semibold">{{ index + 1 }}</td>
              <td class="px-3.5 py-3 font-semibold text-ds-text">{{ seq.document_type }}</td>
              <td class="px-3.5 py-3 text-center font-mono text-ds-text-secondary">{{ seq.serie }}</td>
              <td class="px-3.5 py-3">
                <div class="w-28 mx-auto">
                  <Input
                    :model-value="correlatives[seq.id] ?? seq.correlative"
                    type="number"
                    min="0"
                    mono
                    @update:model-value="(v) => emit('update-correlative', seq.id, Number(v || 0))"
                  />
                </div>
              </td>
              <td class="px-3.5 py-3 text-center">
                <Badge variant="primary" class="font-mono">
                  {{ formatSequential(point.branch?.code, seq.serie, (correlatives[seq.id] ?? seq.correlative) + 1) }}
                </Badge>
              </td>
              <td class="px-3.5 py-3 text-right">
                <Button
                  size="sm"
                  :loading="savingSequenceId === seq.id"
                  :disabled="savingSequenceId === seq.id || (correlatives[seq.id] ?? seq.correlative) === seq.correlative"
                  @click="emit('save-sequence', seq)"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  <span>Guardar</span>
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="text-xs text-ds-text-muted mt-4 mb-0">
        El correlativo se actualiza automáticamente al emitir comprobantes en el sistema.
      </p>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'
import type { EmissionPointItem, EmissionPointSequence } from '@/services/emission-points.service'
import { formatSequential } from '@/lib/services/formatters'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import FormHeader from '@/components/layout/FormHeader.vue'

interface Props {
  point: EmissionPointItem
  correlatives: Record<number, number>
  savingSequenceId: number | null
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'update-correlative', seqId: number, value: number): void
  (e: 'save-sequence', seq: EmissionPointSequence): void
}>()
</script>
