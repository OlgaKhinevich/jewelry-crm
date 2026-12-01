import type { Material } from '../material/types'

export type PurchaseStatus = 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED'

export interface PurchaseLine {
  id?: number
  materialId: number
  nameSnapshot?: string
  qty: number
  unit?: string
  unitPrice: number
  lineSubtotal: number
  deliveryShare: number
  landedTotal: number
  landedUnitCost: number
  material?: Material
}

export interface Purchase {
  id: number
  number: string
  supplierId?: number | null
  supplier?: { id: number; name: string } | null
  purchaseDate: string
  status: PurchaseStatus
  deliveryTotal: number
  subtotal: number
  total: number
  comment: string | null
  lines: PurchaseLine[]
  createdAt: string
  updatedAt: string
  isArchived: boolean
}

export interface SavePurchaseDto {
  number: string
  supplierId?: number | null
  purchaseDate: string
  deliveryTotal: number
  comment?: string | null
  lines: { materialId: number; qty: number; lineTotal: number }[]
}