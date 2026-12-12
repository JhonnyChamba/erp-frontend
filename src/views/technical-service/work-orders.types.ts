import type { BadgeVariant } from '@/components/ui/Badge.vue'

export interface WorkOrderFormItem {
  item_type: 'REPUESTO' | 'MANO_OBRA' | 'SERVICIO' | 'OTRO'
  product_id?: number | null
  code?: string | null
  description: string
  quantity: number
  unit_price: number
  tax_rate: number
  warranty_days: number
  notes?: string | null
}

export interface WorkOrderFormData {
  order_number: string
  branch_id?: number
  customer_id?: number | null
  customer_name: string
  customer_phone?: string
  customer_email?: string
  technician_id?: number | null
  technician_name?: string
  service_type: string
  priority: string
  equipment_type: string
  brand: string
  model?: string
  serial_number?: string
  color?: string
  security_pin?: string
  accessories?: string
  physical_condition?: string
  reported_failure: string
  technical_diagnosis?: string
  solution_applied?: string
  estimated_delivery_date?: string
  warranty_days: number
  labor_cost: number
  advance_payment: number
  notes?: string
  items: WorkOrderFormItem[]
}

export function initialWorkOrderForm(): WorkOrderFormData {
  return {
    order_number: '',
    branch_id: undefined,
    customer_id: null,
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    technician_id: null,
    technician_name: '',
    service_type: 'REPARACION',
    priority: 'MEDIA',
    equipment_type: 'Smartphone',
    brand: '',
    model: '',
    serial_number: '',
    color: '',
    security_pin: '',
    accessories: '',
    physical_condition: '',
    reported_failure: '',
    technical_diagnosis: '',
    solution_applied: '',
    estimated_delivery_date: '',
    warranty_days: 30,
    labor_cost: 0,
    advance_payment: 0,
    notes: '',
    items: [],
  }
}

export function getPriorityBadgeVariant(priority: string): BadgeVariant {
  switch (priority) {
    case 'URGENTE':
    case 'ALTA':
      return 'danger'
    case 'MEDIA':
      return 'warning'
    case 'BAJA':
    default:
      return 'info'
  }
}

export function getStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'APROBADO':
      return 'primary'
    case 'EN_DIAGNOSTICO':
      return 'info'
    case 'PRESUPUESTADO':
    case 'EN_REPARACION':
      return 'warning'
    case 'LISTO_ENTREGA':
    case 'ENTREGADO':
      return 'success'
    case 'CANCELADO':
      return 'danger'
    case 'RECIBIDO':
    case 'EN_ESPERA_REPUESTOS':
    default:
      return 'neutral'
  }
}

export function formatStatusLabel(status: string): string {
  switch (status) {
    case 'RECIBIDO':
      return 'Recibido'
    case 'EN_DIAGNOSTICO':
      return 'En Diagnóstico'
    case 'PRESUPUESTADO':
      return 'Presupuestado'
    case 'APROBADO':
      return 'Aprobado'
    case 'EN_REPARACION':
      return 'En Reparación'
    case 'EN_ESPERA_REPUESTOS':
      return 'Espera Repuestos'
    case 'LISTO_ENTREGA':
      return 'Listo Entrega'
    case 'ENTREGADO':
      return 'Entregado'
    case 'CANCELADO':
      return 'Cancelado'
    default:
      return status
  }
}
