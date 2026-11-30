<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { NButton, NCard, NForm, NFormItem, NInput, NInputNumber, NSelect, NSpace, NTag } from 'naive-ui'
  import { getMaterials } from '../entities/material/api'
  import type { Material } from '../entities/material/types'
  import { createProduct, getProduct, updateProduct } from '../entities/product/api'
  import type { ProductStatus, SaveProductDto } from '../entities/product/types'

  type EditableComponent = { materialId: number | null; qty: number }

  const route = useRoute()
  const router = useRouter()
  const isNew = computed(() => route.path.endsWith('/new'))
  const id = computed(() => Number(route.params.id))

  const materials = ref<Material[]>([])
  const saving = ref(false)
  const error = ref<string | null>(null)
  const snapshotAt = ref<string | null>(null)

  const statusOptions = [
    { label: 'Идея', value: 'IDEA' },
    { label: 'В работе', value: 'IN_PROGRESS' },
    { label: 'Готово', value: 'READY' },
    { label: 'Продано', value: 'SOLD' },
    { label: 'Архив', value: 'ARCHIVED' },
  ]

  const form = ref({
    sku: '', name: '', description: '', templateId: null as number | null,
    status: 'IDEA' as ProductStatus,
    laborCost: 0, amortizationCost: 0, markupPct: 100, salePrice: 0,
    components: [] as EditableComponent[],
  })

  const materialOptions = computed(() =>
    materials.value.map((m) => ({
      label: `${[m.name, m.kind, m.category, m.shape, m.finish, m.size, m.color].filter(Boolean).join(' · ')} (${Number(m.avgCost).toFixed(2)} ₽/${m.unit})`,
      value: m.id,
    })),
  )
  const materialMap = computed(() => new Map(materials.value.map((m) => [m.id, m])))

  function addComponent() { form.value.components.push({ materialId: null, qty: 1 }) }
  function removeComponent(i: number) { form.value.components.splice(i, 1) }

  const preview = computed(() => form.value.components.map((c) => {
    const m = c.materialId ? materialMap.value.get(c.materialId) : undefined
    const unitCost = m ? Number(m.avgCost) : 0
    const lineCost = Number(c.qty || 0) * unitCost
    return { unitCost, lineCost }
  }))

  const totals = computed(() => {
    const materialsCost = preview.value.reduce((s, c) => s + c.lineCost, 0)
    const laborCost = Number(form.value.laborCost || 0)
    const amortizationCost = Number(form.value.amortizationCost || 0)
    const totalCost = materialsCost + laborCost + amortizationCost
    const recommendedPrice = totalCost * (1 + Number(form.value.markupPct || 0) / 100)
    const salePrice = Number(form.value.salePrice || 0)
    const actualProfit = salePrice - totalCost
    return { materialsCost, totalCost, recommendedPrice, actualProfit }
  })

  function toPayload(): SaveProductDto {
    return {
      sku: form.value.sku || null,
      name: form.value.name,
      description: form.value.description || null,
      templateId: form.value.templateId,
      status: form.value.status,
      laborCost: Number(form.value.laborCost),
      amortizationCost: Number(form.value.amortizationCost),
      markupPct: Number(form.value.markupPct),
      salePrice: Number(form.value.salePrice),
      components: form.value.components.filter((c) => c.materialId).map((c) => ({ materialId: c.materialId as number, qty: Number(c.qty) })),
    }
  }

  async function load() {
    error.value = null
    try {
      materials.value = await getMaterials()
      if (!isNew.value) {
        const p = await getProduct(id.value)
        snapshotAt.value = p.costSnapshotAt
        form.value = {
          sku: p.sku ?? '', name: p.name, description: p.description ?? '',
          templateId: p.templateId, status: p.status,
          laborCost: Number(p.laborCost), amortizationCost: Number(p.amortizationCost),
          markupPct: Number(p.markupPct), salePrice: Number(p.salePrice),
          components: p.components.map((c) => ({ materialId: c.materialId, qty: Number(c.qty) })),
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
        const created = await createProduct(payload)
        router.replace(`/products/${created.id}`)
      } else {
        await updateProduct(id.value, payload)
        await load()
      }
    } catch (e: any) { error.value = e?.response?.data?.message ?? 'Ошибка сохранения' }
    finally { saving.value = false }
  }

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <n-space align="center">
        <h1 style="margin: 0">{{ isNew ? 'Новое изделие' : form.name }}</h1>
        <n-tag v-if="snapshotAt" :bordered="false">Снимок: {{ new Date(snapshotAt).toLocaleString('ru-RU') }}</n-tag>
      </n-space>
      <n-space>
        <n-button @click="router.push('/products')">К списку</n-button>
        <n-button type="primary" :loading="saving" @click="save">Сохранить</n-button>
      </n-space>
    </n-space>

    <p v-if="error" style="color:#d03050; margin-bottom:16px">{{ error }}</p>

    <n-card style="margin-bottom:16px">
      <n-form label-placement="top">
        <n-space wrap>
          <n-form-item label="Название" style="width:320px"><n-input v-model:value="form.name" /></n-form-item>
          <n-form-item label="SKU" style="width:200px"><n-input v-model:value="form.sku" /></n-form-item>
          <n-form-item label="Статус" style="width:180px"><n-select v-model:value="form.status" :options="statusOptions" /></n-form-item>
        </n-space>
        <n-space wrap>
          <n-form-item label="Работа, ₽" style="width:170px"><n-input-number v-model:value="form.laborCost" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Амортизация, ₽" style="width:170px"><n-input-number v-model:value="form.amortizationCost" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Наценка, %" style="width:150px"><n-input-number v-model:value="form.markupPct" :min="0" style="width:100%" /></n-form-item>
          <n-form-item label="Цена продажи, ₽" style="width:180px"><n-input-number v-model:value="form.salePrice" :min="0" style="width:100%" /></n-form-item>
        </n-space>
      </n-form>
    </n-card>

    <n-card title="Состав" style="margin-bottom:16px">
      <div v-for="(c, i) in form.components" :key="i" class="line-row">
        <div class="line-grid">
          <n-select v-model:value="c.materialId" :options="materialOptions" filterable placeholder="Материал" />
          <n-input-number v-model:value="c.qty" :min="0.001" />
          <div class="calc">{{ preview[i]?.unitCost.toFixed(2) }} ₽/ед</div>
          <div class="calc">{{ preview[i]?.lineCost.toFixed(2) }} ₽</div>
          <n-button tertiary @click="removeComponent(i)">Удалить</n-button>
        </div>
      </div>
      <n-button style="margin-top:12px" @click="addComponent">Добавить материал</n-button>
    </n-card>

    <n-card title="Себестоимость и прибыль">
      <div class="totals">
        <div>Материалы: <b>{{ totals.materialsCost.toFixed(2) }} ₽</b></div>
        <div>Себестоимость: <b>{{ totals.totalCost.toFixed(2) }} ₽</b></div>
        <div>Рекоменд. цена: <b>{{ totals.recommendedPrice.toFixed(2) }} ₽</b></div>
        <div>Цена продажи: <b>{{ Number(form.salePrice || 0).toFixed(2) }} ₽</b></div>
        <div>Факт. прибыль: <b>{{ totals.actualProfit.toFixed(2) }} ₽</b></div>
      </div>
    </n-card>
  </div>
</template>

<style scoped>
  .line-row { padding: 10px 0; border-bottom: 1px solid #eee; }
  .line-grid { display: grid; grid-template-columns: 2fr 140px 120px 120px 110px; gap: 8px; align-items: center; }
  .calc { font-size: 13px; color: #555; }
  .totals { display: grid; gap: 8px; font-size: 15px; }
</style>