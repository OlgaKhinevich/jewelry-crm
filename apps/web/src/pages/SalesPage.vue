<script setup lang="ts">
  import { h, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { NButton, NCard, NDataTable, NSpace, NTag, type DataTableColumns } from 'naive-ui'
  import { getSales } from '../entities/sale/api'
  import type { Sale, SaleStatus } from '../entities/sale/types'

  const router = useRouter()
  const items = ref<Sale[]>([])
  const loading = ref(false)

  const statusLabel: Record<SaleStatus, string> = {
    DRAFT: 'Черновик', PAID: 'Оплачено', SHIPPED: 'Отправлено',
    COMPLETED: 'Завершено', CANCELLED: 'Отменено', RETURNED: 'Возврат',
  }

  async function load() {
    loading.value = true
    try { items.value = await getSales() } finally { loading.value = false }
  }

  const columns: DataTableColumns<Sale> = [
    { title: '№', key: 'number', width: 120 },
    { title: 'Дата', key: 'saleDate', width: 120, render: (r) => new Date(r.saleDate).toLocaleDateString('ru-RU') },
    { title: 'Покупатель', key: 'customerName', width: 160 },
    { title: 'Канал', key: 'channel', width: 120 },
    { title: 'Статус', key: 'status', width: 120, render: (r) => h(NTag, { bordered: false }, () => statusLabel[r.status]) },
    { title: 'Выручка', key: 'totalRevenue', width: 120, render: (r) => `${Number(r.totalRevenue).toFixed(2)} ₽` },
    { title: 'Прибыль', key: 'profit', width: 120, render: (r) => `${Number(r.profit).toFixed(2)} ₽` },
    { title: '', key: 'actions', width: 110, render: (r) => h(NButton, { size: 'small', onClick: () => router.push(`/sales/${r.id}`) }, () => 'Открыть') },
  ]

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom:16px">
      <h1 style="margin:0">Продажи</h1>
      <n-button type="primary" @click="router.push('/sales/new')">Новая продажа</n-button>
    </n-space>
    <n-card>
      <n-data-table :columns="columns" :data="items" :loading="loading" :bordered="false" />
    </n-card>
  </div>
</template>