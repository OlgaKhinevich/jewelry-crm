import { api } from '../../shared/api/client'
import type { AutoCostItem, CreateMaterialDto, Material } from './types'

export async function getMaterials() {
  const { data } = await api.get<Material[]>('/materials')
  return data
}

export async function createMaterial(payload: CreateMaterialDto) {
  const { data } = await api.post<Material>('/materials', payload)
  return data
}

export async function updateMaterial(id: number, payload: CreateMaterialDto) {
  const { data } = await api.put<Material>(`/materials/${id}`, payload)
  return data
}

export async function archiveMaterial(id: number) {
  const { data } = await api.delete<Material>(`/materials/${id}`)
  return data
}

export async function uploadMaterialPhoto(file: File) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post<{ url: string }>('/uploads', form)
  return data.url
}

export async function fetchAutoCost(): Promise<{ items: AutoCostItem[]; total: number }> {
  const { data } = await api.get('/materials/auto-cost')
  return data
}