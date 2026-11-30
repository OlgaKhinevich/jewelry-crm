import { z } from 'zod'

export const saleItemSchema = z.object({
  productId: z.number().int().positive().nullable().optional(),
  nameSnapshot: z.string().min(1),
  skuSnapshot: z.string().nullable().optional(),
  qty: z.number().positive().default(1),
  salePrice: z.number().nonnegative().default(0),
  costPriceSnapshot: z.number().nonnegative().default(0),
})

export const saveSaleSchema = z.object({
  number: z.string().min(1),
  saleDate: z.string().min(1),
  customerName: z.string().nullable().optional(),
  channel: z.string().nullable().optional(),
  status: z.enum(['DRAFT', 'PAID', 'SHIPPED', 'COMPLETED', 'CANCELLED', 'RETURNED']).default('DRAFT'),
  discountAmount: z.number().nonnegative().default(0),
  shippingCharged: z.number().nonnegative().default(0),
  shippingPaid: z.number().nonnegative().default(0),
  platformFee: z.number().nonnegative().default(0),
  otherExpenses: z.number().nonnegative().default(0),
  notes: z.string().nullable().optional(),
  items: z.array(saleItemSchema).default([]),
})

export type SaveSaleInput = z.infer<typeof saveSaleSchema>