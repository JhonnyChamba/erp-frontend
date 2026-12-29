<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, Upload } from 'lucide-vue-next'
import PageHeader from '@/components/layout/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import ContactsTables from './components/ContactsTables.vue'
import ContactForms from './components/ContactForms.vue'
import ContactCategoryBulkUploadModal from './components/ContactCategoryBulkUploadModal.vue'
import CustomerBulkUploadModal from './components/CustomerBulkUploadModal.vue'
import ProviderBulkUploadModal from './components/ProviderBulkUploadModal.vue'
import SellerBulkUploadModal from './components/SellerBulkUploadModal.vue'
import { getActiveCompanyId } from '@/lib/services/company-context'
import { validarCedulaEcuador, validarRucEcuador } from '@/lib/services/ecuador-id'
import { toastService } from '@/lib/services/toast'
import {
  consultaDocumentoContacto,
  createContactCategory,
  createCustomer,
  createProvider,
  createSeller,
  deleteContactCategory,
  getContactCategories,
  getCustomers,
  getProviders,
  getSellers,
  toggleContactCategoryStatus,
  toggleCustomerStatus,
  toggleProviderStatus,
  toggleSellerStatus,
  updateContactCategory,
  updateCustomer,
  updateProvider,
  updateSeller,
  type ContactCategoryItem,
  type CustomerItem,
  type ProviderItem,
  type SellerItem,
} from '@/services/contacts.service'
import { getDocumentTypes, type DocumentTypeItem } from '@/services/document-types.service'
import type {
  ContactCategoryFormState,
  ContactFilterState,
  ContactTab,
  CustomerFormState,
  DocTypeOption,
  ProviderFormState,
  SellerFormState,
} from './contacts.types'

const route = useRoute()
const router = useRouter()

const activeTab = ref<ContactTab>('clientes')
const loading = ref(false)
const lookingUpDoc = ref(false)

const showCategoryBulkModal = ref(false)
const showCustomerBulkModal = ref(false)
const showProviderBulkModal = ref(false)
const showSellerBulkModal = ref(false)

const openBulkUploadModal = () => {
  if (activeTab.value === 'categorias') showCategoryBulkModal.value = true
  else if (activeTab.value === 'proveedores') showProviderBulkModal.value = true
  else if (activeTab.value === 'vendedores') showSellerBulkModal.value = true
  else showCustomerBulkModal.value = true
}

const customers = ref<CustomerItem[]>([])
const providers = ref<ProviderItem[]>([])
const sellers = ref<SellerItem[]>([])
const categories = ref<ContactCategoryItem[]>([])
const documentTypes = ref<DocumentTypeItem[]>([])

const draftFilters = ref<ContactFilterState>({
  status: 'todos',
  docType: 'todos',
  categoryType: 'todos',
  name: '',
  doc: '',
})
const appliedFilters = ref<ContactFilterState>({ ...draftFilters.value })

const showCustomerModal = ref(false)
const showProviderModal = ref(false)
const showSellerModal = ref(false)
const showCategoryModal = ref(false)
const isEditMode = ref(false)
const isReadOnly = ref(false)
const editingId = ref<number | null>(null)

const isFormOpen = computed(
  () =>
    showCustomerModal.value ||
    showProviderModal.value ||
    showSellerModal.value ||
    showCategoryModal.value ||
    showCategoryBulkModal.value ||
    showCustomerBulkModal.value ||
    showProviderBulkModal.value ||
    showSellerBulkModal.value,
)

const formCustomer = ref<CustomerFormState>({
  tipo_documento: '05',
  num_document: '',
  razon_social: '',
  nombre_comercial: '',
  email: '',
  telefono: '',
  direccion: '',
  ciudad: '',
  category_id: null,
  estado: 'activo',
})

const formProvider = ref<ProviderFormState>({
  tipo_documento: '04',
  num_document: '',
  razon_social: '',
  nombre_comercial: '',
  email: '',
  telefono: '',
  direccion: '',
  forma_pago: 'credito_30',
  banco: '',
  num_cuenta: '',
  category_id: null,
  estado: 'activo',
})

