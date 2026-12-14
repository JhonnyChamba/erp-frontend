<template>
  <div class="mx-auto w-full max-w-5xl">
    <form @submit.prevent="emit('submit', { ...localForm })">
      <Card padding="lg">
        <FormHeader
          badge="RR.HH. • COLABORADORES"
          :title="isReadOnly ? 'Detalle del Colaborador' : isEditing ? 'Editar Ficha del Colaborador' : 'Registrar Nuevo Colaborador'"
          subtitle="Información personal, contrato, nómina y configuración de citas"
          :is-read-only="isReadOnly"
          @back="emit('cancel')"
        />

        <fieldset :disabled="isReadOnly" class="border-0 p-0 m-0 min-w-0 space-y-6">
          <!-- 1. Datos personales -->
          <section class="space-y-3">
            <h3 class="text-sm font-bold text-ds-text flex items-center gap-2 mb-0">
              <UserCheck class="h-4 w-4 text-ds-primary" />
              <span>1. Información Personal y Contacto</span>
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <FormField label="Tipo Identificación" html-for="emp-idtype" required>
                <SearchableSelect id="emp-idtype" v-model="localForm.id_type" :options="docTypeOptions" :searchable="false" required />
              </FormField>

              <FormField label="Número de Identificación" html-for="emp-idnum" required>
                <Input id="emp-idnum" v-model="localForm.id_number" mono placeholder="Ej. 1723064117" required />
              </FormField>

              <FormField label="Nombres" html-for="emp-fname" required>
                <Input id="emp-fname" v-model="localForm.first_name" placeholder="Ej. Andrea Nicole" required />
              </FormField>

              <FormField label="Apellidos" html-for="emp-lname" required>
                <Input id="emp-lname" v-model="localForm.last_name" placeholder="Ej. Mendoza Morales" required />
              </FormField>

              <FormField label="Teléfono / WhatsApp" html-for="emp-phone">
                <Input id="emp-phone" v-model="localForm.phone" mono placeholder="Ej. 0998765432" />
              </FormField>

              <FormField label="Correo Electrónico" html-for="emp-email">
                <Input id="emp-email" v-model="localForm.email" type="email" placeholder="andrea@gmail.com" />
              </FormField>

              <FormField label="Fecha de Nacimiento" html-for="emp-bday">
                <Input id="emp-bday" v-model="localForm.birth_date" type="date" />
              </FormField>

              <FormField label="Género" html-for="emp-gender">
                <SearchableSelect id="emp-gender" v-model="localForm.gender" :options="genderOptions" :searchable="false" />
              </FormField>

              <div class="sm:col-span-2 lg:col-span-4">
                <FormField label="Dirección Domiciliaria" html-for="emp-address">
                  <Input id="emp-address" v-model="localForm.address" placeholder="Calle principal, número y sector" />
                </FormField>
              </div>
            </div>
          </section>

          <!-- 2. Datos laborales -->
          <section class="space-y-3 pt-5 border-t border-ds-border">
            <h3 class="text-sm font-bold text-ds-text flex items-center gap-2 mb-0">
              <Briefcase class="h-4 w-4 text-ds-primary" />
              <span>2. Cargo, Sucursal y Condiciones Laborales</span>
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <FormField label="Cargo / Especialidad" html-for="emp-cat" required>
                <SearchableSelect id="emp-cat" v-model="categoryValue" :options="categoryOptions" :searchable="false" required />
              </FormField>

              <FormField label="Sucursal Asignada" html-for="emp-branch">
                <SearchableSelect id="emp-branch" v-model="branchValue" :options="branchOptions" :searchable="false" />
              </FormField>

              <FormField label="Fecha de Ingreso" html-for="emp-hire" required>
                <Input id="emp-hire" v-model="localForm.hire_date" type="date" required />
              </FormField>

              <FormField label="Tipo de Contrato" html-for="emp-contract">
                <SearchableSelect id="emp-contract" v-model="localForm.contract_type" :options="contractOptions" :searchable="false" />
              </FormField>

              <FormField label="Sueldo Base Mensual ($)" html-for="emp-salary">
                <Input id="emp-salary" v-model="salaryValue" type="number" step="0.01" min="0" mono placeholder="460.00" />
              </FormField>

              <FormField label="Frecuencia de Pago" html-for="emp-freq">
                <SearchableSelect id="emp-freq" v-model="localForm.payment_frequency" :options="frequencyOptions" :searchable="false" />
              </FormField>

              <div class="sm:col-span-2">
                <FormField label="Código Afiliación IESS" html-for="emp-iess">
                  <Input id="emp-iess" v-model="localForm.iess_affiliation_code" mono placeholder="Ej. 1723064117001" />
                </FormField>
              </div>
            </div>
          </section>

          <!-- 3. Agenda de citas -->
          <section class="pt-5 border-t border-ds-border">
            <div class="rounded-xl border border-ds-border bg-ds-bg p-4 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <div class="h-9 w-9 rounded-lg bg-ds-primary-soft text-ds-primary flex items-center justify-center shrink-0">
                    <CalendarCheck class="h-4 w-4" />
                  </div>
                  <div>
                    <p class="text-sm font-bold text-ds-text mb-0">3. Configuración para Agenda de Citas / Spa</p>
                    <p class="text-xs text-ds-text-secondary mb-0">
                      Permite que esta persona atienda clientes y reciba citas en el calendario
                    </p>
                  </div>
                </div>
                <Switch
                  id="switchSpa"
                  v-model="localForm.accepts_appointments"
                  :label="localForm.accepts_appointments ? 'Habilitada en Calendario' : 'No atiende citas'"
                />
              </div>

              <div v-if="localForm.accepts_appointments" class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-ds-border">
                <div>
                  <p class="text-xs font-medium text-ds-text-secondary mb-2">Color Identificativo en Calendario</p>
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      v-for="color in CALENDAR_COLORS"
                      :key="color"
                      type="button"
                      :style="{ backgroundColor: color }"
                      :class="[
                        'h-7 w-7 rounded-full cursor-pointer transition-transform border-2',
                        localForm.calendar_color === color ? 'scale-110 border-ds-text' : 'border-transparent',
                      ]"
                      @click="localForm.calendar_color = color"
                    />
                  </div>
                </div>

                <FormField
                  label="Porcentaje de Comisión por Servicio (%)"
                  html-for="emp-commission"
                  hint="Porcentaje acumulable en reportes de liquidación por servicios realizados"
                >
                  <Input
                    id="emp-commission"
                    v-model="commissionValue"
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    mono
                    placeholder="Ej. 40"
                  />
                </FormField>
              </div>
            </div>
          </section>

          <!-- 4. Datos bancarios -->
          <section class="space-y-3 pt-5 border-t border-ds-border">
            <h3 class="text-sm font-bold text-ds-text flex items-center gap-2 mb-0">
              <CreditCard class="h-4 w-4 text-ds-primary" />
              <span>4. Datos Bancarios para Transferencias de Sueldo</span>
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label="Institución Bancaria" html-for="emp-bank">
                <Input id="emp-bank" v-model="localForm.bank_name" placeholder="Banco Pichincha, Guayaquil, Produbanco..." />
              </FormField>
              <FormField label="Tipo de Cuenta" html-for="emp-acc-type">
                <SearchableSelect id="emp-acc-type" v-model="localForm.bank_account_type" :options="bankTypeOptions" :searchable="false" />
              </FormField>
              <FormField label="Número de Cuenta" html-for="emp-acc-num">
                <Input id="emp-acc-num" v-model="localForm.bank_account_number" mono placeholder="2200123456" />
              </FormField>
            </div>
          </section>

          <!-- 5. Acceso ERP -->
          <EmployeeAccessSection
            v-model:enable-system-user="localForm.enable_system_user"
            v-model:user-mode="localForm.user_mode"
            v-model:user-id="localForm.user_id"
            v-model:user-email="localForm.user_email"
            v-model:user-password="localForm.user_password"
            v-model:user-role-id="localForm.user_role_id"
            :user-password-required="userPasswordRequired"
            :role-options="roleOptions"
            :user-options="userOptions"
          />
        </fieldset>

        <FormActions
          :is-read-only="isReadOnly"
          :loading="saving"
          :submit-label="isEditing ? 'Guardar Cambios' : 'Registrar Colaborador'"
          @cancel="emit('cancel')"
        />
      </Card>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Briefcase, CalendarCheck, CreditCard, UserCheck } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption as SelectOption } from '@/components/ui/SearchableSelect.vue'
