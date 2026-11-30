import { api } from '../../shared/api/client'
import type { Sale, SaveSaleDto } from './types'

export async function getSales() {
  const { data } = await api.get<Sale[]>('/sales')
  return data
}

export async function getSale(id: number) {
  const { data } = await api.get<Sale>(`/sales/${id}`)
  return data
}

export async function createSale(payload: SaveSaleDto) {
  const { data } = await api.post<Sale>('/sales', payload)
  return data
}

export async function updateSale(id: number, payload: SaveSaleDto) {
  const { data } = await api.put<Sale>(`/sales/${id}`, payload)
  return data
}