const formSeller = ref<SellerFormState>({
  tipo_documento: '05',
  num_document: '',
  nombres: '',
  apellidos: '',
  email: '',
  telefono: '',
  direccion: '',
  comision_pct: 5.0,
  category_id: null,
  estado: 'activo',
})

const formCategory = ref<ContactCategoryFormState>({
  code: '',
  name: '',
  category_type: 'CLIENTE',
  description: '',
  status: true,
})

const docTypeOptions = computed<DocTypeOption[]>(() => {
  if (documentTypes.value.length === 0) {
    return [
      { value: '04', label: 'RUC (04)' },
      { value: '05', label: 'Cédula (05)' },
      { value: '06', label: 'Pasaporte (06)' },
      { value: '07', label: 'Consumidor Final (07)' },
    ]
  }
  return documentTypes.value.map((dt) => ({ value: dt.code, label: `${dt.name} (${dt.code})` }))
})

const providerDocTypeOptions = computed(() =>
  docTypeOptions.value.filter((d) => d.value !== '07'),
)

const applyFilters = () => {
  appliedFilters.value = {
    status: draftFilters.value.status,
    docType: draftFilters.value.docType,
    categoryType: draftFilters.value.categoryType,
    name: draftFilters.value.name.trim().toLowerCase(),
    doc: draftFilters.value.doc.trim().toLowerCase(),
  }
}

const clearFilters = () => {
  draftFilters.value = { status: 'todos', docType: 'todos', categoryType: 'todos', name: '', doc: '' }
  appliedFilters.value = { ...draftFilters.value }
}

const filterByCommon = <
  T extends { estado: string; tipo_documento: string; num_document?: string },
>(
  list: T[],
  getName: (item: T) => string,
) => {
  const f = appliedFilters.value
  return list.filter((item) => {
    if (f.status !== 'todos' && item.estado !== f.status) return false
    if (f.docType !== 'todos' && item.tipo_documento !== f.docType) return false
    if (f.name && !getName(item).toLowerCase().includes(f.name)) return false
    if (f.doc && !(item.num_document || '').toLowerCase().includes(f.doc)) return false
    return true
  })
}

const filteredCustomers = computed(() =>
  filterByCommon(
    customers.value,
    (c) => `${c.razon_social || ''} ${c.nombre_comercial || ''}`,
  ),
)

const filteredProviders = computed(() =>
  filterByCommon(
    providers.value,
    (p) => `${p.razon_social || ''} ${p.nombre_comercial || ''}`,
  ),
)

const filteredSellers = computed(() =>
  filterByCommon(sellers.value, (s) => `${s.nombres || ''} ${s.apellidos || ''}`),
)

const filteredCategories = computed(() => {
  const f = appliedFilters.value
  return categories.value.filter((cat) => {
    if (f.status === 'activo' && !cat.status) return false
    if (f.status === 'inactivo' && cat.status) return false
    if (f.categoryType !== 'todos' && cat.category_type !== f.categoryType) return false
    if (f.name) {
      const text = `${cat.code} ${cat.name} ${cat.description || ''}`.toLowerCase()
      if (!text.includes(f.name)) return false
    }
    return true
  })
})

const customerCategoryOptions = computed(() =>
  categories.value.filter(
    (c) => c.category_type === 'CLIENTE' && (c.status || c.id === formCustomer.value.category_id),
  ),
)

const providerCategoryOptions = computed(() =>
  categories.value.filter(
    (c) => c.category_type === 'PROVEEDOR' && (c.status || c.id === formProvider.value.category_id),
  ),
)

const sellerCategoryOptions = computed(() =>
  categories.value.filter(
    (c) => c.category_type === 'VENDEDOR' && (c.status || c.id === formSeller.value.category_id),
  ),
)

const closeContactForms = () => {
  showCustomerModal.value = false
  showProviderModal.value = false
  showSellerModal.value = false
  showCategoryModal.value = false
  showCategoryBulkModal.value = false
  showCustomerBulkModal.value = false
  showProviderBulkModal.value = false
  showSellerBulkModal.value = false
  isEditMode.value = false
  isReadOnly.value = false
  editingId.value = null
}

