<script setup lang="ts">
import { ref, watch } from 'vue'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import FormField from '@/components/ui/FormField.vue'
import Input from '@/components/ui/Input.vue'
import { campeonatoService } from '@/services/campeonato.service'
import { toastService as toast } from '@/lib/services/toast'

const props = defineProps<{
  isOpen: boolean
  editionId: number | null
  editionName: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved'): void
}>()

const loading = ref(false)
const saving = ref(false)

const form = ref({
  registrations_enabled: true,
  registration_start_date: '',
  registration_end_date: '',
  require_registration_approval: false,
  allow_mass_registration: true,
  allow_re_registration: true,
  transfers_enabled: true,
  transfer_start_date: '',
  transfer_end_date: '',
  max_transfers_per_player: 1,
  require_origin_club_approval: true,
  require_destination_club_approval: true,
  require_admin_approval: true,
})

async function loadConfig() {
  if (!props.editionId) return
  loading.value = true
  try {
    const data = await campeonatoService.getTournamentTransferConfig(props.editionId)
    if (data) {
      const toInput = (value: unknown) => (value ? String(value).substring(0, 16) : '')
      form.value = {
        registrations_enabled: data.inscriptionsEnabled ?? true,
        registration_start_date: toInput(data.inscriptionsStartDate),
        registration_end_date: toInput(data.inscriptionsEndDate),
        require_registration_approval: data.inscriptionsRequireApproval ?? false,
        allow_mass_registration: data.allowMassInscription ?? true,
        allow_re_registration: data.allowReinscription ?? true,
        transfers_enabled: data.transfersEnabled ?? true,
        transfer_start_date: toInput(data.transfersStartDate),
        transfer_end_date: toInput(data.transfersEndDate),
        max_transfers_per_player: data.maxTransfersPerPlayer ?? 1,
        require_origin_club_approval: data.requireOriginTeamApproval ?? true,
        require_destination_club_approval: data.requireDestinationTeamApproval ?? true,
        require_admin_approval: data.requireAdminApproval ?? true,
      }
    }
  } catch {
    toast.error('Error al cargar configuración de transferencias.')
  } finally {
    loading.value = false
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (open && props.editionId) loadConfig()
  },
)

async function save() {
  if (!props.editionId) return
  saving.value = true
  try {
    await campeonatoService.saveTournamentTransferConfig(props.editionId, {
      inscriptionsEnabled: Boolean(form.value.registrations_enabled),
      inscriptionsStartDate: form.value.registration_start_date || null,
      inscriptionsEndDate: form.value.registration_end_date || null,
      inscriptionsRequireApproval: Boolean(form.value.require_registration_approval),
      allowMassInscription: Boolean(form.value.allow_mass_registration),
      allowReinscription: Boolean(form.value.allow_re_registration),
      transfersEnabled: Boolean(form.value.transfers_enabled),
      transfersStartDate: form.value.transfer_start_date || null,
      transfersEndDate: form.value.transfer_end_date || null,
      maxTransfersPerPlayer: Math.max(0, Math.trunc(Number(form.value.max_transfers_per_player) || 0)),
      requireOriginTeamApproval: Boolean(form.value.require_origin_club_approval),
      requireDestinationTeamApproval: Boolean(form.value.require_destination_club_approval),
      requireAdminApproval: Boolean(form.value.require_admin_approval),
    })
    toast.success('Configuración guardada correctamente.')
    emit('saved')
    emit('close')
  } catch (error: unknown) {
    const msg =
      (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      'Error al guardar la configuración.'
    toast.error(msg)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Modal
    :open="isOpen"
    :title="`Configuración de Inscripciones y Transferencias — ${editionName}`"
    size="lg"
    @close="emit('close')"
  >
    <div v-if="loading" class="py-10 text-center text-sm text-text-secondary">
      Cargando configuración...
    </div>

    <div v-else class="space-y-6">
      <!-- Inscriptions -->
      <div class="space-y-4">
        <h4 class="text-sm font-semibold text-text-primary">Ventana de Inscripciones</h4>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
          <input
            v-model="form.registrations_enabled"
            type="checkbox"
            class="h-4 w-4 rounded border-border-subtle text-primary"
          />
          <span>Habilitar inscripciones de jugadores</span>
        </label>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Inicio de Inscripciones">
            <Input v-model="form.registration_start_date" type="datetime-local" />
          </FormField>
          <FormField label="Cierre de Inscripciones">
            <Input v-model="form.registration_end_date" type="datetime-local" />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.require_registration_approval" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Requiere aprobación</span>
          </label>
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.allow_mass_registration" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Permitir inscripción masiva</span>
          </label>
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.allow_re_registration" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Permitir reinscripción</span>
          </label>
        </div>
      </div>

      <!-- Transfers -->
      <div class="space-y-4 border-t border-border-subtle pt-5">
        <h4 class="text-sm font-semibold text-text-primary">Ventana y Reglas de Transferencias</h4>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary">
          <input
            v-model="form.transfers_enabled"
            type="checkbox"
            class="h-4 w-4 rounded border-border-subtle text-primary"
          />
          <span>Habilitar transferencias / pases</span>
        </label>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField label="Inicio de Transferencias">
            <Input v-model="form.transfer_start_date" type="datetime-local" />
          </FormField>
          <FormField label="Cierre de Transferencias">
            <Input v-model="form.transfer_end_date" type="datetime-local" />
          </FormField>
          <FormField label="Máx. Transferencias / Jugador">
            <Input v-model.number="form.max_transfers_per_player" type="number" min="0" />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.require_origin_club_approval" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Aprobación club origen</span>
          </label>
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.require_destination_club_approval" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Aprobación club destino</span>
          </label>
          <label class="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input v-model="form.require_admin_approval" type="checkbox" class="h-4 w-4 rounded border-border-subtle text-primary" />
            <span>Aprobación administrador</span>
          </label>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-3">
        <Button variant="outline" @click="emit('close')">Cancelar</Button>
        <Button :disabled="saving || loading" @click="save">
          {{ saving ? 'Guardando...' : 'Guardar Configuración' }}
        </Button>
      </div>
    </template>
  </Modal>
</template>
