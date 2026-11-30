<script setup lang="ts">
import { h, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NDataTable,
  NSpace,
  NSwitch,
  NTag,
  useDialog,
  useMessage,
  type DataTableColumns,
} from 'naive-ui'
import { archivePurchase, deletePurchase, fetchPurchases } from '../entities/purchase/api'
import type { Purchase } from '../entities/purchase/types'

const router = useRouter()
const dialog = useDialog()
const message = useMessage()

const purchases = ref<Purchase[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const showArchived = ref(false)

const statusLabel: Record<string, string> = {
  DRAFT: 'Черновик',
  ORDERED: 'Заказано',
  RECEIVED: 'Принято',
  CANCELLED: 'Отменено',
}

async function load() {
  loading.value = true
  error.value = null
  try {
    purchases.value = await fetchPurchases({ includeArchived: showArchived.value })
  } catch (e: any) {
    error.value = e?.response?.data?.message ?? 'Не удалось загрузить закупки'
  } finally {
    loading.value = false
  }
}

watch(showArchived, load)
onMounted(load)

function handleArchive(row: Purchase) {
  const nextArchived = !row.isArchived
  dialog.warning({
    title: nextArchived ? 'Архивировать закупку?' : 'Вернуть закупку из архива?',
    content: nextArchived
      ? 'Закупка скроется из основного списка, но останется в истории.'
      : 'Закупка снова появится в основном списке.',
    positiveText: nextArchived ? 'Архивировать' : 'Вернуть',
    negativeText: 'Отмена',
    async onPositiveClick() {
      try {
        await archivePurchase(row.id, nextArchived)
        message.success(nextArchived ? 'Закупка архивирована' : 'Закупка возвращена')
        await load()
      } catch (e: any) {
        message.error(e?.response?.data?.message ?? 'Не удалось изменить статус архива')
      }
    },
  })
}

function handleDelete(row: Purchase) {
  dialog.error({
    title: 'Удалить закупку?',
    content: 'Черновик будет удалён безвозвратно.',
    positiveText: 'Удалить',
    negativeText: 'Отмена',
    async onPositiveClick() {
      try {
        await deletePurchase(row.id)
        message.success('Закупка удалена')
        await load()
      } catch (e: any) {
        message.error(e?.response?.data?.message ?? 'Не удалось удалить закупку')
      }
    },
  })
}

const columns: DataTableColumns<Purchase> = [
  {
    title: 'Дата',
    key: 'purchaseDate',
    render: (row) =>
      row.purchaseDate ? new Date(row.purchaseDate).toLocaleDateString('ru-RU') : '—',
  },
  {
    title: 'Поставщик',
    key: 'supplier',
    render: (row: any) => row.supplier?.name ?? '—',
  },
  {
    title: 'Статус',
    key: 'status',
    render: (row) =>
      h(
        NTag,
        {
          size: 'small',
          type:
            row.status === 'RECEIVED'
              ? 'success'
              : row.status === 'CANCELLED'
                ? 'default'
                : 'warning',
        },
        { default: () => statusLabel[row.status] ?? row.status },
      ),
  },
  {
    title: 'Сумма',
    key: 'total',
    render: (row: any) => {
      const value = Number(row.total ?? row.total ?? 0)
      return `${value.toFixed(2)} ₽`
    },
  },
  {
    title: 'Действия',
    key: 'actions',
    render: (row) =>
      h(
        NSpace,
        { size: 8 },
        {
          default: () => [
            h(
              NButton,
              {
                size: 'small',
                quaternary: true,
                onClick: () => router.push(`/purchases/${row.id}`),
              },
              { default: () => 'Открыть' },
            ),
            h(
              NButton,
              {
                size: 'small',
                quaternary: true,
                onClick: () => handleArchive(row),
              },
              { default: () => (row.isArchived ? 'Вернуть' : 'В архив') },
            ),
            ...(row.status !== 'RECEIVED'
              ? [
                  h(
                    NButton,
                    {
                      size: 'small',
                      quaternary: true,
                      type: 'error',
                      onClick: () => handleDelete(row),
                    },
                    { default: () => 'Удалить' },
                  ),
                ]
              : []),
          ],
        },
      ),
  },
]
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <h1 style="margin: 0">Закупки</h1>
      <n-button type="primary" @click="router.push('/purchases/new')">Новая закупка</n-button>
    </n-space>

    <p v-if="error" style="color: #d03050; margin-bottom: 16px">{{ error }}</p>

    <n-card>
      <n-space justify="space-between" align="center" style="margin-bottom: 12px">
        <n-switch v-model:value="showArchived">
          <template #checked>Показывать архивные</template>
          <template #unchecked>Скрывать архивные</template>
        </n-switch>
      </n-space>

      <n-data-table
        :columns="columns"
        :data="purchases"
        :loading="loading"
        :bordered="false"
      />
    </n-card>
  </div>
</template>