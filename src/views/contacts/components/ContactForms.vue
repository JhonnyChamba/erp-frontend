<script setup lang="ts">
import { computed } from 'vue'
import { Search } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import FormHeader from '@/components/layout/FormHeader.vue'
import FormActions from '@/components/layout/FormActions.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import SearchableSelect, { type SearchableSelectOption } from '@/components/ui/SearchableSelect.vue'
import Button from '@/components/ui/Button.vue'
import { sanitizeEcuadorDocInput } from '@/lib/services/ecuador-id'
import type { ContactCategoryItem } from '@/services/contacts.service'
import type {
  ContactCategoryFormState,
  CustomerFormState,
  DocTypeOption,
  ProviderFormState,
  SellerFormState,
} from '../contacts.types'

const props = defineProps<{
  showCustomerModal: boolean
  showProviderModal: boolean
  showSellerModal: boolean
  showCategoryModal: boolean
  isEditMode: boolean
  isReadOnly: boolean
  loading: boolean
  lookingUpDoc: boolean
  formCustomer: CustomerFormState
  formProvider: ProviderFormState
  formSeller: SellerFormState
  formCategory: ContactCategoryFormState
  customerDocTypeOptions: DocTypeOption[]
  providerDocTypeOptions: DocTypeOption[]
  sellerDocTypeOptions: DocTypeOption[]
  customerCategories: ContactCategoryItem[]
  providerCategories: ContactCategoryItem[]
  sellerCategories: ContactCategoryItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save-customer'): void
  (e: 'save-provider'): void
  (e: 'save-seller'): void
  (e: 'save-category'): void
  (e: 'lookup-customer'): void
  (e: 'lookup-provider'): void
  (e: 'lookup-seller'): void
}>()

const onDocInput = (targetForm: { tipo_documento: string; num_document: string }, val: string) => {
  targetForm.num_document = sanitizeEcuadorDocInput(val, targetForm.tipo_documento)
}

const onPhoneInput = (targetForm: { telefono: string }, val: string) => {
  targetForm.telefono = val.replace(/\D/g, '').slice(0, 10)
}

const activeInactiveOptions: SearchableSelectOption[] = [
  { value: 'activo', label: 'Activo' },
  { value: 'inactivo', label: 'Inactivo' },
]

const providerPaymentOptions: SearchableSelectOption[] = [
  { value: 'contado', label: 'Contado' },
  { value: 'credito_15', label: 'Crédito 15 días' },
  { value: 'credito_30', label: 'Crédito 30 días' },
  { value: 'credito_60', label: 'Crédito 60 días' },
  { value: 'transferencia', label: 'Transferencia' },
]

const contactCategoryTypeOptions: SearchableSelectOption[] = [
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'PROVEEDOR', label: 'Proveedor' },
  { value: 'VENDEDOR', label: 'Vendedor' },
]

const formatCategoryOption = (c: ContactCategoryItem): SearchableSelectOption => ({
  value: c.id,
  label: c.status ? c.name : `${c.name} (Inactiva)`,
})

const customerCategoryOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Sin categoría' },
  ...props.customerCategories.map(formatCategoryOption),
])

const providerCategoryOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Sin categoría' },
  ...props.providerCategories.map(formatCategoryOption),
])

const sellerCategoryOptions = computed<SearchableSelectOption[]>(() => [
  { value: '', label: 'Sin categoría' },
  ...props.sellerCategories.map(formatCategoryOption),
])
</script>

