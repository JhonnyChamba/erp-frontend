<template>
  <Modal
    :open="open"
    title="Carga Masiva de Artículos y Productos"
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
            Columnas obligatorias (<code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">*</code>):
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Articulo *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Categoria *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Impuesto IVA *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Costo *</code> y
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Precio Venta *</code>.
            Opcionales: <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Unidad</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">SKU</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Stock Minimo</code> y
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Descripcion</code>.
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

      <div
        v-if="uploadedFileName"
        class="flex items-center justify-between rounded-lg border border-ds-border bg-ds-surface-alt/50 px-3 py-2 text-xs"
      >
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
          placeholder="Articulo *,Categoria *,Impuesto IVA *,Unidad,Costo *,Precio Venta *,SKU,Stock Minimo,Descripcion"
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
                <th class="px-3 py-2 font-semibold">Artículo *</th>
                <th class="px-3 py-2 font-semibold">Categoría *</th>
                <th class="px-3 py-2 font-semibold">IVA *</th>
                <th class="px-3 py-2 font-semibold">Unidad</th>
                <th class="px-3 py-2 font-semibold text-right">Costo *</th>
                <th class="px-3 py-2 font-semibold text-right">P. Venta *</th>
                <th class="px-3 py-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ds-border">
              <tr v-for="row in parsedRows" :key="row.rowNumber" class="hover:bg-ds-surface-hover/50">
                <td class="px-3 py-2 font-mono text-ds-text-muted">{{ row.rowNumber }}</td>
                <td class="px-3 py-2 font-medium text-ds-text">{{ row.name || '—' }}</td>
                <td class="px-3 py-2 text-ds-text-secondary">{{ row.categoryLabel || '—' }}</td>
                <td class="px-3 py-2">
                  <Badge v-if="row.vatTaxId" variant="neutral">{{ row.vatLabel }}</Badge>
                  <span v-else class="text-ds-danger">{{ row.rawVat || 'Obligatorio' }}</span>
                </td>
                <td class="px-3 py-2 font-mono text-ds-text-secondary">{{ row.unit }}</td>
                <td class="px-3 py-2 font-mono text-right text-ds-text">{{ row.costPriceText }}</td>
                <td class="px-3 py-2 font-mono text-right text-ds-text">{{ row.salePriceText }}</td>
                <td class="px-3 py-2">
                  <Badge v-if="!row.error" variant="success">Válido</Badge>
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
        Importar {{ validRows.length }} Artículo(s)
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
  bulkCreateInventoryItems,
  readFileAsBase64,
  type BulkInventoryItemResult,
  type BulkInventoryItemRow,
  type BulkUploadFileMeta,
  type InventoryCategory,
} from '@/services/inventory.service'
import type { TaxItem } from '@/services/taxes.service'

interface ParsedPreviewRow {
  rowNumber: number
  name: string
  categoryId: number | null
  categoryLabel: string
  vatTaxId: number | null
  vatLabel: string
  rawVat: string
  unit: string
  costPrice: number
  salePrice: number
  costPriceText: string
  salePriceText: string
  sku: string
  stockMin: number
  description: string
  error: string | null
}

const UNIT_OPTIONS = ['UND', 'CAJA', 'KG', 'LB', 'LT', 'MT', 'PAR', 'PAQ']

const props = defineProps<{
  open: boolean
  companyId: number
  categories: InventoryCategory[]
  taxes: TaxItem[]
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
const importResult = ref<BulkInventoryItemResult | null>(null)

const vatTaxes = computed(() =>
  props.taxes.filter((t) => String(t.sri_tax_code) === '2' && Boolean(t.status)),
)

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

const resolveCategory = (raw: string): InventoryCategory | null => {
  const key = normalizeKey(raw)
  if (!key) return null
  return (
    props.categories.find(
      (c) => normalizeKey(c.name) === key || normalizeKey(c.code || '') === key,
    ) || null
  )
}

const resolveVat = (raw: string): TaxItem | null => {
  const key = normalizeKey(raw)
  if (!key) return null
  return (
    vatTaxes.value.find(
      (t) =>
        normalizeKey(t.description) === key ||
        normalizeKey(t.code || '') === key ||
        `${Number(t.percentage)}%` === key ||
        String(Number(t.percentage)) === key,
    ) || null
  )
}

const parseNumber = (raw: string): number | null => {
  const trimmed = raw.trim().replace(',', '.')
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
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

  const firstCols = firstRow.map((c) => normalizeKey(String(c || '')))
  const hasHeader = firstCols.some((c) =>
    ['articulo *', 'articulo', 'nombre', 'name', 'categoria *', 'categoria', 'impuesto iva *', 'costo *'].includes(
      c,
    ),
  )

  const dataRows = (hasHeader ? matrix.slice(1) : matrix).filter((cols) =>
    cols.some((cell) => String(cell || '').trim().length > 0),
  )

  return dataRows.map((cols, index) => {
    const name = String(cols[0] || '').trim()
    const rawCategory = String(cols[1] || '').trim()
    const rawVat = String(cols[2] || '').trim()
    const rawUnit = String(cols[3] || '').trim().toUpperCase() || 'UND'
    const rawCost = String(cols[4] || '').trim()
    const rawSale = String(cols[5] || '').trim()
    const sku = String(cols[6] || '').trim()
    const rawStockMin = String(cols[7] || '').trim()
    const description = String(cols[8] || '').trim()

    const matchedCat = resolveCategory(rawCategory)
    const matchedVat = resolveVat(rawVat)
    const costNum = parseNumber(rawCost)
    const saleNum = parseNumber(rawSale)
    const stockMinNum = rawStockMin ? parseNumber(rawStockMin) : 0

    let error: string | null = null
    if (!name) error = 'Artículo obligatorio'
    else if (!rawCategory) error = 'Categoría obligatoria'
    else if (!matchedCat) error = `Categoría no encontrada: "${rawCategory}"`
    else if (!rawVat) error = 'Impuesto IVA obligatorio'
    else if (!matchedVat) error = `IVA no encontrado: "${rawVat}"`
    else if (costNum === null || costNum < 0) error = 'Costo obligatorio (>= 0)'
    else if (saleNum === null || saleNum < 0) error = 'Precio Venta obligatorio (>= 0)'
    else if (stockMinNum === null || stockMinNum < 0) error = 'Stock mínimo inválido'

    return {
      rowNumber: index + 1,
      name,
      categoryId: matchedCat?.id ?? null,
      categoryLabel: matchedCat?.name || rawCategory,
      vatTaxId: matchedVat?.id ?? null,
      vatLabel: matchedVat?.description || rawVat,
      rawVat,
      unit: rawUnit,
      costPrice: costNum ?? 0,
      salePrice: saleNum ?? 0,
      costPriceText: costNum !== null ? costNum.toFixed(2) : rawCost || '—',
      salePriceText: saleNum !== null ? saleNum.toFixed(2) : rawSale || '—',
      sku,
      stockMin: stockMinNum ?? 0,
      description,
      error,
    }
  })
})

