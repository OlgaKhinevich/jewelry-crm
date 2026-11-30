<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { NButton, NCard, NForm, NFormItem, NInput, NInputNumber, NSelect, NSpace } from 'naive-ui'
  import { getProducts } from '../entities/product/api'
  import type { Product } from '../entities/product/types'
  import { createSale, getSale, updateSale } from '../entities/sale/api'
  import type { SaleStatus, SaveSaleDto } from '../entities/sale/types'

  type EditableItem = {
    productId: number | null
    nameSnapshot: string
    skuSnapshot: string | null
    qty: number
    salePrice: number
    costPriceSnapshot: number
  }

  const route = useRoute()
  const router = useRouter()
  const isNew = computed(() => route.path.endsWith('/new'))
  const id = computed(() => Number(route.params.id))

  const products = ref<Product[]>([])
  const saving = ref(false)
  const error = ref<string | null>(null)

  const statusOptions = [
    { label: 'Черновик', value: 'DRAFT' }, { label: 'Оплачено', value: 'PAID' },
    { label: 'Отправлено', value: 'SHIPPED' }, { label: 'Завершено', value: 'COMPLETED' },
    { label: 'Отменено', value: 'CANCELLED' }, { label: 'Возврат', value: 'RETURNED' },
  ]

  const channelOptions = ['Instagram', 'Telegram', 'Avito', 'Ярмарка Мастеров', 'Озон', 'WB', 'Офлайн', 'Другое']
    .map((v) => ({ label: v, value: v }))

  const form = ref({
    number: '', saleDate: new Date().toISOString().slice(0, 10),
    customerName: '', channel: '', status: 'DRAFT' as SaleStatus,
    discountAmount: 0, shippingCharged: 0, shippingPaid: 0, platformFee: 0, otherExpenses: 0,
    notes: '', items: [] as EditableItem[],
  })

  const productOptions = computed(() =>
    products.value.map((p) => ({
      label: `${p.name} (${Number(p.totalCost).toFixed(2)} ₽ себест.)`,
      value: p.id,
    })),
  )
  const productMap = computed(() => new Map(products.value.map((p) => [p.id, p])))

  function addItem() {
    form.value.items.push({ productId: null, nameSnapshot: '', skuSnapshot: null, qty: 1, salePrice: 0, costPriceSnapshot: 0 })
  }
  function removeItem(i: number) { form.value.items.splice(i, 1) }

  function onProductSelect(index: number, productId: number | null) {
    const item = form.value.items[index]
    item.productId = productId
    if (!productId) return
    const p = productMap.value.get(productId)
    if (!p) return
    item.nameSnapshot = p.name
    item.skuSnapshot = p.sku
    item.costPriceSnapshot = Number(p.costSnapshotTotal ?? p.totalCost)
    if (!item.salePrice) item.salePrice = Number(p.salePrice || p.recommendedPrice || 0)
  }

  const totals = computed(() => {
    const subtotal = form.value.items.reduce((s, i) => s + Number(i.qty) * Number(i.salePrice), 0)
    const itemsCost = form.value.items.reduce((s, i) => s + Number(i.qty) * Number(i.costPriceSnapshot), 0)
    const totalRevenue = subtotal - Number(form.value.discountAmount) + Number(form.value.shippingCharged)
    const totalCost = itemsCost + Number(form.value.shippingPaid) + Number(form.value.platformFee) + Number(form.value.otherExpenses)
    return { subtotal, itemsCost, totalRevenue, totalCost, profit: totalRevenue - totalCost }
  })

  function toPayload(): SaveSaleDto {
    return {
      number: form.value.number,
      saleDate: new Date(form.value.saleDate).toISOString(),
      customerName: form.value.customerName || null,
      channel: form.value.channel || null,
      status: form.value.status,
      discountAmount: Number(form.value.discountAmount),
      shippingCharged: Number(form.value.shippingCharged),
      shippingPaid: Number(form.value.shippingPaid),
      platformFee: Number(form.value.platformFee),
      otherExpenses: Number(form.value.otherExpenses),
      notes: form.value.notes || null,
      items: form.value.items.map((i) => ({
        productId: i.productId,
        nameSnapshot: i.nameSnapshot,
        skuSnapshot: i.skuSnapshot,
        qty: Number(i.qty),
        salePrice: Number(i.salePrice),
        costPriceSnapshot: Number(i.costPriceSnapshot),
      })),
    }
  }

  async function load() {
    error.value = null
    try {
      products.value = await getProducts()
      if (!isNew.value) {
        const s = await getSale(id.value)
        form.value = {
          number: s.number, saleDate: s.saleDate.slice(0, 10),
          customerName: s.customerName ?? '', channel: s.channel ?? '', status: s.status,
          discountAmount: Number(s.discountAmount), shippingCharged: Number(s.shippingCharged),
          shippingPaid: Number(s.shippingPaid), platformFee: Number(s.platformFee),
          otherExpenses: Number(s.otherExpenses), notes: s.notes ?? '',
          items: s.items.map((i) => ({
            productId: i.productId, nameSnapshot: i.nameSnapshot, skuSnapshot: i.skuSnapshot,
            qty: Number(i.qty), salePrice: Number(i.salePrice), costPriceSnapshot: Number(i.costPriceSnapshot),
          })),
        }
      }
    } catch (e: any) { error.value = e?.response?.data?.message ?? e?.message }
  }

  async function save() {
    saving.value = true
    error.value = null
    try {
      const payload = toPayload()
      if (isNew.value) {
        const created = await createSale(payload)
        router.replace(`/sales/${created.id}`)
      } else {
        await updateSale(id.value, payload)
        await load()
      }
    } catch (e: any) { error.value = e?.response?.data?.message ?? 'Ошибка сохранения' }
    finally { saving.value = false }
  }

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom:16px">
      <h1 style="margin:0">{{ isNew ? 'Новая продажа' : `Продажа ${form.number}` }}</h1>
      <n-space>
        <n-button @click="router.push('/sales')">К списку</n-button>
        <n-button type="primary" :loading="saving" @click="save">Сохранить</n-button>
      </n-space>
    </n-space>

    <p v-if="error" style="color:#d03050; margin-bottom:16px">{{ error }}</p>

    <n-card style="margin-bottom:16px">
      <n-form label-placement="top">
        <n-space wrap>
          <n-form-item label="Номер" style="width:160px"><n-input v-model:value="form.number" placeholder="SAL-001" /></n-form-item>
          <n-form-item label="Дата" style="width:170px"><input v-model="form.saleDate" type="date" class="native-input" /></n-form-item>
          <n-form-item label="Статус" style="width:180px"><n-select v-model:value="form.status" :options="statusOptions" /></n-form-item>
          <n-form-item label="Канал" style="width:180px"><n-select v-model:value="form.channel" :options="channelOptions" filterable tag clearable /></n-form-item>
        </n-space>
        <n-space wrap>
          <n-form-item label="Покупатель" style="width:260px"><n-input v-model:value="form.customerName" /></n-form-item>
          <n-form-item label="Скидка, ₽" style="width:140px"><n-input-number v-model:value="form.discountAmount" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Дост. от покуп., ₽" style="width:160px"><n-input-number v-model:value="form.shippingCharged" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Дост. за свой счёт, ₽" style="width:170px"><n-input-number v-model:value="form.shippingPaid" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Комиссия, ₽" style="width:140px"><n-input-number v-model:value="form.platformFee" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Прочие расх., ₽" style="width:150px"><n-input-number v-model:value="form.otherExpenses" :min="0" style="width:100%" /></n-form-item>
        </n-space>
      </n-form>
    </n-card>

    <n-card title="Позиции продажи" style="margin-bottom:16px">
      <div v-for="(item, i) in form.items" :key="i" class="line-row">
        <div class="line-grid">
          <n-select :value="item.productId" :options="productOptions" filterable clearable placeholder="Изделие" @update:value="(v) => onProductSelect(i, v)" />
          <n-input v-model:value="item.nameSnapshot" placeholder="Название" />
          <n-input-number v-model:value="item.qty" :min="0.001" />
          <n-input-number v-model:value="item.salePrice" :min="0" />
          <n-input-number v-model:value="item.costPriceSnapshot" :min="0" />
          <div class="calc">{{ (Number(item.qty) * (Number(item.salePrice) - Number(item.costPriceSnapshot))).toFixed(2) }} ₽</div>
          <n-button tertiary @click="removeItem(i)">Удалить</n-button>
        </div>
      </div>
      <n-button style="margin-top:12px" @click="addItem">Добавить позицию</n-button>
    </n-card>

    <n-card title="Итоги">
      <div class="totals">
        <div>Сумма товаров: <b>{{ totals.subtotal.toFixed(2) }} ₽</b></div>
        <div>Себестоимость товаров: <b>{{ totals.itemsCost.toFixed(2) }} ₽</b></div>
        <div>Выручка: <b>{{ totals.totalRevenue.toFixed(2) }} ₽</b></div>
        <div>Расходы по продаже: <b>{{ totals.totalCost.toFixed(2) }} ₽</b></div>
        <div>Прибыль: <b :style="{ color: totals.profit >= 0 ? '#18a058' : '#d03050' }">{{ totals.profit.toFixed(2) }} ₽</b></div>
      </div>
    </n-card>
  </div>
</template>

<style scoped>
  .line-row { padding: 10px 0; border-bottom: 1px solid #eee; }
  .line-grid { display: grid; grid-template-columns: 1.6fr 1.4fr 90px 120px 120px 110px 100px; gap: 8px; align-items: center; }
  .calc { font-size: 13px; color: #555; }
  .totals { display: grid; gap: 8px; font-size: 15px; }
  .native-input { width: 100%; height: 34px; border: 1px solid #d9d9d9; border-radius: 3px; padding: 0 12px; font: inherit; }
</style>