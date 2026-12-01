import { z } from 'zod'

export const purchaseLineInputSchema = z.object({
  materialId: z.number().int().positive(),
  qty: z.number().positive(),
  lineTotal: z.number().nonnegative(),
})

export const savePurchaseSchema = z.object({
  number: z.string().min(1),
  supplierId: z.number().int().positive().optional().nullable(),
  supplierName: z.string().trim().max(200).optional().nullable(),
  purchaseDate: z.string().min(1),
  deliveryTotal: z.number().nonnegative().default(0),
  comment: z.string().nullable().optional(),
  lines: z.array(purchaseLineInputSchema).default([]),
})

export type SavePurchaseInput = z.infer<typeof savePurchaseSchema>