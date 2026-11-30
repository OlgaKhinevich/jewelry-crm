import { api } from '../../shared/api/client'
import type { ProductTemplate, SaveProductTemplateDto } from './types'

export async function getProductTemplates() {
  const { data } = await api.get<ProductTemplate[]>('/product-templates')
  return data
}

export async function getProductTemplate(id: number) {
  const { data } = await api.get<ProductTemplate>(`/product-templates/${id}`)
  return data
}

export async function createProductTemplate(payload: SaveProductTemplateDto) {
  const { data } = await api.post<ProductTemplate>('/product-templates', payload)
  return data
}

export async function updateProductTemplate(id: number, payload: SaveProductTemplateDto) {
  const { data } = await api.put<ProductTemplate>(`/product-templates/${id}`, payload)
  return data
}

export async function archiveProductTemplate(id: number) {
  const { data } = await api.delete(`/product-templates/${id}`)
  return data
}