import Switch from '@/components/ui/Switch.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import EmployeeAccessSection from './EmployeeAccessSection.vue'

export interface EmployeeFormState {
  first_name: string
  last_name: string
  id_type: string
  id_number: string
  birth_date: string
  gender: string
  phone: string
  email: string
  address: string
  branch_id: number | null
  category_id: number | null
  hire_date: string
  contract_type: string
  base_salary: number
  payment_frequency: string
  bank_name: string
  bank_account_type: string
  bank_account_number: string
  iess_affiliation_code: string
  accepts_appointments: boolean
  calendar_color: string
  commission_rate: number
  status: string
  enable_system_user: boolean
  user_mode: 'create' | 'link'
  user_id: number | null
  user_email: string
  user_password: string
  user_role_id: number | null
}

const CALENDAR_COLORS = [
  '#2563eb', '#ec4899', '#8b5cf6', '#10b981',
  '#0284c7', '#f59e0b', '#ef4444', '#6366f1',
]

const genderOptions: SelectOption[] = [
  { value: 'Femenino', label: 'Femenino' },
  { value: 'Masculino', label: 'Masculino' },
  { value: 'Otro', label: 'Otro' },
]

const contractOptions: SelectOption[] = [
  { value: 'INDEFINIDO', label: 'Indefinido' },
  { value: 'PLAZO_FIJO', label: 'Plazo Fijo (1 año)' },
  { value: 'SERVICIOS_PRESTADOS', label: 'Servicios Prestados / Honorarios' },
  { value: 'EVENTUAL', label: 'Eventual / Prueba' },
]

