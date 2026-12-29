<template>
  <Modal
    :open="open"
    title="Carga Masiva de Proveedores"
    size="xl"
    @close="emit('close')"
  >
    <div class="space-y-4">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ds-border bg-ds-surface-alt/50 p-4"
      >
        <div class="space-y-1 text-xs text-ds-text-secondary">
          <p class="font-semibold text-ds-text mb-0">
            Sube un archivo Excel (.xlsx) / CSV o pega filas directamente desde Excel
          </p>
          <p class="mb-0">
            Columnas:
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Tipo Documento *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Numero Documento *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Razon Social *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Nombre Comercial</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Correo</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Telefono</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Direccion</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Forma Pago</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Banco</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Numero Cuenta</code> y
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Categoria</code>.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" @click="downloadTemplate">
            <Download class="h-3.5 w-3.5" />
            Descargar Plantilla (.xlsx)
          </Button>
          <label class="inline-block">
            <input
              ref="fileInputRef"
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              class="hidden"
              @change="onFileChange"
            />
            <span
              class="inline-flex items-center gap-1.5 rounded-lg bg-ds-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-ds-primary-hover cursor-pointer transition-colors"
            >
              <FileSpreadsheet class="h-3.5 w-3.5" />
              Seleccionar Archivo
            </span>
          </label>
        </div>
      </div>

      <div v-if="uploadedFileName" class="flex items-center justify-between rounded-lg border border-ds-border bg-ds-surface-alt/50 px-3 py-2 text-xs">
        <span class="font-medium text-ds-text">Archivo cargado: {{ uploadedFileName }}</span>
        <button
          type="button"
          class="text-ds-danger hover:underline cursor-pointer"
          @click="clearUploadedFile"
        >
          Quitar archivo
        </button>
      </div>

      <div>
        <label class="block text-xs font-medium text-ds-text-secondary mb-1.5">
          O pega aquí los datos (separados por tabulación desde Excel, coma o punto y coma)
        </label>
        <textarea
          v-model="rawText"
          rows="4"
          placeholder="Tipo Documento *,Numero Documento *,Razon Social *,Nombre Comercial,Correo,Telefono,Direccion,Forma Pago,Banco,Numero Cuenta,Categoria"
          class="w-full rounded-lg border border-ds-border bg-ds-input px-3 py-2 text-xs font-mono text-ds-text placeholder:text-ds-text-muted focus:outline-none focus:border-ds-primary focus:ring-2 focus:ring-ds-primary/20"
          @input="clearUploadedFile"
        />
      </div>

      <div v-if="parsedRows.length > 0" class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-semibold text-ds-text">
            Vista previa ({{ validRows.length }} válido(s) / {{ parsedRows.length }} fila(s))
          </span>
          <span v-if="invalidCount > 0" class="text-ds-danger font-medium">
            {{ invalidCount }} fila(s) con error serán omitidas
          </span>
        </div>

        <div class="max-h-64 overflow-y-auto rounded-lg border border-ds-border">
          <table class="w-full text-xs">
            <thead class="bg-ds-surface-alt sticky top-0">
              <tr class="text-left text-ds-text-secondary border-b border-ds-border">
                <th class="px-3 py-2 font-semibold">#</th>
                <th class="px-3 py-2 font-semibold">Tipo</th>
                <th class="px-3 py-2 font-semibold">Documento *</th>
                <th class="px-3 py-2 font-semibold">Razón Social *</th>
                <th class="px-3 py-2 font-semibold">Forma Pago</th>
                <th class="px-3 py-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ds-border">
              <tr v-for="row in parsedRows" :key="row.rowNumber" class="hover:bg-ds-surface-hover/50">
                <td class="px-3 py-2 font-mono text-ds-text-muted">{{ row.rowNumber }}</td>
                <td class="px-3 py-2 text-ds-text-secondary">{{ row.tipoDocumento || '—' }}</td>
                <td class="px-3 py-2 font-mono text-ds-text">{{ row.numDocument || '—' }}</td>
                <td class="px-3 py-2 font-medium text-ds-text">{{ row.razonSocial || '—' }}</td>
                <td class="px-3 py-2 text-ds-text-secondary">{{ row.formaPago }}</td>
                <td class="px-3 py-2">
                  <Badge v-if="!row.error" variant="success">Válida</Badge>
                  <span v-else class="text-ds-danger">{{ row.error }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        v-if="importResult"
        class="rounded-xl border border-ds-border bg-ds-surface-alt/40 p-3 text-xs space-y-1.5"
      >
        <div class="flex items-center gap-2 font-semibold text-ds-text">
          <CheckCircle2 v-if="importResult.createdCount > 0" class="h-4 w-4 text-ds-success" />
          <AlertCircle v-else class="h-4 w-4 text-ds-warning" />
          <span>
            Resultado: {{ importResult.createdCount }} creado(s),
            {{ importResult.skippedCount }} omitido(s).
          </span>
        </div>
        <ul v-if="importResult.errors.length > 0" class="list-disc pl-5 text-ds-danger space-y-0.5 mb-0">
          <li v-for="err in importResult.errors.slice(0, 10)" :key="`${err.row}-${err.code}`">
            Fila {{ err.row }} ({{ err.code || err.name || 'Sin doc' }}): {{ err.message }}
          </li>
        </ul>
      </div>
    </div>

    <template #footer>
      <Button type="button" variant="outline" :disabled="importing" @click="emit('close')">
        Cerrar
      </Button>
      <Button
        type="button"
        variant="primary"
        :loading="importing"
        :disabled="importing || validRows.length === 0"
        @click="handleImport"
      >
        <Upload class="h-4 w-4" />
        Importar {{ validRows.length }} Proveedor(es)
      </Button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ExcelJS from 'exceljs'
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { toastService } from '@/lib/services/toast'
import { readFileAsBase64, type BulkUploadFileMeta } from '@/services/inventory.service'
import {
  bulkCreateProviders,
  type BulkProviderRow,
  type ContactBulkUploadResult,
  type ContactCategoryItem,
  type ProviderItem,
} from '@/services/contacts.service'

const props = defineProps<{
  open: boolean
  companyId?: number
  categories: ContactCategoryItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'imported'): void
}>()

