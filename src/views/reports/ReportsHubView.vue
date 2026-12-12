<template>
  <div class="w-full space-y-5">
    <PageHeader
      title="Catálogo General de Reportes e Informes"
      subtitle="Selecciona un informe por área comercial, tributaria, inventario, contable o administrativa."
    >
      <template #actions>
        <div class="w-full sm:w-80">
          <Input
            v-model="searchQuery"
            placeholder="Buscar reporte (ventas, kardex, sri)..."
          >
            <template #prefix>
              <Search class="h-4 w-4" />
            </template>
            <template #suffix>
              <button
                v-if="searchQuery"
                type="button"
                class="text-ds-text-muted hover:text-ds-text cursor-pointer"
                aria-label="Limpiar búsqueda"
                @click="searchQuery = ''"
              >
                <X class="h-4 w-4" />
              </button>
            </template>
          </Input>
        </div>
      </template>
    </PageHeader>

    <Card v-if="filteredCategories.length === 0">
      <EmptyState
        :title="`No se encontraron reportes con &quot;${searchQuery}&quot;`"
        description="Intenta con otra palabra clave como ventas, compras o inventario."
      >
        <template #action>
          <Button size="sm" @click="searchQuery = ''">Ver todos los reportes</Button>
        </template>
      </EmptyState>
    </Card>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      <Card
        v-for="cat in filteredCategories"
        :key="cat.id"
        class="flex flex-col"
      >
        <div class="flex items-center gap-3 pb-4 mb-3 border-b border-ds-border">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ds-primary-soft text-ds-primary">
            <component :is="cat.icon" class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold uppercase tracking-wide text-ds-text mb-0">
              {{ cat.title }}
            </h3>
            <p class="text-xs text-ds-text-secondary mb-0 truncate">
              {{ cat.subtitle }}
            </p>
          </div>
        </div>

        <div class="space-y-1">
          <button
            v-for="rep in cat.reports"
            :key="rep.title"
            type="button"
            :title="rep.description || rep.title"
            :class="[
              'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
              rep.route
                ? 'bg-ds-primary-soft/60 hover:bg-ds-primary-soft text-ds-text'
                : 'hover:bg-ds-surface-hover text-ds-text-secondary',
            ]"
            @click="handleReportClick(rep)"
          >
            <div class="flex items-center gap-2 min-w-0">
              <FileText
                :class="[
                  'h-4 w-4 shrink-0',
                  rep.route ? 'text-ds-primary' : 'text-ds-text-muted',
                ]"
              />
              <span
                :class="[
                  'text-xs leading-snug break-words',
                  rep.route ? 'font-semibold text-ds-text' : 'text-ds-text-secondary',
                ]"
              >
                {{ rep.title }}
              </span>
            </div>

            <Badge v-if="rep.route" variant="success" class="shrink-0">
              <span>Abrir</span>
              <ArrowRight class="h-3 w-3" />
            </Badge>
            <Badge v-else-if="isSuperAdmin" variant="warning" class="shrink-0">
              Pendiente
            </Badge>
          </button>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, FileText, Search, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import { toastService } from '@/lib/services/toast'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { REPORT_CATEGORIES, type ReportItem } from './reports-catalog'

const router = useRouter()
const authStore = useAuthStore()
const searchQuery = ref('')

const isSuperAdmin = computed(() =>
  Boolean(
    authStore.tokenPayload?.super_admin ||
      authStore.tokenPayload?.developer ||
      authStore.accessInfo?.isSuperAdmin,
  ),
)

const allowedModules = computed(() =>
  (authStore.accessInfo?.moduleCodes || []).map((c: string) => c.toUpperCase()),
)
const allowedUrls = computed(() =>
  (authStore.accessInfo?.allowedUrls || []).map((u: string) => u.toLowerCase()),
)

const canUserAccessReport = (catId: string, rep: ReportItem) => {
  if (isSuperAdmin.value) return true
  if (!rep.route) return false

  if (catId === 'ventas') {
    return (
      allowedModules.value.includes('MOD-001') ||
      allowedUrls.value.some((u: string) => u.includes('venta') || u.includes('factura'))
    )
  }
  if (catId === 'compras') {
    return (
      allowedModules.value.includes('MOD-002') ||
      allowedUrls.value.some((u: string) => u.includes('compra'))
    )
  }
  if (catId === 'inventario') {
    return (
      allowedModules.value.includes('MOD-003') ||
      allowedUrls.value.some(
        (u: string) =>
          u.includes('inventario') || u.includes('kardex') || u.includes('articulo') || u.includes('bodega'),
      )
    )
  }
  if (catId === 'contables') {
    return (
      allowedModules.value.includes('MOD-004') ||
      allowedUrls.value.some(
        (u: string) => u.includes('contab') || u.includes('asiento') || u.includes('cuenta'),
      )
    )
  }
  if (catId === 'administrativos') {
    return (
      allowedModules.value.includes('MOD-005') ||
      allowedUrls.value.some((u: string) => u.includes('admin') || u.includes('gerenc'))
    )
  }
  return true
}

const filteredCategories = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  return REPORT_CATEGORIES.map((cat) => {
    const roleAllowedReports = cat.reports.filter((rep) => canUserAccessReport(cat.id, rep))
    const matchCat =
      cat.title.toLowerCase().includes(query) || cat.subtitle.toLowerCase().includes(query)
    const matchingReports = roleAllowedReports.filter(
      (r) =>
        matchCat ||
        r.title.toLowerCase().includes(query) ||
        Boolean(r.description && r.description.toLowerCase().includes(query)),
    )
    return { ...cat, reports: matchingReports }
  }).filter((cat) => cat.reports.length > 0)
})

const handleReportClick = (rep: ReportItem) => {
  if (rep.route) {
    router.push(rep.route)
  } else {
    toastService.info(
      `El informe "${rep.title}" se encuentra en preparación para la próxima versión de Deskounta.`,
      'Reporte en Desarrollo',
    )
  }
}
</script>
