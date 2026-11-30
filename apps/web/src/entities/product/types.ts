import type { Material } from '../material/types'

export type ProductStatus = 'IDEA' | 'IN_PROGRESS' | 'READY' | 'SOLD' | 'ARCHIVED'

export interface ProductComponent {
  id?: number
  materialId: number
  qty: number
  unitCostSnapshot: number
  lineCostSnapshot: number
  material?: Material
}

export interface Product {
  id: number
  sku: string | null
  name: string
  description: string | null
  templateId: number | null
  status: ProductStatus
  laborCost: number
  amortizationCost: number
  markupPct: number
  salePrice: number
  costSnapshotTotal: number | null
  costSnapshotAt: string | null
  materialsCost: number
  totalCost: number
  recommendedPrice: number
  profit: number
  components: ProductComponent[]
  createdAt: string
  updatedAt: string
}

export interface SaveProductDto {
  sku?: string | null
  name: string
  description?: string | null
  templateId?: number | null
  status: ProductStatus
  laborCost: number
  amortizationCost: number
  markupPct: number
  salePrice: number
  components: { materialId: number; qty: number }[]
}