const frequencyOptions: SelectOption[] = [
  { value: 'MENSUAL', label: 'Mensual' },
  { value: 'QUINCENAL', label: 'Quincenal' },
  { value: 'SEMANAL', label: 'Semanal' },
]

const bankTypeOptions: SelectOption[] = [
  { value: 'AHORROS', label: 'Cuenta de Ahorros' },
  { value: 'CORRIENTE', label: 'Cuenta Corriente' },
]

interface Props {
  initialData: EmployeeFormState
  isEditing: boolean
  isReadOnly: boolean
  saving: boolean
  userPasswordRequired: boolean
  docTypeOptions: SelectOption[]
  categoryOptions: SelectOption[]
  branchOptions: SelectOption[]
  roleOptions: SelectOption[]
  userOptions: SelectOption[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'submit', payload: EmployeeFormState): void
  (e: 'cancel'): void
  (e: 'category-change', categoryId: number | null): void
}>()

const localForm = reactive<EmployeeFormState>({ ...props.initialData })

watch(
  () => props.initialData,
  (next) => {
    Object.assign(localForm, next)
  },
  { deep: true },
)

const categoryValue = computed({
  get: () => (localForm.category_id ? String(localForm.category_id) : ''),
  set: (v: string) => {
    const id = v ? Number(v) : null
    localForm.category_id = id
    emit('category-change', id)
  },
})

const branchValue = computed({
  get: () => (localForm.branch_id ? String(localForm.branch_id) : ''),
  set: (v: string) => {
    localForm.branch_id = v ? Number(v) : null
  },
})

const salaryValue = computed({
  get: () => String(localForm.base_salary ?? 0),
  set: (v: string) => {
    localForm.base_salary = Number(v || 0)
  },
})

const commissionValue = computed({
  get: () => String(localForm.commission_rate ?? 0),
  set: (v: string) => {
    localForm.commission_rate = Number(v || 0)
  },
})
</script>
