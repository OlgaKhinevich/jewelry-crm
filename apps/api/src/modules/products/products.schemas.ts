import { z } from 'zod'

export const productComponentSchema = z.object({
  materialId: z.number().int().positive(),
  qty: z.number().positive(),
})

export const saveProductSchema = z.object({
  sku: z.string().nullable().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  templateId: z.number().int().positive().nullable().optional(),
  status: z.enum(['IDEA', 'IN_PROGRESS', 'READY', 'SOLD', 'ARCHIVED']).default('IDEA'),
  laborCost: z.number().nonnegative().default(0),
  amortizationCost: z.number().nonnegative().default(0),
  markupPct: z.number().nonnegative().default(0),
  salePrice: z.number().nonnegative().default(0),
  components: z.array(productComponentSchema).default([]),
})

export type SaveProductInput = z.infer<typeof saveProductSchema>