<template>
  <!-- CLIENTE -->
  <Card v-if="showCustomerModal" padding="lg">
    <FormHeader
      badge="CONTACTOS • CLIENTES"
      :title="
        isReadOnly
          ? 'Detalle de Cliente'
          : isEditMode
            ? 'Editar Cliente'
            : 'Registrar Nuevo Cliente'
      "
      :is-read-only="isReadOnly"
      back-label="Volver al listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-customer')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <FormField label="Tipo Documento" required class="md:col-span-5">
            <SearchableSelect
              v-model="props.formCustomer.tipo_documento"
              :options="customerDocTypeOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
            />
          </FormField>

          <FormField label="Número Documento" required class="md:col-span-7">
            <div class="flex items-center gap-2">
              <Input
                :model-value="formCustomer.num_document"
                :maxlength="
                  formCustomer.tipo_documento === '04' || formCustomer.tipo_documento === '07'
                    ? 13
                    : formCustomer.tipo_documento === '05'
                      ? 10
                      : 20
                "
                class="font-mono"
                placeholder="Ej. 1718293847"
                required
                @update:model-value="onDocInput(props.formCustomer, String($event))"
                @keyup.enter.prevent="emit('lookup-customer')"
              />
              <Button
                v-if="
                  !isReadOnly &&
                  (formCustomer.tipo_documento === '05' || formCustomer.tipo_documento === '04')
                "
                type="button"
                variant="outline"
                :loading="lookingUpDoc"
                :disabled="lookingUpDoc"
                title="Consultar en Registro Civil / SRI"
                @click="emit('lookup-customer')"
              >
                <Search v-if="!lookingUpDoc" class="h-4 w-4" />
                <span class="hidden sm:inline">SRI</span>
              </Button>
            </div>
          </FormField>

          <FormField label="Nombre / Razón Social" required class="md:col-span-12">
            <Input
              v-model="props.formCustomer.razon_social"
              placeholder="Nombre completo o Razón Social"
              required
            />
          </FormField>

          <FormField label="Nombre Comercial (Opcional)" class="md:col-span-12">
            <Input
              v-model="props.formCustomer.nombre_comercial"
              placeholder="Ej. Comercial Los Andes"
            />
          </FormField>

          <FormField label="Teléfono / Celular" class="md:col-span-6">
            <Input
              :model-value="formCustomer.telefono"
              maxlength="10"
              class="font-mono"
              placeholder="0991234567"
              @update:model-value="onPhoneInput(props.formCustomer, String($event))"
            />
          </FormField>

          <FormField label="Correo Electrónico" class="md:col-span-6">
            <Input
              v-model="props.formCustomer.email"
              type="email"
              placeholder="cliente@correo.com"
            />
          </FormField>

          <FormField label="Dirección" class="md:col-span-8">
            <Input
              v-model="props.formCustomer.direccion"
              placeholder="Calle principal y secundaria"
            />
          </FormField>

          <FormField label="Ciudad" class="md:col-span-4">
            <Input v-model="props.formCustomer.ciudad" placeholder="Quito" />
          </FormField>

          <FormField label="Categoría (Opcional)" class="md:col-span-6">
            <SearchableSelect
              :model-value="props.formCustomer.category_id ?? ''"
              :options="customerCategoryOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="props.formCustomer.category_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField v-if="isEditMode" label="Estado" class="md:col-span-6">
            <SearchableSelect
              v-model="props.formCustomer.estado"
              :options="activeInactiveOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="loading"
        :submit-label="isEditMode ? 'Guardar Cambios' : 'Registrar'"
        @cancel="emit('close')"
      />
    </form>
  </Card>

  <!-- PROVEEDOR -->
  <Card v-else-if="showProviderModal" padding="lg">
    <FormHeader
      badge="CONTACTOS • PROVEEDORES"
      :title="
        isReadOnly
          ? 'Detalle de Proveedor'
          : isEditMode
            ? 'Editar Proveedor'
            : 'Registrar Nuevo Proveedor'
      "
      :is-read-only="isReadOnly"
      back-label="Volver al listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-provider')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <FormField label="Tipo Documento" required class="md:col-span-5">
            <SearchableSelect
              v-model="props.formProvider.tipo_documento"
              :options="providerDocTypeOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
            />
          </FormField>

          <FormField label="Número Documento / RUC" required class="md:col-span-7">
            <div class="flex items-center gap-2">
              <Input
                :model-value="formProvider.num_document"
                :maxlength="
                  formProvider.tipo_documento === '04'
                    ? 13
                    : formProvider.tipo_documento === '05'
                      ? 10
                      : 20
                "
                class="font-mono"
                placeholder="Ej. 1790013820001"
                required
                @update:model-value="onDocInput(props.formProvider, String($event))"
                @keyup.enter.prevent="emit('lookup-provider')"
              />
              <Button
                v-if="
                  !isReadOnly &&
                  (formProvider.tipo_documento === '05' || formProvider.tipo_documento === '04')
                "
                type="button"
                variant="outline"
                :loading="lookingUpDoc"
                :disabled="lookingUpDoc"
                title="Consultar en SRI / Registro Civil"
                @click="emit('lookup-provider')"
              >
                <Search v-if="!lookingUpDoc" class="h-4 w-4" />
                <span class="hidden sm:inline">SRI</span>
              </Button>
            </div>
          </FormField>

          <FormField label="Razón Social / Empresa" required class="md:col-span-12">
            <Input
              v-model="props.formProvider.razon_social"
              placeholder="Nombre legal de la empresa proveedora"
              required
            />
          </FormField>

          <FormField label="Nombre Comercial" class="md:col-span-12">
            <Input
              v-model="props.formProvider.nombre_comercial"
              placeholder="Marca o nombre comercial"
            />
          </FormField>

          <FormField label="Teléfono de Contacto" class="md:col-span-6">
            <Input
              :model-value="formProvider.telefono"
              maxlength="10"
              class="font-mono"
              placeholder="0991234567"
              @update:model-value="onPhoneInput(props.formProvider, String($event))"
            />
          </FormField>

          <FormField label="Correo de Pagos / Ventas" class="md:col-span-6">
            <Input
              v-model="props.formProvider.email"
              type="email"
              placeholder="pagos@proveedor.com"
            />
          </FormField>

          <FormField label="Dirección" class="md:col-span-12">
            <Input
              v-model="props.formProvider.direccion"
              placeholder="Dirección fiscal o almacén"
            />
          </FormField>

          <FormField label="Forma de Pago" class="md:col-span-4">
            <SearchableSelect
              v-model="props.formProvider.forma_pago"
              :options="providerPaymentOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>

          <FormField label="Banco (Opcional)" class="md:col-span-4">
            <Input v-model="props.formProvider.banco" placeholder="Ej. Banco Pichincha" />
          </FormField>

          <FormField label="N° Cuenta Bancaria" class="md:col-span-4">
            <Input
              v-model="props.formProvider.num_cuenta"
              class="font-mono"
              placeholder="2100xxxxxx"
            />
          </FormField>

          <FormField label="Categoría (Opcional)" class="md:col-span-6">
            <SearchableSelect
              :model-value="props.formProvider.category_id ?? ''"
              :options="providerCategoryOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="props.formProvider.category_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField v-if="isEditMode" label="Estado" class="md:col-span-6">
            <SearchableSelect
              v-model="props.formProvider.estado"
              :options="activeInactiveOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="loading"
        :submit-label="isEditMode ? 'Guardar Cambios' : 'Registrar'"
        @cancel="emit('close')"
      />
    </form>
  </Card>

  <!-- VENDEDOR -->
  <Card v-else-if="showSellerModal" padding="lg">
    <FormHeader
      badge="CONTACTOS • VENDEDORES"
      :title="
        isReadOnly
          ? 'Detalle de Vendedor'
          : isEditMode
            ? 'Editar Vendedor'
            : 'Registrar Nuevo Vendedor'
      "
      :is-read-only="isReadOnly"
      back-label="Volver al listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-seller')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <FormField label="Tipo Documento" required class="md:col-span-5">
            <SearchableSelect
              v-model="props.formSeller.tipo_documento"
              :options="sellerDocTypeOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
            />
          </FormField>

          <FormField label="Número Documento" required class="md:col-span-7">
            <div class="flex items-center gap-2">
              <Input
                :model-value="formSeller.num_document"
                :maxlength="
                  formSeller.tipo_documento === '04'
                    ? 13
                    : formSeller.tipo_documento === '05'
                      ? 10
                      : 20
                "
                class="font-mono"
                placeholder="Ej. 1720394857"
                required
                @update:model-value="onDocInput(props.formSeller, String($event))"
                @keyup.enter.prevent="emit('lookup-seller')"
              />
              <Button
                v-if="
                  !isReadOnly &&
                  (formSeller.tipo_documento === '05' || formSeller.tipo_documento === '04')
                "
                type="button"
                variant="outline"
                :loading="lookingUpDoc"
                :disabled="lookingUpDoc"
                title="Consultar en Registro Civil / SRI"
                @click="emit('lookup-seller')"
              >
                <Search v-if="!lookingUpDoc" class="h-4 w-4" />
                <span class="hidden sm:inline">SRI</span>
              </Button>
            </div>
          </FormField>

          <FormField label="Nombres" required class="md:col-span-6">
            <Input v-model="props.formSeller.nombres" placeholder="Nombres completos" required />
          </FormField>

          <FormField label="Apellidos" required class="md:col-span-6">
            <Input v-model="props.formSeller.apellidos" placeholder="Apellidos completos" required />
          </FormField>

          <FormField label="Teléfono / Celular" class="md:col-span-6">
            <Input
              :model-value="formSeller.telefono"
              maxlength="10"
              class="font-mono"
              placeholder="0992345678"
              @update:model-value="onPhoneInput(props.formSeller, String($event))"
            />
          </FormField>

          <FormField label="Correo Electrónico" class="md:col-span-6">
            <Input
              v-model="props.formSeller.email"
              type="email"
              placeholder="vendedor@empresa.com"
            />
          </FormField>

          <FormField label="Dirección Residencial" class="md:col-span-12">
            <Input
              v-model="props.formSeller.direccion"
              placeholder="Sector o calles de domicilio"
            />
          </FormField>

          <FormField label="Porcentaje de Comisión (%)" class="md:col-span-6">
            <Input
              v-model.number="props.formSeller.comision_pct"
              type="number"
              step="0.1"
              min="0"
              max="100"
              placeholder="5.0"
            />
          </FormField>

          <FormField label="Categoría (Opcional)" class="md:col-span-6">
            <SearchableSelect
              :model-value="props.formSeller.category_id ?? ''"
              :options="sellerCategoryOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="props.formSeller.category_id = $event ? Number($event) : null"
            />
          </FormField>

          <FormField v-if="isEditMode" label="Estado" class="md:col-span-6">
            <SearchableSelect
              v-model="props.formSeller.estado"
              :options="activeInactiveOptions"
              :searchable="false"
              :disabled="isReadOnly"
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="loading"
        :submit-label="isEditMode ? 'Guardar Cambios' : 'Registrar'"
        @cancel="emit('close')"
      />
    </form>
  </Card>

  <!-- CATEGORÍA DE CONTACTOS -->
  <Card v-else-if="showCategoryModal" padding="lg">
    <FormHeader
      badge="CONTACTOS • CATEGORÍAS"
      :title="
        isReadOnly
          ? 'Detalle de Categoría'
          : isEditMode
            ? 'Editar Categoría'
            : 'Registrar Nueva Categoría'
      "
      :is-read-only="isReadOnly"
      back-label="Volver al listado"
      @back="emit('close')"
    />

    <form class="mt-6 space-y-6" @submit.prevent="emit('save-category')">
      <fieldset :disabled="isReadOnly" class="m-0 min-w-0 border-0 p-0">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <FormField label="Código" required class="md:col-span-4">
            <Input
              v-model="props.formCategory.code"
              class="font-mono uppercase"
              placeholder="Ej. CAT-VIP"
              required
            />
          </FormField>

          <FormField label="Tipo de Contacto" required class="md:col-span-8">
            <SearchableSelect
              v-model="props.formCategory.category_type"
              :options="contactCategoryTypeOptions"
              :searchable="false"
              :disabled="isReadOnly"
              required
            />
          </FormField>

          <FormField label="Nombre de la Categoría" required class="md:col-span-12">
            <Input
              v-model="props.formCategory.name"
              placeholder="Ej. Clientes Mayoristas"
              required
            />
          </FormField>

          <FormField label="Descripción (Opcional)" class="md:col-span-12">
            <Input
              v-model="props.formCategory.description"
              placeholder="Breve descripción de uso o criterios..."
            />
          </FormField>

          <FormField v-if="isEditMode" label="Estado" class="md:col-span-6">
            <SearchableSelect
              :model-value="props.formCategory.status ? 'activo' : 'inactivo'"
              :options="activeInactiveOptions"
              :searchable="false"
              :disabled="isReadOnly"
              @update:model-value="props.formCategory.status = $event === 'activo'"
            />
          </FormField>
        </div>
      </fieldset>

      <FormActions
        :is-read-only="isReadOnly"
        :saving="loading"
        :submit-label="isEditMode ? 'Guardar Cambios' : 'Registrar'"
        @cancel="emit('close')"
      />
    </form>
  </Card>
</template>