const rawText = ref('')
const uploadedMatrix = ref<string[][] | null>(null)
const uploadedFileName = ref('')
const uploadedFileMeta = ref<BulkUploadFileMeta | null>(null)
const importing = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const importResult = ref<ContactBulkUploadResult<ProviderItem> | null>(null)

const clearUploadedFile = () => {
  uploadedMatrix.value = null
  uploadedFileName.value = ''
  uploadedFileMeta.value = null
  if (fileInputRef.value) fileInputRef.value.value = ''
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      rawText.value = ''
      importResult.value = null
      clearUploadedFile()
    }
  },
)

const normalizeKey = (s: string): string =>
  s
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const resolveDocType = (raw: string): string => {
  const key = normalizeKey(raw)
  if (key === '04' || key === '4' || key.includes('ruc')) return '04'
  if (key === '05' || key === '5' || key.includes('cedula')) return '05'
  if (key === '06' || key === '6' || key.includes('pasaporte')) return '06'
  return ''
}

const resolvePaymentTerm = (raw: string): string | null => {
  const key = normalizeKey(raw)
  if (!key || key === 'contado') return 'contado'
  if (key === 'credito_15' || key.includes('15')) return 'credito_15'
  if (key === 'credito_30' || key.includes('30')) return 'credito_30'
  if (key === 'credito_60' || key.includes('60')) return 'credito_60'
  if (key === 'transferencia' || key.includes('transfer')) return 'transferencia'
  return null
}

const validateDoc = (type: string, num: string): string | null => {
  if (!type) return 'Tipo de documento inválido (04, 05 o 06).'
  if (!num) return 'El número de documento es obligatorio.'
  if (type === '04' && !/^\d{13}$/.test(num)) return 'El RUC debe tener 13 dígitos.'
  if (type === '05' && !/^\d{10}$/.test(num)) return 'La cédula debe tener 10 dígitos.'
  if (type === '06' && !/^[A-Za-z0-9]{3,20}$/.test(num)) return 'Pasaporte inválido (3 a 20 caracteres).'
  return null
}

