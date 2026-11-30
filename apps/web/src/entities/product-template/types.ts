import type { Material } from '../material/types'

export interface ProductTemplateComponent {
  id?: number
  materialId: number
  qty: number
  material?: Material
}

export interface ProductTemplate {
  id: number
  sku: string | null
  name: string
  description: string | null
  laborCost: number
  amortizationCost: number
  markupPct: number
  isArchived: boolean
  components: ProductTemplateComponent[]
  materialsCost: number
  totalCost: number
  recommendedPrice: number
  profit: number
  createdAt: string
  updatedAt: string
}

export interface SaveProductTemplateDto {
  sku?: string | null
  name: string
  description?: string | null
  laborCost: number
  amortizationCost: number
  markupPct: number
  components: { materialId: number; qty: number }[]
}