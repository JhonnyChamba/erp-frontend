<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import {
  getEmployeeCategories,
  createEmployeeCategory,
  updateEmployeeCategory,
  toggleEmployeeCategoryStatus,
  deleteEmployeeCategory,
  type EmployeeCategoryItem,
} from '@/services/hr.service'
import { toast } from '@/utils/toastr'

const authStore = useAuthStore()

const getActiveCompanyId = (): number => {
  try {
    const raw = localStorage.getItem('selectedCompany')
    if (raw) {
      const parsed = JSON.parse(raw)
      const id = Number(parsed?.companyId || parsed?.company?.id || parsed?.id)
      if (!Number.isNaN(id) && id > 0) return id
    }
  } catch {}
  return Number(authStore.accessInfo?.companyId || authStore.tokenPayload?.company_id || 1)
}

const loading = ref(false)
const saving = ref(false)
const search = ref('')
const categoriesList = ref<EmployeeCategoryItem[]>([])

// Modal / Formulario
const isFormOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)

const form = ref({
  name: '',
  description: '',
  default_commission_rate: 0.0,
  active: true,
})

const loadData = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const cats = await getEmployeeCategories(companyId).catch(() => [])
    categoriesList.value = cats
  } catch (err: any) {
    toast.error('Error al cargar cargos y categorías', 'Error')
  } finally {
    loading.value = false
  }
}

const filteredCategories = computed(() => {
  if (!search.value.trim()) return categoriesList.value
  const term = search.value.toLowerCase().trim()
  return categoriesList.value.filter(
    (c) =>
      c.name.toLowerCase().includes(term) ||
      (c.description && c.description.toLowerCase().includes(term))
  )
})

const openCreate = () => {
  isEditing.value = false
  editingId.value = null
  form.value = {
    name: '',
    description: '',
    default_commission_rate: 0.0,
    active: true,
  }
  isFormOpen.value = true
}

const openEdit = (cat: EmployeeCategoryItem) => {
  isEditing.value = true
  editingId.value = cat.id
  form.value = {
    name: cat.name,
    description: cat.description || '',
    default_commission_rate: Number(cat.default_commission_rate || 0),
    active: cat.active,
  }
  isFormOpen.value = true
}

const saveCategory = async () => {
  if (!form.value.name.trim()) {
    toast.warning('Ingresa el nombre del cargo o categoría.', 'Requerido')
    return
  }

  saving.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      ...form.value,
      default_commission_rate: Number(form.value.default_commission_rate || 0),
    }

    if (isEditing.value && editingId.value) {
      await updateEmployeeCategory(editingId.value, payload, companyId)
      toast.success('Cargo actualizado exitosamente.', 'Configuración')
    } else {
      await createEmployeeCategory(payload, companyId)
      toast.success('Cargo registrado exitosamente.', 'Configuración')
    }

    isFormOpen.value = false
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Error al guardar el cargo.', 'Error')
  } finally {
    saving.value = false
  }
}

const onToggleStatus = async (cat: EmployeeCategoryItem) => {
  const companyId = getActiveCompanyId()
  try {
    await toggleEmployeeCategoryStatus(cat.id, companyId)
    cat.active = !cat.active
    toast.success(`Estado de "${cat.name}" actualizado.`)
  } catch (err) {
    toast.error('Error al cambiar estado del cargo.')
  }
}

const onDelete = async (cat: EmployeeCategoryItem) => {
  if (!confirm(`¿Estás seguro de eliminar el cargo "${cat.name}"?`)) return
  const companyId = getActiveCompanyId()
  try {
    await deleteEmployeeCategory(cat.id, companyId)
    toast.success('Cargo eliminado.')
    await loadData()
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'No se puede eliminar el cargo si tiene empleados asignados.')
  }
}

const closeForm = () => {
  isFormOpen.value = false
}

onMounted(() => {
  loadData()
  window.addEventListener('deskounta:reset-view', closeForm)
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeForm)
})
</script>

