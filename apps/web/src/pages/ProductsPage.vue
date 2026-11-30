<script setup lang="ts">
  import { h, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { NButton, NCard, NDataTable, NSpace, NTag, type DataTableColumns } from 'naive-ui'
  import { getProducts } from '../entities/product/api'
  import type { Product, ProductStatus } from '../entities/product/types'

  const router = useRouter()
  const items = ref<Product[]>([])
  const loading = ref(false)

  const statusLabel: Record<ProductStatus, string> = {
    IDEA: 'Идея',
    IN_PROGRESS: 'В работе',
    READY: 'Готово',
    SOLD: 'Продано',
    ARCHIVED: 'Архив',
  }

  async function load() {
    loading.value = true
    try { items.value = await getProducts() } finally { loading.value = false }
  }

  const columns: DataTableColumns<Product> = [
    { title: 'Название', key: 'name', minWidth: 220 },
    { title: 'Статус', key: 'status', width: 120, render: (r) => h(NTag, { bordered: false }, () => statusLabel[r.status]) },
    { title: 'Себестоимость', key: 'totalCost', width: 140, render: (r) => `${Number(r.totalCost).toFixed(2)} ₽` },
    { title: 'Цена продажи', key: 'salePrice', width: 130, render: (r) => `${Number(r.salePrice).toFixed(2)} ₽` },
    {
      title: 'Прибыль', key: 'profit', width: 120,
      render: (r) => {
        const p = Number(r.salePrice) - Number(r.totalCost)
        return `${p.toFixed(2)} ₽`
      },
    },
    { title: '', key: 'actions', width: 120, render: (r) => h(NButton, { size: 'small', onClick: () => router.push(`/products/${r.id}`) }, () => 'Открыть') },
  ]

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <h1 style="margin: 0">Изделия</h1>
      <n-button type="primary" @click="router.push('/products/new')">Новое изделие</n-button>
    </n-space>
    <n-card>
      <n-data-table :columns="columns" :data="items" :loading="loading" :bordered="false" />
    </n-card>
  </div>
</template>