const loadData = async () => {
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    if (activeTab.value === 'clientes') customers.value = await getCustomers(companyId)
    else if (activeTab.value === 'proveedores') providers.value = await getProviders(companyId)
    else if (activeTab.value === 'vendedores') sellers.value = await getSellers(companyId)
    categories.value = await getContactCategories(undefined, companyId)
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cargar los datos', 'Error en Contactos')
  } finally {
    loading.value = false
  }
}

watch(
  () => route.query.tab,
  (newTab) => {
    closeContactForms()
    if (newTab && ['clientes', 'proveedores', 'vendedores', 'categorias'].includes(String(newTab))) {
      activeTab.value = String(newTab) as ContactTab
      void loadData()
    }
  },
  { immediate: true },
)

watch(
  () => formCustomer.value.tipo_documento,
  (newVal) => {
    if (newVal === '07') {
      if (!formCustomer.value.num_document) formCustomer.value.num_document = '9999999999999'
      if (!formCustomer.value.razon_social) formCustomer.value.razon_social = 'CONSUMIDOR FINAL'
      if (!formCustomer.value.direccion) formCustomer.value.direccion = 'S/N (Ecuador)'
      if (!formCustomer.value.telefono) formCustomer.value.telefono = '9999999999'
    }
  },
)

const validateIdentification = (doc: string, tipo: string): boolean => {
  if (!doc) {
    toastService.error('El número de documento es obligatorio')
    return false
  }
  if (tipo === '05') {
    if (!/^\d{10}$/.test(doc)) {
      toastService.error('La cédula debe tener exactamente 10 dígitos numéricos')
      return false
    }
    if (!validarCedulaEcuador(doc)) {
      toastService.error(
        'La cédula ingresada no es válida según el algoritmo oficial del Registro Civil de Ecuador.',
      )
      return false
    }
  } else if (tipo === '04') {
    if (!/^\d{13}$/.test(doc)) {
      toastService.error('El RUC debe tener exactamente 13 dígitos numéricos')
      return false
    }
    if (!validarRucEcuador(doc)) {
      toastService.error(
        'El RUC ingresado no es válido según el algoritmo oficial del SRI de Ecuador.',
      )
      return false
    }
  }
  return true
}

const lookupDocument = async (
  doc: string,
  tipo: string,
  onFound: (p: { name?: string; lastName?: string; phone?: string; email?: string; address?: string }) => void,
) => {
  const clean = doc.trim()
  if (!clean) {
    toastService.warning('Ingresa el número de documento para consultar')
    return
  }
  if (!validateIdentification(clean, tipo)) return
  try {
    lookingUpDoc.value = true
    const res = await consultaDocumentoContacto(clean)
    if (res.data?.exists && res.data?.player) {
      onFound(res.data.player)
      const fullName = `${res.data.player.name || ''} ${res.data.player.lastName || ''}`.trim()
      toastService.success(
        res.data.source === 'REGISTRO_CIVIL'
          ? `Datos extraídos del Registro Civil: ${fullName}`
          : `Datos obtenidos del padrón: ${fullName || clean}`,
      )
      return
    }
    toastService.info('Documento verificado con éxito.')
  } catch {
    toastService.info('Documento verificado con éxito.')
  } finally {
    lookingUpDoc.value = false
  }
}

const lookupCustomer = () =>
  lookupDocument(formCustomer.value.num_document, formCustomer.value.tipo_documento, (p) => {
    const fullName = `${p.name || ''} ${p.lastName || ''}`.trim()
    if (fullName) {
      formCustomer.value.razon_social = fullName
      if (formCustomer.value.tipo_documento === '04' && !formCustomer.value.nombre_comercial) {
        formCustomer.value.nombre_comercial = fullName
      }
    }
    if (p.phone && !formCustomer.value.telefono) formCustomer.value.telefono = p.phone
    if (p.email && !formCustomer.value.email) formCustomer.value.email = p.email
    if (p.address && !formCustomer.value.direccion) formCustomer.value.direccion = p.address
  })

