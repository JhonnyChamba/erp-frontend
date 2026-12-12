import { z } from 'zod'

export const employeeCategorySchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre del cargo o categoría.'),
  description: z.string().optional().default(''),
  default_commission_rate: z.coerce
    .number()
    .min(0, 'La comisión no puede ser negativa.')
    .max(100, 'La comisión no puede superar 100%.'),
  active: z.boolean().default(true),
})

export type EmployeeCategoryFormInput = z.infer<typeof employeeCategorySchema>
