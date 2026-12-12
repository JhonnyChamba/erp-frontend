<template>
  <div class="w-full space-y-5">
    <PageHeader
      badge="PRINCIPAL • DASHBOARD"
      :title="`Bienvenido, ${userName}`"
      :subtitle="`Sucursal activa: ${branchName} en ${companyName}`"
    />

    <!-- Fila superior -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
      <!-- 1. Ingresos -->
      <Card class="xl:col-span-3 flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-medium text-ds-text-secondary mb-1">Ingresos</p>
              <p class="text-2xl font-bold text-ds-text mb-0">$12,389</p>
            </div>
            <Badge variant="warning">-3.8%</Badge>
          </div>
          <p class="text-xs text-ds-text-muted mt-1 mb-3">Últimos 7 días</p>
          <VueApexCharts
            type="bar"
            height="140"
            :options="ordersChartOptions"
            :series="ordersChartSeries"
          />
        </div>
        <div class="flex items-center justify-between pt-3 mt-2 border-t border-ds-border text-xs">
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-ds-primary" />
            <span class="text-ds-text-secondary">Facturado</span>
            <strong class="text-ds-text">52%</strong>
          </div>
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-ds-border-strong" />
            <span class="text-ds-text-secondary">Cobrado</span>
            <strong class="text-ds-text">48%</strong>
          </div>
        </div>
      </Card>

      <!-- 2. Resumen Operativo -->
      <Card class="xl:col-span-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 class="text-base font-bold text-ds-text mb-0">Resumen de Actividad</h3>
              <p class="text-xs text-ds-text-secondary mt-0.5 mb-0">
                Estado operativo de {{ companyName }} · {{ branchName }}
              </p>
            </div>
            <Badge variant="primary">En línea</Badge>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            <div class="rounded-xl border border-ds-border bg-ds-bg p-3.5 flex items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ds-success-soft text-ds-success">
                <CheckCircle2 class="h-5 w-5" />
              </div>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ds-text mb-0">64 facturas</p>
                <p class="text-xs text-ds-text-secondary mb-0 truncate">Procesadas</p>
              </div>
            </div>

            <div class="rounded-xl border border-ds-border bg-ds-bg p-3.5 flex items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ds-warning-soft text-ds-warning">
                <Clock class="h-5 w-5" />
              </div>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ds-text mb-0">4 órdenes</p>
                <p class="text-xs text-ds-text-secondary mb-0 truncate">Por validar</p>
              </div>
            </div>

            <div class="rounded-xl border border-ds-border bg-ds-bg p-3.5 flex items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ds-primary-soft text-ds-primary">
                <Truck class="h-5 w-5" />
              </div>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ds-text mb-0">12 entregas</p>
                <p class="text-xs text-ds-text-secondary mb-0 truncate">Completadas</p>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-4 mt-4 border-t border-ds-border text-xs text-ds-text-secondary">
          <span>Indicadores de demostración del panel principal</span>
          <span class="font-medium text-ds-text">Deskounta ERP</span>
        </div>
      </Card>

      <!-- 3. Utilidad -->
      <Card class="xl:col-span-3 flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-medium text-ds-text-secondary mb-1">Utilidad</p>
              <p class="text-2xl font-bold text-ds-text mb-0">432</p>
            </div>
            <Badge variant="success">+26.5%</Badge>
          </div>
          <p class="text-xs text-ds-text-muted mt-1 mb-2">Comparativa anual</p>
          <VueApexCharts
            type="donut"
            height="160"
            :options="profitChartOptions"
            :series="profitChartSeries"
          />
        </div>
        <div class="pt-3 border-t border-ds-border text-center text-xs text-ds-text-secondary">
          <strong class="text-ds-text">$18k</strong> más que en años anteriores
        </div>
      </Card>
    </div>

    <!-- Fila inferior -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
      <!-- 4. Meta mensual -->
      <Card class="xl:col-span-3 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs font-medium text-ds-text-secondary">Meta Mensual</span>
            <Badge variant="success">86.5%</Badge>
          </div>
          <p class="text-xs text-ds-text-muted mb-5">Últimos 7 días</p>

          <div class="flex items-end justify-between gap-3 mb-4">
            <div>
              <p class="text-lg font-bold text-ds-text mb-0">$98,500</p>
              <p class="text-xs text-ds-text-secondary mb-0">Objetivo</p>
            </div>
            <div class="text-right">
              <p class="text-lg font-bold text-ds-primary mb-0">$122,900</p>
              <p class="text-xs text-ds-text-secondary mb-0">Alcanzado</p>
            </div>
          </div>
        </div>

        <div class="w-full h-2 rounded-full bg-ds-bg overflow-hidden border border-ds-border">
          <div class="h-full bg-ds-primary rounded-full w-[86.5%]" />
        </div>
      </Card>

      <!-- 5. Ventas semanales -->
      <Card class="xl:col-span-6">
        <div class="flex items-center justify-between gap-2 mb-2">
          <div>
            <h3 class="text-sm font-bold text-ds-text mb-0">Órdenes &amp; Ventas</h3>
            <p class="text-xs text-ds-text-secondary mt-0.5 mb-0">Actualización semanal</p>
          </div>
          <Badge variant="neutral">Esta semana</Badge>
        </div>
        <VueApexCharts
          type="line"
          height="215"
          :options="weeklyChartOptions"
          :series="weeklyChartSeries"
        />
      </Card>

      <!-- 6. Clientes -->
      <Card class="xl:col-span-3 flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-medium text-ds-text-secondary mb-1">Clientes</p>
              <p class="text-2xl font-bold text-ds-text mb-0">6,380</p>
            </div>
            <Badge variant="success">+26.5%</Badge>
          </div>
          <p class="text-xs text-ds-text-muted mt-1 mb-2">Últimos 7 días</p>
        </div>
        <VueApexCharts
          type="area"
          height="110"
          :options="customersChartOptions"
          :series="customersChartSeries"
        />
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
const VueApexCharts = defineAsyncComponent(() => import('vue3-apexcharts'))
import { CheckCircle2, Clock, Truck } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import Badge from '@/components/ui/Badge.vue'
import Card from '@/components/ui/Card.vue'
import PageHeader from '@/components/layout/PageHeader.vue'

