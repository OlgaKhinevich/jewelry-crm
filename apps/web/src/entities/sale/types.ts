export type SaleStatus = 'DRAFT' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED' | 'RETURNED'

export interface SaleItem {
  id?: number
  productId: number | null
  nameSnapshot: string
  skuSnapshot: string | null
  qty: number
  salePrice: number
  costPriceSnapshot: number
  lineRevenue: number
  lineCost: number
  lineProfit: number
}

export interface Sale {
  id: number
  number: string
  saleDate: string
  customerName: string | null
  channel: string | null
  status: SaleStatus
  discountAmount: number
  shippingCharged: number
  shippingPaid: number
  platformFee: number
  otherExpenses: number
  totalRevenue: number
  totalCost: number
  profit: number
  notes: string | null
  items: SaleItem[]
  createdAt: string
  updatedAt: string
}

export interface SaveSaleDto {
  number: string
  saleDate: string
  customerName?: string | null
  channel?: string | null
  status: SaleStatus
  discountAmount: number
  shippingCharged: number
  shippingPaid: number
  platformFee: number
  otherExpenses: number
  notes?: string | null
  items: {
    productId: number | null
    nameSnapshot: string
    skuSnapshot: string | null
    qty: number
    salePrice: number
    costPriceSnapshot: number
  }[]
}