<template>
  <div class="mx-auto w-full max-w-3xl">
    <form @submit.prevent="onSubmit">
      <Card padding="lg">
        <FormHeader
          badge="VENTAS • PUNTOS DE EMISIÓN"
          :title="isEditing ? `Editar Punto de Emisión (${serie})` : 'Nuevo Punto de Emisión'"
          subtitle="Configura los datos del punto de emisión y sus secuencias autorizadas por el SRI."
          back-label="Volver al Listado"
          @back="emit('cancel')"
        />

        <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div class="md:col-span-6">
            <FormField
              label="Sucursal / Establecimiento"
              html-for="ep-branch"
              required
              :hint="isEditing ? 'La sucursal está vinculada a este punto y no se modifica para mantener coherencia fiscal.' : undefined"
            >
              <Select
                id="ep-branch"
                v-model="branchValue"
                :options="branchOptions"
                placeholder="-- Selecciona la Sucursal --"
                :disabled="isEditing"
                required
              />
            </FormField>
          </div>

          <div class="md:col-span-6">
            <FormField
              label="N° de Serie (3 dígitos SRI)"
              html-for="ep-serie"
              required
              hint="Ej: 001, 002, 856"
            >
              <Input
                id="ep-serie"
                v-model="localForm.serie"
                maxlength="3"
                mono
                placeholder="001"
                required
              />
            </FormField>
          </div>

          <div class="md:col-span-12">
            <FormField label="Descripción del Punto de Emisión" html-for="ep-desc" required>
              <Input
                id="ep-desc"
                v-model="localForm.description"
                placeholder="Ej: Facturación Mostrador, Caja Principal 1, Punto Norte"
                required
              />
            </FormField>
          </div>

          <div v-if="!isEditing" class="md:col-span-6">
            <FormField
              label="Correlativo Inicial (Facturas)"
              html-for="ep-correlative"
              :hint="`El próximo secuencial será: ${nextSequentialPreview}`"
            >
              <Input
                id="ep-correlative"
                v-model="correlativeValue"
                type="number"
                min="0"
                mono
                placeholder="0"
              />
            </FormField>
          </div>

          <div v-if="isEditing" class="md:col-span-6 flex items-center pt-2">
            <Switch
              id="ep-enabled"
              v-model="localForm.enabled"
              :label="localForm.enabled ? 'Punto Habilitado para Facturación' : 'Punto Deshabilitado'"
            />
          </div>

          <div
            v-if="!isEditing"
            class="md:col-span-12 rounded-xl border border-ds-border bg-ds-bg p-3.5 flex items-start gap-2.5 text-xs text-ds-text-secondary"
          >
            <Info class="h-4 w-4 text-ds-primary shrink-0 mt-0.5" />
            <span>
              Al registrar este punto de emisión, el sistema insertará automáticamente el detalle de 4 secuencias:
              <strong class="text-ds-text">FACTURAS</strong>,
              <strong class="text-ds-text">NOTAS DE CRÉDITO</strong>,
              <strong class="text-ds-text">GUÍAS DE REMISIÓN</strong> y
              <strong class="text-ds-text">NOTAS DE DÉBITO</strong>.
            </span>
          </div>
        </div>

        <FormActions
          :loading="saving"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar Punto de Emisión'"
          @cancel="emit('cancel')"
        />
      </Card>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Info } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Switch from '@/components/ui/Switch.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'

export interface EmissionPointFormState {
  branch_id: number | null
  description: string
  serie: string
  initial_correlative: number
  enabled: boolean
}

interface Props {
  initialData: EmissionPointFormState
  branchOptions: SearchableSelectOption[]
  isEditing: boolean
  serie?: string
  saving: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'submit', payload: EmissionPointFormState): void
  (e: 'cancel'): void
}>()

const localForm = reactive<EmissionPointFormState>({ ...props.initialData })

watch(
  () => props.initialData,
  (next) => {
    localForm.branch_id = next.branch_id
    localForm.description = next.description
    localForm.serie = next.serie
    localForm.initial_correlative = next.initial_correlative
    localForm.enabled = next.enabled
  },
  { deep: true },
)

const branchValue = computed({
  get: () => (localForm.branch_id ? String(localForm.branch_id) : ''),
  set: (v: string) => {
    const n = Number(v)
    localForm.branch_id = Number.isFinite(n) && n > 0 ? n : null
  },
})

const correlativeValue = computed({
  get: () => String(localForm.initial_correlative ?? 0),
  set: (v: string) => {
    localForm.initial_correlative = Number(v || 0)
  },
})

const nextSequentialPreview = computed(() =>
  String((localForm.initial_correlative || 0) + 1).padStart(9, '0'),
)

const onSubmit = () => {
  emit('submit', { ...localForm })
}
</script>