<template>
  <div class="crud-page categories-page" :class="{ 'form-open': isFormOpen }">
    <!-- Lista de Categorías -->
    <template v-if="!isFormOpen">
      <div class="crud-card">
        <div class="crud-card-header">
          <div>
            <h5 class="crud-card-title">
              <iconify-icon icon="solar:case-minimalistic-line-duotone" class="fs-5"></iconify-icon>
              <span>Categorías y Cargos</span>
            </h5>
            <small class="crud-card-subtitle">Puestos de trabajo, especialidades operativas y comisión sugerida por servicio</small>
          </div>
          <button
            class="btn crud-btn-new"
            @click="openCreate"
          >
            <iconify-icon icon="solar:add-circle-line-duotone" class="fs-5"></iconify-icon>
            <span>Nuevo Cargo</span>
          </button>
        </div>

        <div class="crud-filters">
          <input
            v-model="search"
            type="text"
            class="form-control"
            placeholder="Buscar categoría o cargo..."
          />
          <div v-if="search" class="crud-filters-actions">
            <button
              type="button"
              class="btn crud-btn-clear"
              @click="search = ''"
            >
              <iconify-icon icon="solar:close-circle-line-duotone" class="fs-5"></iconify-icon>
              <span>Limpiar</span>
            </button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="crud-table app-table">
            <thead>
              <tr class="border-bottom border-dark-subtle text-secondary fs-2 text-uppercase">
                <th>Nombre del Cargo</th>
                <th>Descripción</th>
                <th class="text-center">Comisión Sugerida (%)</th>
                <th class="text-center">Estado</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="5" class="text-center py-5">
                  <div class="spinner-grow text-primary" role="status"></div>
                </td>
              </tr>
              <tr v-else-if="filteredCategories.length === 0">
                <td colspan="5" class="text-center py-5 text-secondary">
                  <span>No hay cargos registrados coincidentes.</span>
                </td>
              </tr>
              <tr v-for="cat in filteredCategories" :key="cat.id" class="border-bottom border-dark-subtle">
                <td>
                  <span class="text-white fw-bold">{{ cat.name }}</span>
                </td>
                <td>
                  <small class="text-secondary">{{ cat.description || 'Sin descripción' }}</small>
                </td>
                <td class="text-center font-monospace fw-bold text-info">
                  {{ cat.default_commission_rate }}%
                </td>
                <td class="text-center">
                  <span
                    class="badge rounded-pill px-2.5 py-1 fs-1 cursor-pointer"
                    :class="cat.active ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-secondary-subtle text-secondary border border-secondary-subtle'"
                    @click="onToggleStatus(cat)"
                    title="Clic para cambiar estado"
                  >
                    {{ cat.active ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
                <td class="text-end">
                  <div class="dropdown">
                    <button
                      class="btn btn-action-kebab"
                      type="button"
                      data-bs-toggle="dropdown"
                      data-bs-display="static"
                      aria-expanded="false"
                      title="Acciones"
                    >
                      <iconify-icon icon="solar:menu-dots-vertical-bold" class="fs-4"></iconify-icon>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end shadow-lg py-1">
                      <li>
                        <a class="dropdown-item py-2 text-warning" href="javascript:void(0)" @click="openEdit(cat)">
                          <iconify-icon icon="solar:pen-new-square-line-duotone" class="fs-5 text-warning"></iconify-icon>
                          <span>Editar Cargo</span>
                        </a>
                      </li>
                      <li><hr class="dropdown-divider"></li>
                      <li>
                        <a class="dropdown-item py-2 text-danger" href="javascript:void(0)" @click="onDelete(cat)">
                          <iconify-icon icon="solar:trash-bin-trash-line-duotone" class="fs-5 text-danger"></iconify-icon>
                          <span>Eliminar Cargo</span>
                        </a>
                      </li>
                    </ul>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Formulario en Página -->
    <div v-if="isFormOpen" class="form-page">
      <div class="form-page-card" style="max-width: 720px; margin: 0 auto;">
        <form @submit.prevent="saveCategory">
          <div class="form-card">
            <div class="form-card-header d-flex justify-content-between align-items-center gap-3">
              <div>
                <h5 class="form-card-title">
                  <iconify-icon icon="solar:diploma-bold-duotone" class="fs-5 text-primary"></iconify-icon>
                  <span>{{ isEditing ? 'Editar Cargo' : 'Nuevo Cargo / Especialidad' }}</span>
                </h5>
                <p class="form-card-subtitle">Define el nombre del puesto, responsabilidades y comisión sugerida.</p>
              </div>
              <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 d-flex align-items-center gap-1" @click="isFormOpen = false">
                <iconify-icon icon="solar:alt-arrow-left-line-duotone" class="fs-5"></iconify-icon>
                <span>Volver</span>
              </button>
            </div>

            <div class="form-grid">
              <div class="col-8">
                <label class="form-label">Nombre del Cargo / Especialidad <span class="required-mark">*</span></label>
                <input
                  v-model="form.name"
                  type="text"
                  required
                  class="form-control"
                  placeholder="Ej. Manicurista / Pedicurista, Esteticista, Cajera..."
                />
              </div>

              <div class="col-4">
                <label class="form-label">% Comisión Sugerida</label>
                <input
                  v-model.number="form.default_commission_rate"
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  class="form-control font-monospace"
                  placeholder="40"
                />
              </div>

              <div class="col-12">
                <label class="form-label">Descripción</label>
                <textarea
                  v-model="form.description"
                  rows="3"
                  class="form-control"
                  placeholder="Breve descripción de funciones y responsabilidades..."
                ></textarea>
              </div>
            </div>
          </div>

          <div class="form-actions-bar">
            <button type="button" class="btn btn-outline-secondary" @click="isFormOpen = false">
              Cancelar
            </button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm"></span>
              <iconify-icon v-else icon="solar:check-circle-line-duotone" class="fs-5"></iconify-icon>
              <span>{{ isEditing ? 'Guardar Cambios' : 'Registrar Cargo' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

