import { ref } from 'vue'

export function useFormState<TId = number>() {
  const isOpen = ref(false)
  const isEditing = ref(false)
  const isReadOnly = ref(false)
  const editingId = ref<TId | null>(null)
  const saving = ref(false)

  const openCreate = () => {
    isEditing.value = false
    isReadOnly.value = false
    editingId.value = null
    isOpen.value = true
  }

  const openEdit = (id: TId) => {
    isEditing.value = true
    isReadOnly.value = false
    editingId.value = id
    isOpen.value = true
  }

  const openView = (id: TId) => {
    isEditing.value = true
    isReadOnly.value = true
    editingId.value = id
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
    isEditing.value = false
    isReadOnly.value = false
    editingId.value = null
  }

  return {
    isOpen,
    isEditing,
    isReadOnly,
    editingId,
    saving,
    openCreate,
    openEdit,
    openView,
    close,
  }
}
