<template>
  <Modal
    :open="open"
    title="Carga Masiva de Subcontratación / Mano de Obra"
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
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Rubro / Mano de Obra *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Especialidad</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Impuesto IVA *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Contratista</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">RUC Contratista</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Unidad</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Costo Unitario</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Precio Sugerido *</code>,
            <code class="px-1 py-0.5 rounded bg-ds-surface border border-ds-border">Incluye Materiales</code> y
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
          placeholder="Rubro / Mano de Obra *,Especialidad,Impuesto IVA *,Contratista,RUC Contratista,Unidad,Costo Unitario,Precio Sugerido *,Incluye Materiales,Descripcion"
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
                <th class="px-3 py-2 font-semibold">Rubro *</th>
                <th class="px-3 py-2 font-semibold">Especialidad</th>
                <th class="px-3 py-2 font-semibold">IVA *</th>
                <th class="px-3 py-2 font-semibold">Precio *</th>
                <th class="px-3 py-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ds-border">
              <tr v-for="row in parsedRows" :key="row.rowNumber" class="hover:bg-ds-surface-hover/50">
                <td class="px-3 py-2 font-mono text-ds-text-muted">{{ row.rowNumber }}</td>
                <td class="px-3 py-2 font-medium text-ds-text">{{ row.name || '—' }}</td>
                <td class="px-3 py-2 text-ds-text-secondary">{{ row.specialty || 'Mano de Obra' }}</td>
                <td class="px-3 py-2 text-ds-text-secondary">{{ row.vatLabel || '—' }}</td>
                <td class="px-3 py-2 font-mono text-ds-text">${{ row.suggestedPrice.toFixed(2) }}</td>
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
        Importar {{ validRows.length }} Rubro(s)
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
import type { TaxItem } from '@/services/taxes.service'
import {
  bulkCreateInventorySubcontracts,
  readFileAsBase64,
  type BulkInventorySubcontractResult,
  type BulkInventorySubcontractRow,
  type BulkUploadFileMeta,
  type InventoryCategory,
} from '@/services/inventory.service'

const props = defineProps<{
  open: boolean
  companyId?: number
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
const importResult = ref<BulkInventorySubcontractResult | null>(null)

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
  return c0.startsWith('rubro') || c0 === 'nombre' || c0 === 'nombre *'
}

interface ParsedRow {
  rowNumber: number
  name: string
  specialty: string
  vatTaxId?: number
  vatLabel: string
  contractorName: string
  contractorRuc: string
  unitMeasure: string
  unitCost: number
  suggestedPrice: number
  includesMaterials: boolean
  description: string
  error: string | null
}

const parseNumber = (val: string, fallback = 0): number => {
  const cleaned = String(val || '').replace(',', '.').trim()
  if (!cleaned) return fallback
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : NaN
}

const parseBool = (val: string): boolean => {
  const key = normalizeKey(val)
  return key === 'si' || key === 'true' || key === '1' || key === 'yes'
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
  const seenNames = new Set<string>()
  const result: ParsedRow[] = []

  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i] ?? []
    const name = (cols[0] || '').trim()
    const specialty = (cols[1] || '').trim()
    const vatRaw = (cols[2] || '').trim()
    const contractorName = (cols[3] || '').trim()
    const contractorRuc = (cols[4] || '').trim()
    const unitMeasure = (cols[5] || '').trim() || 'HORA_HOMBRE'
    const unitCost = parseNumber(cols[6] || '', 0)
    const suggestedPrice = parseNumber(cols[7] || '', NaN)
    const includesMaterials = parseBool(cols[8] || '')
    const description = (cols[9] || '').trim()

    let error: string | null = null
    if (!name) {
      error = 'El nombre del rubro es obligatorio.'
    } else if (seenNames.has(name.toLowerCase())) {
      error = 'Nombre duplicado en el archivo.'
    } else {
      seenNames.add(name.toLowerCase())
    }

    if (!error && specialty) {
      const catKey = normalizeKey(specialty)
      const matchedCat = props.categories.find(
        (c) => normalizeKey(c.name) === catKey || normalizeKey(c.code || '') === catKey,
      )
      if (!matchedCat) {
        error = `Especialidad "${specialty}" no encontrada.`
      }
    }

    const vatKey = normalizeKey(vatRaw)
    const matchedVat = vatTaxes.value.find(
      (t) =>
        normalizeKey(t.description) === vatKey ||
        normalizeKey(t.code) === vatKey ||
        `${Number(t.percentage)}%` === vatKey ||
        String(Number(t.percentage)) === vatKey,
    )
    if (!error && !matchedVat) {
      error = vatRaw ? `Impuesto IVA "${vatRaw}" no válido.` : 'El impuesto IVA es obligatorio.'
    }

    if (!error && (!Number.isFinite(suggestedPrice) || suggestedPrice < 0)) {
      error = 'Precio sugerido obligatorio (>= 0).'
    }
    if (!error && (!Number.isFinite(unitCost) || unitCost < 0)) {
      error = 'Costo unitario inválido (>= 0).'
    }

    result.push({
      rowNumber: i + 1,
      name,
      specialty,
      vatTaxId: matchedVat?.id,
      vatLabel: matchedVat?.description || vatRaw,
      contractorName,
      contractorRuc,
      unitMeasure,
      unitCost: Number.isFinite(unitCost) ? unitCost : 0,
      suggestedPrice: Number.isFinite(suggestedPrice) ? suggestedPrice : 0,
      includesMaterials,
      description,
      error,
    })
  }

  return result
})

