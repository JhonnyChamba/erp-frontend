<template>
  <Modal
    :open="open"
    title="Carga Masiva de Categorías de Inventario"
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
            Columnas de la plantilla:
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Categoria *</code>
            (obligatorio),
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Tipo *</code>
            (obligatorio: lista desplegable
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Artículos / Productos</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Servicios</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Mano de Obra / Subcontratación</code>) y
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Descripcion</code>
            (opcional). El código se genera automáticamente.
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
          placeholder="Categoria *,Tipo *,Descripcion&#10;Repuestos Eléctricos,Artículos / Productos,Componentes eléctricos&#10;Mantenimiento Preventivo,Servicios,Servicios técnicos"
          class="w-full rounded-lg border border-ds-border bg-ds-input px-3 py-2 text-xs font-mono text-ds-text placeholder:text-ds-text-muted focus:outline-none focus:border-ds-primary focus:ring-2 focus:ring-ds-primary/20"
          @input="clearUploadedFile"
        />
      </div>

      <div v-if="parsedRows.length > 0" class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-semibold text-ds-text">
            Vista previa ({{ validRows.length }} válida(s) / {{ parsedRows.length }} fila(s))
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
                <th class="px-3 py-2 font-semibold">Categoría *</th>
                <th class="px-3 py-2 font-semibold">Tipo *</th>
                <th class="px-3 py-2 font-semibold">Descripción</th>
                <th class="px-3 py-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ds-border">
              <tr v-for="row in parsedRows" :key="row.rowNumber" class="hover:bg-ds-surface-hover/50">
                <td class="px-3 py-2 font-mono text-ds-text-muted">{{ row.rowNumber }}</td>
                <td class="px-3 py-2 font-medium text-ds-text">{{ row.name || '—' }}</td>
                <td class="px-3 py-2">
                  <Badge v-if="row.categoryType" variant="neutral">
                    {{ getCategoryTypeLabel(row.categoryType) }} ({{ row.categoryType }})
                  </Badge>
                  <span v-else class="text-ds-danger">{{ row.rawType || 'Obligatorio' }}</span>
                </td>
                <td class="px-3 py-2 text-ds-text-secondary truncate max-w-[200px]">
                  {{ row.description || '—' }}
                </td>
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
            Resultado: {{ importResult.createdCount }} creada(s),
            {{ importResult.skippedCount }} omitida(s).
          </span>
        </div>
        <ul v-if="importResult.errors.length > 0" class="list-disc pl-5 text-ds-danger space-y-0.5 mb-0">
          <li v-for="err in importResult.errors.slice(0, 10)" :key="`${err.row}-${err.name}`">
            Fila {{ err.row }} ({{ err.name || err.code || 'Sin nombre' }}): {{ err.message }}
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
        Importar {{ validRows.length }} Categoría(s)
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
import {
  bulkCreateInventoryCategories,
  readFileAsBase64,
  type BulkInventoryCategoryResult,
  type BulkInventoryCategoryRow,
  type BulkUploadFileMeta,
} from '@/services/inventory.service'

interface ParsedPreviewRow {
  rowNumber: number
  code: string
  name: string
  rawType: string
  categoryType: string | null
  description: string
  error: string | null
}

