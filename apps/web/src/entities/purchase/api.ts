import { api } from '../../shared/api/client'
import type { Purchase, SavePurchaseDto } from './types'

export interface SupplierOption {
  id: number
  name: string
}

export async function getPurchases() {
  const { data } = await api.get<Purchase[]>('/purchases')
  return data
}

export async function getPurchase(id: number) {
  const { data } = await api.get<Purchase>(`/purchases/${id}`)
  return data
}

export async function createPurchase(payload: SavePurchaseDto) {
  const { data } = await api.post<Purchase>('/purchases', payload)
  return data
}

export async function updatePurchase(id: number, payload: SavePurchaseDto) {
  const { data } = await api.put<Purchase>(`/purchases/${id}`, payload)
  return data
}

export async function receivePurchase(id: number) {
  const { data } = await api.post<Purchase>(`/purchases/${id}/receive`)
  return data
}

export async function fetchPurchases(params?: { includeArchived?: boolean }) {
  const { data } = await api.get('/purchases', {
    params: params?.includeArchived ? { includeArchived: 'true' } : undefined,
  })
  return data
}

export async function archivePurchase(id: number, isArchived = true) {
  const { data } = await api.patch(`/purchases/${id}/archive`, { isArchived })
  return data
}

export async function deletePurchase(id: number) {
  const { data } = await api.delete(`/purchases/${id}`)
  return data
}

export async function fetchSuppliers(): Promise<SupplierOption[]> {
  const { data } = await api.get('/suppliers')
  return data
}

export async function updatePurchaseSupplier(
  id: number,
  payload: { supplierId?: number | null; supplierName?: string | null },
) {
  const { data } = await api.patch(`/purchases/${id}/supplier`, payload)
  return data
}