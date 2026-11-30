import { z } from 'zod'

export const templateComponentSchema = z.object({
  materialId: z.number().int().positive(),
  qty: z.number().positive(),
})

export const saveProductTemplateSchema = z.object({
  sku: z.string().nullable().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  laborCost: z.number().nonnegative().default(0),
  amortizationCost: z.number().nonnegative().default(0),
  markupPct: z.number().nonnegative().default(0),
  components: z.array(templateComponentSchema).default([]),
})

export type SaveProductTemplateInput = z.infer<typeof saveProductTemplateSchema>