import { api } from '../../shared/api/client'
import type { Product, SaveProductDto } from './types'

export async function getProducts() {
  const { data } = await api.get<Product[]>('/products')
  return data
}

export async function getProduct(id: number) {
  const { data } = await api.get<Product>(`/products/${id}`)
  return data
}

export async function createProduct(payload: SaveProductDto) {
  const { data } = await api.post<Product>('/products', payload)
  return data
}

export async function createProductFromTemplate(templateId: number) {
  const { data } = await api.post<Product>(`/products/from-template/${templateId}`)
  return data
}

export async function updateProduct(id: number, payload: SaveProductDto) {
  const { data } = await api.put<Product>(`/products/${id}`, payload)
  return data
}

export async function archiveProduct(id: number) {
  const { data } = await api.delete(`/products/${id}`)
  return data
}