<template>
  <Modal
    :open="open"
    title="Carga Masiva de Categorías de Contactos"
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
            (obligatorio:
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Cliente</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Proveedor</code> o
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Vendedor</code>) y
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
          placeholder="Categoria *,Tipo *,Descripcion"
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
                    {{ CATEGORY_TYPE_LABELS[row.categoryType] }}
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
import { readFileAsBase64, type BulkUploadFileMeta } from '@/services/inventory.service'
import {
  bulkCreateContactCategories,
  type BulkContactCategoryRow,
  type ContactBulkUploadResult,
  type ContactCategoryItem,
  type ContactCategoryType,
} from '@/services/contacts.service'

const props = defineProps<{
  open: boolean
  companyId?: number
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
const importResult = ref<ContactBulkUploadResult<ContactCategoryItem> | null>(null)

const CATEGORY_TYPE_LABELS: Record<ContactCategoryType, string> = {
  CLIENTE: 'Cliente',
  PROVEEDOR: 'Proveedor',
  VENDEDOR: 'Vendedor',
}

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

const resolveCategoryType = (raw: string): ContactCategoryType | null => {
  const key = normalizeKey(raw)
  if (key === 'cliente' || key === 'clientes') return 'CLIENTE'
  if (key === 'proveedor' || key === 'proveedores') return 'PROVEEDOR'
  if (key === 'vendedor' || key === 'vendedores') return 'VENDEDOR'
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
  return c0 === 'categoria' || c0 === 'categoria *' || c0 === 'nombre' || c0 === 'nombre *'
}

interface ParsedRow {
  rowNumber: number
  name: string
  rawType: string
  categoryType: ContactCategoryType | null
  description: string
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
  const seenKeys = new Set<string>()
  const result: ParsedRow[] = []

  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i] ?? []
    const name = (cols[0] || '').trim()
    const rawType = (cols[1] || '').trim()
    const categoryType = resolveCategoryType(rawType)
    const description = (cols[2] || '').trim()

    let error: string | null = null
    if (!name) {
      error = 'El nombre es obligatorio.'
    } else if (!categoryType) {
      error = 'Tipo inválido. Use Cliente, Proveedor o Vendedor.'
    } else {
      const key = `${categoryType}::${name.toLowerCase()}`
      if (seenKeys.has(key)) {
        error = 'Categoría duplicada en el archivo.'
      } else {
        seenKeys.add(key)
      }
    }

    result.push({
      rowNumber: i + 1,
      name,
      rawType,
      categoryType,
      description,
      error,
    })
  }

  return result
})

const validRows = computed<BulkContactCategoryRow[]>(() =>
  parsedRows.value
    .filter((r) => !r.error && r.categoryType)
    .map((r) => ({
      name: r.name,
      category_type: r.categoryType!,
      ...(r.description ? { description: r.description } : {}),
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
  const worksheet = workbook.addWorksheet('Categorías Contactos')

  worksheet.columns = [
    { header: 'Categoria *', key: 'name', width: 32 },
    { header: 'Tipo *', key: 'type', width: 24 },
    { header: 'Descripcion', key: 'description', width: 42 },
  ]

  const headerRow = worksheet.getRow(1)
  headerRow.height = 20
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
    cell.alignment = { vertical: 'middle' }
  })

  for (let r = 2; r <= 200; r++) {
    worksheet.getCell(r, 2).dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: ['"Cliente,Proveedor,Vendedor"'],
    }
  }

  const outBuffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'plantilla_categorias_contactos.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = async () => {
  if (validRows.value.length === 0) return
  importing.value = true
  importResult.value = null
  try {
    const res = await bulkCreateContactCategories(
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
