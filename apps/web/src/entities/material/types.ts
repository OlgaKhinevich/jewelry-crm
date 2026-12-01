export interface Material {
  id: number
  sku: string
  name: string | null
  category: string | null
  kind: string | null
  shape: string | null
  finish: string | null
  color: string | null
  size: string | null
  unit: string
  resourceQty?: number | null
  stockQty: number
  avgCost: number
  notes: string | null
  photoUrl: string | null
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateMaterialDto {
  sku: string
  name?: string | null
  category?: string | null
  kind?: string | null
  shape?: string | null
  finish?: string | null
  color?: string | null
  size?: string | null
  unit: string
  notes?: string | null
  photoUrl?: string | null
  resourceQty?: number | null
}
export interface AutoCostItem {
  id: number
  name: string
  kind: string | null
  avgCost: number
  resourceQty: number
  perProduct: number
}