const validRows = computed<BulkInventorySubcontractRow[]>(() =>
  parsedRows.value
    .filter((r) => !r.error)
    .map((r) => ({
      name: r.name,
      ...(r.specialty ? { specialty_area: r.specialty } : {}),
      vat_tax_id: r.vatTaxId,
      vat_tax: r.vatLabel,
      ...(r.contractorName ? { contractor_name: r.contractorName } : {}),
      ...(r.contractorRuc ? { contractor_ruc: r.contractorRuc } : {}),
      unit_measure: r.unitMeasure,
      unit_cost: r.unitCost,
      suggested_price: r.suggestedPrice,
      includes_materials: r.includesMaterials,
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
        const cols: string[] = []
        for (let c = 1; c <= 10; c++) {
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
  const worksheet = workbook.addWorksheet('Subcontratación')
  const catalogSheet = workbook.addWorksheet('_Catalogos', { state: 'veryHidden' })

  worksheet.columns = [
    { header: 'Rubro / Mano de Obra *', key: 'name', width: 32 },
    { header: 'Especialidad', key: 'specialty', width: 24 },
    { header: 'Impuesto IVA *', key: 'vat', width: 22 },
    { header: 'Contratista', key: 'contractor', width: 26 },
    { header: 'RUC Contratista', key: 'ruc', width: 18 },
    { header: 'Unidad', key: 'unit', width: 16 },
    { header: 'Costo Unitario', key: 'cost', width: 15 },
    { header: 'Precio Sugerido *', key: 'price', width: 18 },
    { header: 'Incluye Materiales', key: 'materials', width: 18 },
    { header: 'Descripcion', key: 'description', width: 32 },
  ]

  const headerRow = worksheet.getRow(1)
  headerRow.height = 20
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
    cell.alignment = { vertical: 'middle' }
  })

  const catNames = props.categories.map((c) => c.name).filter(Boolean)
  const vatLabels = vatTaxes.value.map((t) => t.description).filter(Boolean)
  const unitOptions = ['HORA_HOMBRE', 'JORNAL', 'M2', 'M3', 'GLOBAL', 'UNIDAD']
  const boolOptions = ['SI', 'NO']
  const maxCatalog = Math.max(catNames.length, vatLabels.length, unitOptions.length, boolOptions.length, 1)
  for (let i = 0; i < maxCatalog; i++) {
    catalogSheet.getCell(i + 1, 1).value = catNames[i] ?? ''
    catalogSheet.getCell(i + 1, 2).value = vatLabels[i] ?? ''
    catalogSheet.getCell(i + 1, 3).value = unitOptions[i] ?? ''
    catalogSheet.getCell(i + 1, 4).value = boolOptions[i] ?? ''
  }

  for (let r = 2; r <= 200; r++) {
    if (catNames.length > 0) {
      worksheet.getCell(r, 2).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Catalogos!$A$1:$A$${catNames.length}`],
      }
    }
    if (vatLabels.length > 0) {
      worksheet.getCell(r, 3).dataValidation = {
        type: 'list',
        allowBlank: false,
        formulae: [`_Catalogos!$B$1:$B$${vatLabels.length}`],
      }
    }
    worksheet.getCell(r, 6).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`_Catalogos!$C$1:$C$${unitOptions.length}`],
    }
    worksheet.getCell(r, 9).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`_Catalogos!$D$1:$D$${boolOptions.length}`],
    }
  }

  const outBuffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'plantilla_subcontratacion_inventario.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = async () => {
  if (validRows.value.length === 0) return
  importing.value = true
  importResult.value = null
  try {
    const res = await bulkCreateInventorySubcontracts(
      validRows.value,
      props.companyId,
      uploadedFileMeta.value,
    )
    importResult.value = res
    if (res.createdCount > 0) {
      toastService.success(`Se importaron ${res.createdCount} registro(s) correctamente.`)
      emit('imported')
    } else {
      toastService.error('No se pudo importar ningún registro. Revisa el detalle.')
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