const lookupProvider = () =>
  lookupDocument(formProvider.value.num_document, formProvider.value.tipo_documento, (p) => {
    const fullName = `${p.name || ''} ${p.lastName || ''}`.trim()
    if (fullName) {
      formProvider.value.razon_social = fullName
      if (!formProvider.value.nombre_comercial) formProvider.value.nombre_comercial = fullName
    }
    if (p.phone && !formProvider.value.telefono) formProvider.value.telefono = p.phone
    if (p.email && !formProvider.value.email) formProvider.value.email = p.email
    if (p.address && !formProvider.value.direccion) formProvider.value.direccion = p.address
  })

const lookupSeller = () =>
  lookupDocument(formSeller.value.num_document, formSeller.value.tipo_documento, (p) => {
    if (p.name) formSeller.value.nombres = p.name
    if (p.lastName) formSeller.value.apellidos = p.lastName
    if (p.phone && !formSeller.value.telefono) formSeller.value.telefono = p.phone
    if (p.email && !formSeller.value.email) formSeller.value.email = p.email
    if (p.address && !formSeller.value.direccion) formSeller.value.direccion = p.address
  })

const openCreateCustomer = () => {
  closeContactForms()
  formCustomer.value = {
    tipo_documento: '05',
    num_document: '',
    razon_social: '',
    nombre_comercial: '',
    email: '',
    telefono: '',
    direccion: '',
    ciudad: '',
    category_id: null,
    estado: 'activo',
  }
  showCustomerModal.value = true
}

const openEditCustomer = (c: CustomerItem, readOnly = false) => {
  closeContactForms()
  isEditMode.value = true
  isReadOnly.value = readOnly
  editingId.value = c.id
  formCustomer.value = {
    tipo_documento: c.tipo_documento || '05',
    num_document: c.num_document || '',
    razon_social: c.razon_social || '',
    nombre_comercial: c.nombre_comercial || '',
    email: c.email || '',
    telefono: c.telefono || '',
    direccion: c.direccion || '',
    ciudad: c.ciudad || '',
    category_id: c.category_id ?? null,
    estado: (c.estado as 'activo' | 'inactivo') || 'activo',
  }
  showCustomerModal.value = true
}

const openCreateProvider = () => {
  closeContactForms()
  formProvider.value = {
    tipo_documento: '04',
    num_document: '',
    razon_social: '',
    nombre_comercial: '',
    email: '',
    telefono: '',
    direccion: '',
    forma_pago: 'credito_30',
    banco: '',
    num_cuenta: '',
    category_id: null,
    estado: 'activo',
  }
  showProviderModal.value = true
}

const openEditProvider = (p: ProviderItem, readOnly = false) => {
  closeContactForms()
  isEditMode.value = true
  isReadOnly.value = readOnly
  editingId.value = p.id
  formProvider.value = {
    tipo_documento: p.tipo_documento || '04',
    num_document: p.num_document || '',
    razon_social: p.razon_social || '',
    nombre_comercial: p.nombre_comercial || '',
    email: p.email || '',
    telefono: p.telefono || '',
    direccion: p.direccion || '',
    forma_pago: (p.forma_pago as ProviderFormState['forma_pago']) || 'credito_30',
    banco: p.banco || '',
    num_cuenta: p.num_cuenta || '',
    category_id: p.category_id ?? null,
    estado: (p.estado as 'activo' | 'inactivo') || 'activo',
  }
  showProviderModal.value = true
}

const openCreateSeller = () => {
  closeContactForms()
  formSeller.value = {
    tipo_documento: '05',
    num_document: '',
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    direccion: '',
    comision_pct: 5.0,
    category_id: null,
    estado: 'activo',
  }
  showSellerModal.value = true
}

const openEditSeller = (s: SellerItem, readOnly = false) => {
  closeContactForms()
  isEditMode.value = true
  isReadOnly.value = readOnly
  editingId.value = s.id
  formSeller.value = {
    tipo_documento: s.tipo_documento || '05',
    num_document: s.num_document || '',
    nombres: s.nombres || '',
    apellidos: s.apellidos || '',
    email: s.email || '',
    telefono: s.telefono || '',
    direccion: s.direccion || '',
    comision_pct: Number(s.comision_pct || 0),
    category_id: s.category_id ?? null,
    estado: (s.estado as 'activo' | 'inactivo') || 'activo',
  }
  showSellerModal.value = true
}

