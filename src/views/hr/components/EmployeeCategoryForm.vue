<template>
  <div class="mx-auto w-full max-w-3xl">
    <form @submit.prevent="onSubmit">
      <Card padding="lg">
        <FormHeader
          badge="RR.HH. • CARGOS Y ESPECIALIDADES"
          :title="isReadOnly ? 'Detalle de Cargo' : isEditing ? 'Editar Cargo' : 'Nuevo Cargo / Especialidad'"
          subtitle="Define el nombre del puesto, responsabilidades y comisión sugerida."
          :is-read-only="isReadOnly"
          @back="emit('cancel')"
        />

        <fieldset :disabled="isReadOnly" class="border-0 p-0 m-0 min-w-0">
          <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div class="md:col-span-8">
              <FormField label="Nombre del Cargo / Especialidad" html-for="cat-name" required :error="errors.name">
                <Input
                  id="cat-name"
                  v-model="localForm.name"
                  placeholder="Ej. Manicurista / Pedicurista, Esteticista, Cajera..."
                  :error="errors.name"
                  required
                />
              </FormField>
            </div>

            <div class="md:col-span-4">
              <FormField
                label="% Comisión Sugerida"
                html-for="cat-commission"
                :error="errors.default_commission_rate"
              >
                <Input
                  id="cat-commission"
                  v-model="localForm.default_commission_rate"
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  mono
                  placeholder="40"
                  :error="errors.default_commission_rate"
                />
              </FormField>
            </div>

            <div class="md:col-span-12">
              <FormField label="Descripción" html-for="cat-desc">
                <Textarea
                  id="cat-desc"
                  v-model="localForm.description"
                  :rows="3"
                  placeholder="Breve descripción de funciones y responsabilidades..."
                />
              </FormField>
            </div>
          </div>
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="saving"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar Cargo'"
          @cancel="emit('cancel')"
        />
      </Card>
    </form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import Card from '@/components/ui/Card.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import Textarea from '@/components/ui/Textarea.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import { employeeCategorySchema } from '@/lib/validation/schemas/employee-category.schema'

export interface EmployeeCategoryFormState {
  name: string
  description: string
  default_commission_rate: number
  active: boolean
}

interface Props {
  initialData: EmployeeCategoryFormState
  isEditing: boolean
  isReadOnly: boolean
  saving: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'submit', payload: EmployeeCategoryFormState): void
  (e: 'cancel'): void
}>()

const localForm = reactive<EmployeeCategoryFormState>({ ...props.initialData })
const errors = ref<{ name?: string; default_commission_rate?: string }>({})

watch(
  () => props.initialData,
  (next) => {
    localForm.name = next.name
    localForm.description = next.description
    localForm.default_commission_rate = next.default_commission_rate
    localForm.active = next.active
    errors.value = {}
  },
  { deep: true },
)

const onSubmit = () => {
  if (props.isReadOnly) return
  const parsed = employeeCategorySchema.safeParse(localForm)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors
    errors.value = {
      name: fieldErrors.name?.[0],
      default_commission_rate: fieldErrors.default_commission_rate?.[0],
    }
    return
  }
  errors.value = {}
  emit('submit', {
    name: parsed.data.name,
    description: parsed.data.description,
    default_commission_rate: parsed.data.default_commission_rate,
    active: parsed.data.active,
  })
}
</script>