const validRows = computed<BulkInventoryItemRow[]>(() =>
  parsedRows.value
    .filter((r) => !r.error && r.categoryId && r.vatTaxId)
    .map((r) => ({
      name: r.name,
      category_id: r.categoryId || undefined,
      vat_tax_id: r.vatTaxId || undefined,
      unit_measure: r.unit,
      cost_price: r.costPrice,
      sale_price: r.salePrice,
      ...(r.sku ? { sku: r.sku } : {}),
      stock_min: r.stockMin,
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
        const cols: string[] = []
        for (let c = 1; c <= 9; c++) {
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
  const worksheet = workbook.addWorksheet('Artículos')
  const catalogSheet = workbook.addWorksheet('_Catalogos', { state: 'veryHidden' })

  worksheet.columns = [
    { header: 'Articulo *', key: 'name', width: 32 },
    { header: 'Categoria *', key: 'category', width: 26 },
    { header: 'Impuesto IVA *', key: 'vat', width: 22 },
    { header: 'Unidad', key: 'unit', width: 14 },
    { header: 'Costo *', key: 'cost', width: 14 },
    { header: 'Precio Venta *', key: 'sale', width: 16 },
    { header: 'SKU', key: 'sku', width: 18 },
    { header: 'Stock Minimo', key: 'stock_min', width: 14 },
    { header: 'Descripcion', key: 'description', width: 36 },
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

  catalogSheet.getCell('A1').value = 'Categorias'
  catalogSheet.getCell('B1').value = 'IVA'
  catalogSheet.getCell('C1').value = 'Unidades'

  const catNames = props.categories.map((c) => c.name).filter(Boolean)
  catNames.forEach((name, idx) => {
    catalogSheet.getCell(`A${idx + 2}`).value = name
  })

  const vatNames = vatTaxes.value.map((t) => t.description).filter(Boolean)
  vatNames.forEach((desc, idx) => {
    catalogSheet.getCell(`B${idx + 2}`).value = desc
  })

  UNIT_OPTIONS.forEach((u, idx) => {
    catalogSheet.getCell(`C${idx + 2}`).value = u
  })

  for (let rowIdx = 2; rowIdx <= 500; rowIdx++) {
    if (catNames.length > 0) {
      worksheet.getCell(`B${rowIdx}`).dataValidation = {
        type: 'list',
        allowBlank: false,
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Categoría inválida',
        error: 'Selecciona una categoría de la lista desplegable.',
        formulae: [`=_Catalogos!$A$2:$A$${catNames.length + 1}`],
      }
    }
    if (vatNames.length > 0) {
      worksheet.getCell(`C${rowIdx}`).dataValidation = {
        type: 'list',
        allowBlank: false,
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Impuesto IVA inválido',
        error: 'Selecciona un impuesto IVA de la lista desplegable.',
        formulae: [`=_Catalogos!$B$2:$B$${vatNames.length + 1}`],
      }
    }
    worksheet.getCell(`D${rowIdx}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`=_Catalogos!$C$2:$C$${UNIT_OPTIONS.length + 1}`],
    }
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'plantilla_articulos_inventario.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = async () => {
  if (validRows.value.length === 0) return
  importing.value = true
  importResult.value = null
  try {
    const res = await bulkCreateInventoryItems(
      validRows.value,
      props.companyId,
      uploadedFileMeta.value,
    )
    importResult.value = res
    if (res.createdCount > 0) {
      toastService.success(`Se importaron ${res.createdCount} artículo(s) correctamente.`)
      emit('imported')
    } else {
      toastService.error('No se pudo importar ningún artículo. Revisa el detalle.')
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