const openCreateCategory = () => {
  closeContactForms()
  formCategory.value = {
    code: '',
    name: '',
    category_type: 'CLIENTE',
    description: '',
    status: true,
  }
  showCategoryModal.value = true
}

const openEditCategory = (cat: ContactCategoryItem, readOnly = false) => {
  closeContactForms()
  isEditMode.value = true
  isReadOnly.value = readOnly
  editingId.value = cat.id
  formCategory.value = {
    code: cat.code || '',
    name: cat.name || '',
    category_type: cat.category_type,
    description: cat.description || '',
    status: Boolean(cat.status),
  }
  showCategoryModal.value = true
}

const saveCustomer = async () => {
  const doc = formCustomer.value.num_document.trim()
  if (!validateIdentification(doc, formCustomer.value.tipo_documento)) return
  if (!formCustomer.value.razon_social.trim()) {
    toastService.error('El nombre / razón social del cliente es obligatorio')
    return
  }
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      ...formCustomer.value,
      num_document: doc,
      razon_social: formCustomer.value.razon_social.trim(),
      nombre_comercial: formCustomer.value.nombre_comercial.trim(),
      email: formCustomer.value.email.trim(),
      telefono: formCustomer.value.telefono.trim(),
      direccion: formCustomer.value.direccion.trim(),
      ciudad: formCustomer.value.ciudad.trim(),
      estado: isEditMode.value ? formCustomer.value.estado : ('activo' as const),
    }
    if (isEditMode.value && editingId.value) {
      await updateCustomer(editingId.value, payload, companyId)
      toastService.success('Cliente actualizado exitosamente.')
    } else {
      await createCustomer({ ...payload, company_id: companyId }, companyId)
      toastService.success('Cliente registrado exitosamente.')
    }
    closeContactForms()
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al guardar cliente')
  } finally {
    loading.value = false
  }
}

const saveProvider = async () => {
  const doc = formProvider.value.num_document.trim()
  if (!validateIdentification(doc, formProvider.value.tipo_documento)) return
  if (!formProvider.value.razon_social.trim()) {
    toastService.error('La razón social / empresa del proveedor es obligatoria')
    return
  }
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      ...formProvider.value,
      num_document: doc,
      razon_social: formProvider.value.razon_social.trim(),
      nombre_comercial: formProvider.value.nombre_comercial.trim(),
      email: formProvider.value.email.trim(),
      telefono: formProvider.value.telefono.trim(),
      direccion: formProvider.value.direccion.trim(),
      banco: formProvider.value.banco.trim(),
      num_cuenta: formProvider.value.num_cuenta.trim(),
      estado: isEditMode.value ? formProvider.value.estado : ('activo' as const),
    }
    if (isEditMode.value && editingId.value) {
      await updateProvider(editingId.value, payload, companyId)
      toastService.success('Proveedor actualizado exitosamente.')
    } else {
      await createProvider({ ...payload, company_id: companyId }, companyId)
      toastService.success('Proveedor registrado exitosamente.')
    }
    closeContactForms()
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al guardar proveedor')
  } finally {
    loading.value = false
  }
}

const saveSeller = async () => {
  const doc = formSeller.value.num_document.trim()
  if (!validateIdentification(doc, formSeller.value.tipo_documento)) return
  if (!formSeller.value.nombres.trim() || !formSeller.value.apellidos.trim()) {
    toastService.error('Nombres y apellidos del vendedor son obligatorios')
    return
  }
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      ...formSeller.value,
      num_document: doc,
      nombres: formSeller.value.nombres.trim(),
      apellidos: formSeller.value.apellidos.trim(),
      email: formSeller.value.email.trim(),
      telefono: formSeller.value.telefono.trim(),
      direccion: formSeller.value.direccion.trim(),
      comision_pct: Number(formSeller.value.comision_pct || 0),
      estado: isEditMode.value ? formSeller.value.estado : ('activo' as const),
    }
    if (isEditMode.value && editingId.value) {
      await updateSeller(editingId.value, payload, companyId)
      toastService.success('Vendedor actualizado exitosamente.')
    } else {
      await createSeller({ ...payload, company_id: companyId }, companyId)
      toastService.success('Vendedor registrado exitosamente.')
    }
    closeContactForms()
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al guardar vendedor')
  } finally {
    loading.value = false
  }
}