interface StoredCompany {
  razon_social?: string
  nombre_comercial?: string
}

interface StoredBranch {
  name?: string
}

const authStore = useAuthStore()
const themeStore = useThemeStore()
const selectedCompany = ref<StoredCompany | null>(null)
const selectedBranch = ref<StoredBranch | null>(null)
const userName = ref('Usuario')

const companyName = computed(
  () => selectedCompany.value?.razon_social || selectedCompany.value?.nombre_comercial || 'Deskounta',
)
const branchName = computed(() => selectedBranch.value?.name || 'Matriz (001)')

const handleBackBlock = () => {
  window.history.pushState(null, '', window.location.href)
}

onMounted(() => {
  window.history.pushState(null, '', window.location.href)
  window.addEventListener('popstate', handleBackBlock)
  try {
    const comp = localStorage.getItem('selectedCompany')
    if (comp) selectedCompany.value = JSON.parse(comp) as StoredCompany
    const branch = localStorage.getItem('selectedBranch')
    if (branch) selectedBranch.value = JSON.parse(branch) as StoredBranch
  } catch {
    // ignore invalid storage
  }
  const payload = authStore.tokenPayload
  if (payload?.user_name) {
    userName.value = payload.user_name
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('popstate', handleBackBlock)
})

const ordersChartSeries = [
  { name: 'Anterior', data: [29, 52, 38, 47, 56, 41, 46] },
  { name: 'Actual', data: [71, 71, 71, 71, 71, 71, 71] },
]

const ordersChartOptions = computed(() => ({
  chart: {
    fontFamily: 'inherit',
    type: 'bar' as const,
    height: 140,
    stacked: true,
    toolbar: { show: false },
    foreColor: themeStore.isDark ? '#94a3b8' : '#64748b',
  },
  grid: { show: false },
  colors: ['#2563eb', themeStore.isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0'],
  plotOptions: {
    bar: { horizontal: false, columnWidth: '28%', borderRadius: 3 },
  },
  dataLabels: { enabled: false },
  xaxis: {
    categories: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: { show: false },
  tooltip: { theme: (themeStore.isDark ? 'dark' : 'light') as 'dark' | 'light' },
  legend: { show: false },
}))

const profitChartSeries = [70, 18, 12]

const profitChartOptions = computed(() => ({
  labels: ['2026', '2025', '2024'],
  chart: {
    height: 160,
    type: 'donut' as const,
    fontFamily: 'inherit',
    foreColor: themeStore.isDark ? '#94a3b8' : '#64748b',
  },
  plotOptions: { pie: { donut: { size: '80%' } } },
  stroke: { show: false },
  dataLabels: { enabled: false },
  legend: { show: false },
  colors: ['#2563eb', '#10b981', '#94a3b8'],
  tooltip: { theme: (themeStore.isDark ? 'dark' : 'light') as 'dark' | 'light' },
}))

const weeklyChartSeries = [
  { name: 'Ventas', data: [0, 20, 15, 19, 14, 25, 32] },
  { name: 'Metas', data: [0, 12, 19, 13, 26, 16, 25] },
]

const weeklyChartOptions = computed(() => ({
  chart: {
    fontFamily: 'inherit',
    foreColor: themeStore.isDark ? '#94a3b8' : '#64748b',
    height: 215,
    type: 'line' as const,
    toolbar: { show: false },
  },
  legend: { show: false },
  stroke: { width: 3, curve: 'smooth' as const },
  grid: {
    borderColor: themeStore.isDark ? '#1e293b' : '#e2e8f0',
    xaxis: { lines: { show: true } },
    yaxis: { lines: { show: true } },
  },
  colors: ['#2563eb', '#64748b'],
  xaxis: {
    categories: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    axisTicks: { show: false },
    axisBorder: { show: false },
  },
  yaxis: {
    labels: { formatter: (v: number) => `$${v}k` },
  },
  tooltip: { theme: (themeStore.isDark ? 'dark' : 'light') as 'dark' | 'light' },
}))

const customersChartSeries = [{ name: 'Clientes', data: [25, 66, 20, 40, 12, 30] }]

const customersChartOptions = computed(() => ({
  chart: {
    type: 'area' as const,
    height: 110,
    sparkline: { enabled: true },
    fontFamily: 'inherit',
  },
  stroke: { curve: 'smooth' as const, width: 2 },
  fill: {
    type: 'gradient',
    gradient: { shadeIntensity: 0, opacityFrom: 0.3, opacityTo: 0.05, stops: [20, 100] },
  },
  colors: ['#2563eb'],
  tooltip: { theme: (themeStore.isDark ? 'dark' : 'light') as 'dark' | 'light' },
}))
</script>
