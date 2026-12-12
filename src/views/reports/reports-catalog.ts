import type { Component } from 'vue'
import {
  BarChart3,
  BookOpen,
  Boxes,
  Calculator,
  FileText,
  Receipt,
  ShoppingCart,
} from 'lucide-vue-next'

export interface ReportItem {
  title: string
  description?: string
  route?: string
}

export interface ReportCategory {
  id: string
  title: string
  subtitle: string
  icon: Component
  reports: ReportItem[]
}

export const REPORT_CATEGORIES: ReportCategory[] = [
  {
    id: 'ventas',
    title: 'Reportes de Ventas',
    subtitle: 'Comprobantes, facturación e impuestos SRI',
    icon: Receipt,
    reports: [
      {
        title: 'Facturas y Notas de Crédito (Liquidación SRI)',
        description: 'Bases imponibles IVA 15% / 0%, estado SRI, exportación a Excel e impresión',
        route: '/ventas/reportes',
      },
      { title: 'Ventas por Producto y Servicio', description: 'Detalle de cantidades y montos facturados por ítem' },
      { title: 'Ventas por Producto Consolidado', description: 'Resumen consolidado de productos vendidos' },
      { title: 'Ventas por Cliente / Razón Social', description: 'Historial de compras agrupado por cliente' },
      { title: 'Cuentas por Cobrar Clientes', description: 'Saldos pendientes y cartera de clientes' },
      { title: 'Cuentas por Cobrar x Días Vencidos', description: 'Antigüedad de saldos de clientes (1 a 30, 60, 90+ días)' },
      { title: 'Reporte Facturas de Exportación', description: 'Comprobantes emitidos con régimen de exportación' },
      { title: 'Estado de Cuenta Cliente', description: 'Movimientos de débitos y créditos por cliente' },
    ],
  },
  {
    id: 'compras',
    title: 'Reportes de Compras',
    subtitle: 'Adquisiciones, proveedores y gastos',
    icon: ShoppingCart,
    reports: [
      {
        title: 'Documentos y Facturas de Compra',
        description: 'Registro de compras a proveedores con sustento tributario',
        route: '/compras',
      },
      { title: 'Compras por Producto e Insumo', description: 'Detalle de productos y costos adquiridos' },
      { title: 'Compras por Formas de Pago', description: 'Desglose de compras según el medio financiero utilizado' },
      { title: 'Cuentas por Pagar Proveedores', description: 'Obligaciones y pagos pendientes a proveedores' },
      { title: 'Cuentas por Pagar x Días Vencidos', description: 'Antigüedad de deudas con proveedores' },
      { title: 'Reporte Días Vencidos y Por Vencer', description: 'Proyección de compromisos a corto y mediano plazo' },
      { title: 'Cuentas por Pagar Resumen', description: 'Consolidado general de deudas por proveedor' },
      { title: 'Retenciones en Compras SRI', description: 'Retenciones en la fuente e IVA emitidas' },
    ],
  },
  {
    id: 'inventario',
    title: 'Reportes de Inventario',
    subtitle: 'Kardex, existencias y movimientos',
    icon: Boxes,
    reports: [
      {
        title: 'Kardex Físico y Valorado (Ponderado)',
        description: 'Movimientos de entradas, salidas y costo promedio ponderado',
        route: '/inventario?tab=kardex',
      },
      {
        title: 'Existencias y Balances por Bodega',
        description: 'Stock físico y valorizado en cada bodega o sucursal',
        route: '/inventario?tab=bodegas',
      },
      {
        title: 'Catálogo de Artículos y Precios',
        description: 'Listado de ítems con sus precios de venta y stock',
        route: '/inventario?tab=articulos',
      },
      {
        title: 'Catálogo de Servicios y Subcontratación',
        description: 'Servicios registrados sin control de existencias físicas',
        route: '/inventario?tab=servicios',
      },
      {
        title: 'Ajustes y Transferencias de Stock',
        description: 'Movimientos de ajustes manuales e ingresos directos',
        route: '/inventario?tab=ajustes',
      },
      { title: 'Productos Bajo Stock Mínimo', description: 'Alertas de reabastecimiento y reposición de bodega' },
      { title: 'Rotación y Antigüedad de Stock', description: 'Análisis de artículos de alta y baja rotación' },
    ],
  },
  {
    id: 'contables',
    title: 'Reportes Contables',
    subtitle: 'Estados financieros y balances NIIF',
    icon: Calculator,
    reports: [
      { title: 'Estado de Resultados Integral (P&L)', description: 'Ingresos, costos, gastos y utilidad neta del período' },
      { title: 'Estado de Resultados Mensualizado', description: 'Evolución mensualizada de pérdidas y ganancias' },
      { title: 'Estado de Situación Financiera', description: 'Balance General de Activos, Pasivos y Patrimonio' },
      { title: 'Estado de Situación Financiera Mensualizado', description: 'Comparativo mes a mes de la estructura patrimonial' },
      { title: 'Índices Financieros', description: 'Ratios de liquidez, solvencia y rentabilidad operativa' },
      { title: 'Libro Diario General', description: 'Asientos contables cronológicos con partida doble' },
      { title: 'Libro Mayor General', description: 'Movimientos de débitos y créditos por cada cuenta contable' },
      { title: 'Libro Mayor por Cuentas', description: 'Detalle filtrado de cuentas del plan contable' },
    ],
  },
  {
    id: 'administrativos',
    title: 'Reportes Administrativos',
    subtitle: 'Control gerencial, tendencias y auditoría',
    icon: BarChart3,
    reports: [
      { title: 'Reporte Gerencial de Ventas', description: 'Resumen ejecutivo de ventas por sucursal y vendedor' },
      { title: 'Reporte Gerencial de Compras', description: 'Resumen consolidado de costos y gastos por centro de costo' },
      { title: 'Compras vs. Ventas (Margen Bruto)', description: 'Comparativo de margen comercial y rentabilidad del negocio' },
      { title: 'Productos Más Vendidos (Top Ventas)', description: 'Ranking de los productos con mayor volumen y facturación' },
      { title: 'Productos Menos Vendidos', description: 'Identificación de ítems de baja salida y capital inmovilizado' },
      { title: 'Tendencia de Facturación', description: 'Proyección y curva histórica de crecimiento comercial' },
      { title: 'Ventas por Clientes', description: 'Comportamiento de compra y concentración de clientes' },
      { title: 'Estado del Negocio', description: 'Tablero consolidado de salud financiera y operativa' },
    ],
  },
]

export { BookOpen, FileText }