const handleToggleCustomer = async (c: CustomerItem) => {
  try {
    const updated = await toggleCustomerStatus(c.id, getActiveCompanyId())
    toastService.success(`Cliente "${updated.razon_social}" actualizado.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cambiar estado')
  }
}

const handleToggleProvider = async (p: ProviderItem) => {
  try {
    const updated = await toggleProviderStatus(p.id, getActiveCompanyId())
    toastService.success(`Proveedor "${updated.razon_social}" actualizado.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cambiar estado')
  }
}

const handleToggleSeller = async (s: SellerItem) => {
  try {
    const updated = await toggleSellerStatus(s.id, getActiveCompanyId())
    toastService.success(`Vendedor "${updated.nombres}" actualizado.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cambiar estado')
  }
}

const saveCategory = async () => {
  const code = formCategory.value.code.trim().toUpperCase()
  const name = formCategory.value.name.trim()
  if (!code || !name) {
    toastService.error('El código y el nombre de la categoría son obligatorios')
    return
  }
  loading.value = true
  const companyId = getActiveCompanyId()
  try {
    const payload = {
      code,
      name,
      category_type: formCategory.value.category_type,
      description: formCategory.value.description.trim(),
      status: isEditMode.value ? formCategory.value.status : true,
    }
    if (isEditMode.value && editingId.value) {
      await updateContactCategory(editingId.value, payload, companyId)
      toastService.success('Categoría actualizada exitosamente.')
    } else {
      await createContactCategory(payload, companyId)
      toastService.success('Categoría registrada exitosamente.')
    }
    closeContactForms()
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al guardar categoría')
  } finally {
    loading.value = false
  }
}

const handleToggleCategory = async (cat: ContactCategoryItem) => {
  try {
    const updated = await toggleContactCategoryStatus(cat.id, getActiveCompanyId())
    toastService.success(`Categoría "${updated.name}" actualizada.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al cambiar estado')
  }
}

const handleDeleteCategory = async (cat: ContactCategoryItem) => {
  try {
    await deleteContactCategory(cat.id, getActiveCompanyId())
    toastService.success(`Categoría "${cat.name}" eliminada.`)
    await loadData()
  } catch (err: unknown) {
    const apiErr = err as { message?: string }
    toastService.error(apiErr.message || 'Error al eliminar categoría')
  }
}

const headerMeta = computed(() => {
  if (activeTab.value === 'proveedores')
    return {
      badge: 'CONTACTOS • PROVEEDORES',
      title: 'Directorio de Proveedores',
      button: 'Nuevo Proveedor',
    }
  if (activeTab.value === 'vendedores')
    return {
      badge: 'CONTACTOS • VENDEDORES',
      title: 'Equipo de Vendedores',
      button: 'Nuevo Vendedor',
    }
  if (activeTab.value === 'categorias')
    return {
      badge: 'CONTACTOS • CATEGORÍAS',
      title: 'Categorías de Contactos',
      button: 'Nueva Categoría',
    }
  return {
    badge: 'CONTACTOS • CLIENTES',
    title: 'Directorio de Clientes',
    button: 'Nuevo Cliente',
  }
})

const handleCreateClick = () => {
  if (activeTab.value === 'proveedores') openCreateProvider()
  else if (activeTab.value === 'vendedores') openCreateSeller()
  else if (activeTab.value === 'categorias') openCreateCategory()
  else openCreateCustomer()
}

onMounted(async () => {
  window.addEventListener('deskounta:reset-view', closeContactForms)
  void loadData()
  try {
    documentTypes.value = await getDocumentTypes()
  } catch {
    documentTypes.value = []
  }
})

onUnmounted(() => {
  window.removeEventListener('deskounta:reset-view', closeContactForms)
})
</script>

<template>
  <div class="flex flex-1 flex-col space-y-6">
    <template v-if="!isFormOpen">
      <Card padding="none" class="flex flex-1 flex-col overflow-hidden">
        <div class="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <PageHeader
            :title="headerMeta.title"
            subtitle="Gestión centralizada de clientes, proveedores y equipo comercial"
          >
            <template #actions>
              <Button type="button" variant="outline" @click="openBulkUploadModal">
                <Upload class="h-4 w-4" />
                Carga Masiva
              </Button>
              <Button type="button" variant="primary" @click="handleCreateClick">
                <Plus class="h-4 w-4" />
                {{ headerMeta.button }}
              </Button>
            </template>
          </PageHeader>
        </div>

        <ContactsTables
          :active-tab="activeTab"
          :loading="loading"
          :filters="draftFilters"
          :doc-type-options="docTypeOptions"
          :customers="filteredCustomers"
          :providers="filteredProviders"
          :sellers="filteredSellers"
          :categories="filteredCategories"
          :all-categories="categories"
          @apply-filters="applyFilters"
          @clear-filters="clearFilters"
          @view-customer="openEditCustomer($event, true)"
          @edit-customer="openEditCustomer($event, false)"
          @toggle-customer="handleToggleCustomer"
          @view-provider="openEditProvider($event, true)"
          @edit-provider="openEditProvider($event, false)"
          @toggle-provider="handleToggleProvider"
          @view-seller="openEditSeller($event, true)"
          @edit-seller="openEditSeller($event, false)"
          @toggle-seller="handleToggleSeller"
          @view-category="openEditCategory($event, true)"
          @edit-category="openEditCategory($event, false)"
          @toggle-category="handleToggleCategory"
          @delete-category="handleDeleteCategory"
        />
      </Card>
    </template>

    <ContactForms
      v-else-if="showCustomerModal || showProviderModal || showSellerModal || showCategoryModal"
      :show-customer-modal="showCustomerModal"
      :show-provider-modal="showProviderModal"
      :show-seller-modal="showSellerModal"
      :show-category-modal="showCategoryModal"
      :is-edit-mode="isEditMode"
      :is-read-only="isReadOnly"
      :loading="loading"
      :looking-up-doc="lookingUpDoc"
      :form-customer="formCustomer"
      :form-provider="formProvider"
      :form-seller="formSeller"
      :form-category="formCategory"
      :customer-doc-type-options="docTypeOptions"
      :provider-doc-type-options="providerDocTypeOptions"
      :seller-doc-type-options="providerDocTypeOptions"
      :customer-categories="customerCategoryOptions"
      :provider-categories="providerCategoryOptions"
      :seller-categories="sellerCategoryOptions"
      @close="closeContactForms"
      @save-customer="saveCustomer"
      @save-provider="saveProvider"
      @save-seller="saveSeller"
      @save-category="saveCategory"
      @lookup-customer="lookupCustomer"
      @lookup-provider="lookupProvider"
      @lookup-seller="lookupSeller"
    />

    <template v-else>
      <ContactCategoryBulkUploadModal
        :open="showCategoryBulkModal"
        :company-id="getActiveCompanyId()"
        @close="showCategoryBulkModal = false"
        @imported="loadData"
      />

      <CustomerBulkUploadModal
        :open="showCustomerBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="customerCategoryOptions"
        @close="showCustomerBulkModal = false"
        @imported="loadData"
      />

      <ProviderBulkUploadModal
        :open="showProviderBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="providerCategoryOptions"
        @close="showProviderBulkModal = false"
        @imported="loadData"
      />

      <SellerBulkUploadModal
        :open="showSellerBulkModal"
        :company-id="getActiveCompanyId()"
        :categories="sellerCategoryOptions"
        @close="showSellerBulkModal = false"
        @imported="loadData"
      />
    </template>
  </div>
</template>
