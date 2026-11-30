<script setup lang="ts">
  import { h, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { NButton, NCard, NDataTable, NSpace, type DataTableColumns } from 'naive-ui'
  import { getProductTemplates } from '../entities/product-template/api'
  import type { ProductTemplate } from '../entities/product-template/types'

  const router = useRouter()
  const items = ref<ProductTemplate[]>([])
  const loading = ref(false)

  async function load() {
    loading.value = true
    try {
      items.value = await getProductTemplates()
    } finally {
      loading.value = false
    }
  }

  const columns: DataTableColumns<ProductTemplate> = [
    { title: 'Название', key: 'name', minWidth: 220 },
    { title: 'Компонентов', key: 'components', width: 120, render: (r) => String(r.components.length) },
    { title: 'Себестоимость', key: 'totalCost', width: 140, render: (r) => `${Number(r.totalCost).toFixed(2)} ₽` },
    { title: 'Реком. цена', key: 'recommendedPrice', width: 140, render: (r) => `${Number(r.recommendedPrice).toFixed(2)} ₽` },
    { title: 'Прибыль', key: 'profit', width: 120, render: (r) => `${Number(r.profit).toFixed(2)} ₽` },
    {
      title: '',
      key: 'actions',
      width: 120,
      render: (r) => h(NButton, { size: 'small', onClick: () => router.push(`/product-templates/${r.id}`) }, () => 'Открыть'),
    },
  ]

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <h1 style="margin: 0">Шаблоны изделий</h1>
      <n-button type="primary" @click="router.push('/product-templates/new')">Новый шаблон</n-button>
    </n-space>
    <n-card>
      <n-data-table :columns="columns" :data="items" :loading="loading" :bordered="false" />
    </n-card>
  </div>
</template>