const splitDelimitedLine = (line: string, delimiter: string): string[] => {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

const isHeaderRow = (cols: string[]) => {
  const c0 = normalizeKey(cols[0] || '')
  return c0.startsWith('tipo documento') || c0 === 'tipo_documento'
}

interface ParsedRow {
  rowNumber: number
  tipoDocumento: string
  numDocument: string
  razonSocial: string
  nombreComercial: string
  email: string
  telefono: string
  direccion: string
  formaPago: string
  banco: string
  numCuenta: string
  category: string
  error: string | null
}

const rawRows = computed<string[][]>(() => {
  if (uploadedMatrix.value) {
    return uploadedMatrix.value.filter((cols) => cols.some((c) => c.trim().length > 0))
  }
  const lines = rawText.value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
  return lines.map((line) => {
    const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ','
    return splitDelimitedLine(line, delimiter)
  })
})

const parsedRows = computed<ParsedRow[]>(() => {
  const matrix = rawRows.value
  if (matrix.length === 0) return []

  const firstRow = matrix[0] ?? []
  const startIdx = isHeaderRow(firstRow) ? 1 : 0
  const seenDocs = new Set<string>()
  const result: ParsedRow[] = []

  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i] ?? []
    const tipoDocumento = resolveDocType(cols[0] || '')
    const numDocument = (cols[1] || '').trim()
    const razonSocial = (cols[2] || '').trim()
    const nombreComercial = (cols[3] || '').trim()
    const email = (cols[4] || '').trim()
    const telefono = (cols[5] || '').trim()
    const direccion = (cols[6] || '').trim()
    const formaPago = resolvePaymentTerm(cols[7] || '')
    const banco = (cols[8] || '').trim()
    const numCuenta = (cols[9] || '').trim()
    const category = (cols[10] || '').trim()

    let error = validateDoc(tipoDocumento, numDocument)
    if (!error && !razonSocial) {
      error = 'La razón social es obligatoria.'
    }
    if (!error) {
      if (seenDocs.has(numDocument)) {
        error = 'Documento duplicado en el archivo.'
      } else {
        seenDocs.add(numDocument)
      }
    }
    if (!error && !formaPago) {
      error = 'Forma de pago inválida.'
    }
    if (!error && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error = 'Correo electrónico inválido.'
    }

    result.push({
      rowNumber: i + 1,
      tipoDocumento,
      numDocument,
      razonSocial,
      nombreComercial,
      email,
      telefono,
      direccion,
      formaPago: formaPago || 'contado',
      banco,
      numCuenta,
      category,
      error,
    })
  }

  return result
})

const validRows = computed<BulkProviderRow[]>(() =>
  parsedRows.value
    .filter((r) => !r.error)
    .map((r) => ({
      tipo_documento: r.tipoDocumento,
      num_document: r.numDocument,
      razon_social: r.razonSocial,
      ...(r.nombreComercial ? { nombre_comercial: r.nombreComercial } : {}),
      ...(r.email ? { email: r.email } : {}),
      ...(r.telefono ? { telefono: r.telefono } : {}),
      ...(r.direccion ? { direccion: r.direccion } : {}),
      forma_pago: r.formaPago,
      ...(r.banco ? { banco: r.banco } : {}),
      ...(r.numCuenta ? { num_cuenta: r.numCuenta } : {}),
      ...(r.category ? { category: r.category } : {}),
    })),
)

const invalidCount = computed(() => parsedRows.value.filter((r) => Boolean(r.error)).length)

const onFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    toastService.error('El archivo supera el límite de 2 MB.')
    return
  }

  const lower = file.name.toLowerCase()
  if (lower.endsWith('.xlsx')) {
    try {
      const buffer = await file.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer)
      const worksheet = workbook.worksheets[0]
      if (!worksheet) {
        toastService.error('El archivo Excel no contiene hojas.')
        return
      }
      const rows: string[][] = []
      worksheet.eachRow({ includeEmpty: false }, (row) => {
        const cols: string[] = []
        for (let c = 1; c <= 11; c++) {
          cols.push(String(row.getCell(c).text || '').trim())
        }
        rows.push(cols)
      })
      uploadedMatrix.value = rows
      uploadedFileName.value = file.name
      uploadedFileMeta.value = await readFileAsBase64(file)
      rawText.value = ''
      importResult.value = null
    } catch {
      toastService.error('No se pudo leer el archivo Excel (.xlsx).')
    }
    return
  }
  if (lower.endsWith('.xls')) {
    toastService.error('Guarda el archivo en formato .xlsx (Excel moderno) o .csv.')
    return
  }

  const text = await file.text()
  uploadedMatrix.value = null
  uploadedFileName.value = file.name
  uploadedFileMeta.value = await readFileAsBase64(file)
  rawText.value = text.replace(/^\uFEFF/, '')
  importResult.value = null
}

const downloadTemplate = async () => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Proveedores')
  const catalogSheet = workbook.addWorksheet('_Catalogos', { state: 'veryHidden' })

  worksheet.columns = [
    { header: 'Tipo Documento *', key: 'tipo', width: 22 },
    { header: 'Numero Documento *', key: 'doc', width: 22 },
    { header: 'Razon Social *', key: 'razon', width: 34 },
    { header: 'Nombre Comercial', key: 'comercial', width: 26 },
    { header: 'Correo', key: 'email', width: 26 },
    { header: 'Telefono', key: 'tel', width: 16 },
    { header: 'Direccion', key: 'dir', width: 32 },
    { header: 'Forma Pago', key: 'pago', width: 20 },
    { header: 'Banco', key: 'banco', width: 20 },
    { header: 'Numero Cuenta', key: 'cuenta', width: 20 },
    { header: 'Categoria', key: 'cat', width: 24 },
  ]

  const headerRow = worksheet.getRow(1)
  headerRow.height = 20
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
    cell.alignment = { vertical: 'middle' }
  })

  worksheet.getColumn(2).numFmt = '@'
  worksheet.getColumn(10).numFmt = '@'

  const docTypes = ['RUC (04)', 'Cédula (05)', 'Pasaporte (06)']
  const paymentTerms = ['Contado', 'Crédito 15 días', 'Crédito 30 días', 'Crédito 60 días', 'Transferencia']
  const catNames = props.categories.map((c) => c.name).filter(Boolean)
  const maxCatalog = Math.max(docTypes.length, paymentTerms.length, catNames.length, 1)
  for (let i = 0; i < maxCatalog; i++) {
    catalogSheet.getCell(i + 1, 1).value = docTypes[i] ?? ''
    catalogSheet.getCell(i + 1, 2).value = paymentTerms[i] ?? ''
    catalogSheet.getCell(i + 1, 3).value = catNames[i] ?? ''
  }

  for (let r = 2; r <= 200; r++) {
    worksheet.getCell(r, 1).dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [`_Catalogos!$A$1:$A$${docTypes.length}`],
    }
    worksheet.getCell(r, 8).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`_Catalogos!$B$1:$B$${paymentTerms.length}`],
    }
    if (catNames.length > 0) {
      worksheet.getCell(r, 11).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Catalogos!$C$1:$C$${catNames.length}`],
      }
    }
  }

  const outBuffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'plantilla_proveedores.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = async () => {
  if (validRows.value.length === 0) return
  importing.value = true
  importResult.value = null
  try {
    const res = await bulkCreateProviders(
      validRows.value,
      props.companyId,
      uploadedFileMeta.value,
    )
    importResult.value = res
    if (res.createdCount > 0) {
      toastService.success(`Se importaron ${res.createdCount} proveedor(es) correctamente.`)
      emit('imported')
    } else {
      toastService.error('No se pudo importar ningún proveedor. Revisa el detalle.')
    }
  } catch (err: unknown) {
    const apiErr = err as { response?: { data?: { message?: string | string[] } }; message?: string }
    const m = apiErr?.response?.data?.message || apiErr?.message
    toastService.error((Array.isArray(m) ? m.join(', ') : m) || 'Error en la carga masiva.')
  } finally {
    importing.value = false
  }
}
</script>
