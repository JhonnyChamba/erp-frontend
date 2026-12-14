<template>
  <div class="pt-5 border-t border-ds-border">
    <div class="rounded-xl border border-ds-border bg-ds-bg p-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <div class="h-9 w-9 rounded-lg bg-ds-primary-soft text-ds-primary flex items-center justify-center shrink-0">
            <ShieldCheck class="h-4 w-4" />
          </div>
          <div>
            <p class="text-sm font-bold text-ds-text mb-0">5. Acceso al Sistema ERP (Usuario &amp; Roles)</p>
            <p class="text-xs text-ds-text-secondary mb-0">
              Permite que el colaborador inicie sesión en el ERP con sus propias credenciales
            </p>
          </div>
        </div>

        <Switch
          id="switchUserAccess"
          :model-value="enableSystemUser"
          :label="enableSystemUser ? 'Acceso Habilitado' : 'Sin Acceso al Sistema'"
          @update:model-value="(v) => emit('update:enableSystemUser', v)"
        />
      </div>

      <div v-if="enableSystemUser" class="space-y-4 pt-3 border-t border-ds-border">
        <div class="flex flex-wrap gap-6">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-ds-text cursor-pointer">
            <input
              type="radio"
              value="create"
              :checked="userMode === 'create'"
              class="accent-ds-primary"
              @change="emit('update:userMode', 'create')"
            />
            <span>Crear nuevo usuario de acceso</span>
          </label>
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-ds-text cursor-pointer">
            <input
              type="radio"
              value="link"
              :checked="userMode === 'link'"
              class="accent-ds-primary"
              @change="emit('update:userMode', 'link')"
            />
            <span>Homologar / Vincular usuario existente</span>
          </label>
        </div>

        <div v-if="userMode === 'create'" class="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div class="md:col-span-5">
            <FormField label="Correo Electrónico (Login)" html-for="emp-user-email" required>
              <Input
                id="emp-user-email"
                :model-value="userEmail"
                type="email"
                mono
                placeholder="usuario@empresa.com"
                @update:model-value="(v) => emit('update:userEmail', v)"
              >
                <template #prefix>
                  <Mail class="h-4 w-4" />
                </template>
              </Input>
            </FormField>
          </div>

          <div class="md:col-span-3">
            <FormField
              label="Contraseña de Acceso"
              html-for="emp-user-pass"
              :required="userPasswordRequired"
            >
              <Input
                id="emp-user-pass"
                :model-value="userPassword"
                type="password"
                :placeholder="userPasswordRequired ? 'Mín. 4 caracteres' : 'En blanco para no cambiar'"
                @update:model-value="(v) => emit('update:userPassword', v)"
              >
                <template #prefix>
                  <Lock class="h-4 w-4" />
                </template>
              </Input>
            </FormField>
          </div>

          <div class="md:col-span-4">
            <FormField label="Rol de Permisos Asignado" html-for="emp-user-role" required>
              <SearchableSelect
                id="emp-user-role"
                :model-value="userRoleId ? String(userRoleId) : ''"
                :options="roleOptions"
                :searchable="false"
                placeholder="Selecciona un rol..."
                @update:model-value="(v) => emit('update:userRoleId', v ? Number(v) : null)"
              />
            </FormField>
          </div>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div class="md:col-span-8">
            <FormField
              label="Seleccionar Usuario del Sistema Existente"
              html-for="emp-existing-user"
              required
              hint="El colaborador quedará enlazado a esta cuenta y podrá identificarse con sus credenciales actuales."
            >
              <SearchableSelect
                id="emp-existing-user"
                :model-value="userId ? String(userId) : ''"
                :options="userOptions"
                placeholder="Selecciona un usuario registrado..."
                search-placeholder="Buscar usuario..."
                @update:model-value="(v) => emit('update:userId', v ? Number(v) : null)"
              />
            </FormField>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Lock, Mail, ShieldCheck } from 'lucide-vue-next'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import { type SearchableSelectOption as SelectOption } from '@/components/ui/SearchableSelect.vue'
import SearchableSelect from '@/components/ui/SearchableSelect.vue'
import Switch from '@/components/ui/Switch.vue'

interface Props {
  enableSystemUser: boolean
  userMode: 'create' | 'link'
  userId: number | null
  userEmail: string
  userPassword: string
  userRoleId: number | null
  userPasswordRequired: boolean
  roleOptions: SelectOption[]
  userOptions: SelectOption[]
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:enableSystemUser', val: boolean): void
  (e: 'update:userMode', val: 'create' | 'link'): void
  (e: 'update:userId', val: number | null): void
  (e: 'update:userEmail', val: string): void
  (e: 'update:userPassword', val: string): void
  (e: 'update:userRoleId', val: number | null): void
}>()
</script>
