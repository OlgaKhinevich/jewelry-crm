import { z } from 'zod'

export const createMaterialSchema = z.object({
  sku: z.string().min(1),
  name: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  kind: z.string().optional().nullable(),
  shape: z.string().optional().nullable(),
  finish: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
  unit: z.string().min(1).default('шт'),
  resourceQty: z.number().int().positive().optional().nullable(),
  notes: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
})

export const updateMaterialSchema = createMaterialSchema.partial()

export type CreateMaterialInput = z.infer<typeof createMaterialSchema>
export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>