const props = defineProps<{
  open: boolean
  companyId: number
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
const importResult = ref<BulkInventoryCategoryResult | null>(null)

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

const CATEGORY_TYPE_LABELS: Record<string, string> = {
  PRODUCT: 'Artículos / Productos',
  SERVICE: 'Servicios',
  LABOR: 'Mano de Obra / Subcontratación',
}

const getCategoryTypeLabel = (code: string): string => CATEGORY_TYPE_LABELS[code] || code

const normalizeCategoryType = (raw: string): string | null => {
  const val = (raw || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  if (
    [
      'PRODUCT',
      'PRODUCTO',
      'PRODUCTOS',
      'ARTICULO',
      'ARTICULOS',
      'ARTICULOS / PRODUCTOS',
      'ARTICULOS Y PRODUCTOS',
      'ITEM',
    ].includes(val)
  ) {
    return 'PRODUCT'
  }
  if (['SERVICE', 'SERVICIO', 'SERVICIOS'].includes(val)) return 'SERVICE'
  if (
    [
      'LABOR',
      'MANO DE OBRA',
      'SUBCONTRATO',
      'SUBCONTRATACION',
      'MANO DE OBRA / SUBCONTRATACION',
      'MANO DE OBRA Y SUBCONTRATACION',
    ].includes(val)
  ) {
    return 'LABOR'
  }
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
        i += 1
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

const detectDelimiter = (sampleLine: string): string => {
  if (sampleLine.includes('\t')) return '\t'
  if (sampleLine.includes(';')) return ';'
  return ','
}

const parsedRows = computed<ParsedPreviewRow[]>(() => {
  let matrix: string[][] = []

  if (uploadedMatrix.value && uploadedMatrix.value.length > 0) {
    matrix = uploadedMatrix.value
  } else {
    const lines = rawText.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)

    const firstLine = lines[0]
    if (!firstLine) return []

    const delimiter = detectDelimiter(firstLine)
    matrix = lines.map((line) => splitDelimitedLine(line, delimiter))
  }

  const firstRow = matrix[0]
  if (!firstRow) return []

  const firstCols = firstRow.map((c) => String(c || '').trim().toLowerCase())
  const hasHeader = firstCols.some((c) =>
    ['categoria *', 'categoria', 'categoría *', 'categoría', 'nombre', 'name', 'tipo *', 'tipo', 'tipo_concepto'].includes(
      c,
    ),
  )

  const dataRows = (hasHeader ? matrix.slice(1) : matrix).filter((cols) =>
    cols.some((cell) => String(cell || '').trim().length > 0),
  )

  return dataRows.map((cols, index) => {
    const name = String(cols[0] || '').trim()
    const rawType = String(cols[1] || '').trim()
    const description = String(cols[2] || '').trim()
    const categoryType = rawType ? normalizeCategoryType(rawType) : null

    let error: string | null = null
    if (!name) error = 'Categoría obligatoria'
    else if (!rawType) error = 'Tipo obligatorio'
    else if (!categoryType) error = 'Tipo inválido (usa la lista desplegable)'

    return {
      rowNumber: index + 1,
      code: '',
      name,
      rawType,
      categoryType,
      description,
      error,
    }
  })
})

const validRows = computed<BulkInventoryCategoryRow[]>(() =>
  parsedRows.value
    .filter((r) => !r.error && r.categoryType)
    .map((r) => ({
      ...(r.code ? { code: r.code } : {}),
      name: r.name,
      category_type: r.categoryType || 'ALL',
      description: r.description,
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
        rows.push([
          String(row.getCell(1).text || '').trim(),
          String(row.getCell(2).text || '').trim(),
          String(row.getCell(3).text || '').trim(),
        ])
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
  const worksheet = workbook.addWorksheet('Categorías')

  worksheet.columns = [
    { header: 'Categoria *', key: 'categoria', width: 32 },
    { header: 'Tipo *', key: 'tipo', width: 32 },
    { header: 'Descripcion', key: 'descripcion', width: 42 },
  ]

  const headerRow = worksheet.getRow(1)
  headerRow.height = 15
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A5F' },
    }
    cell.alignment = { vertical: 'middle' }
  })

  const dropdownFormula = '"Artículos / Productos,Servicios,Mano de Obra / Subcontratación"'
  for (let rowIdx = 2; rowIdx <= 500; rowIdx++) {
    worksheet.getCell(`B${rowIdx}`).dataValidation = {
      type: 'list',
      allowBlank: false,
      showInputMessage: true,
      promptTitle: 'Tipo de concepto',
      prompt: 'Selecciona un tipo de la lista desplegable.',
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Valor inválido',
      error: 'Selecciona una opción válida de la lista desplegable.',
      formulae: [dropdownFormula],
    }
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'plantilla_categorias_inventario.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = async () => {
  if (validRows.value.length === 0) return
  importing.value = true
  importResult.value = null
  try {
    const res = await bulkCreateInventoryCategories(
      validRows.value,
      props.companyId,
      uploadedFileMeta.value,
    )
    importResult.value = res
    if (res.createdCount > 0) {
      toastService.success(`Se importaron ${res.createdCount} categoría(s) correctamente.`)
      emit('imported')
    } else {
      toastService.error('No se pudo importar ninguna categoría. Revisa el detalle.')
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
