<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    NButton, NCard, NForm, NFormItem, NInput, NInputNumber, NSelect, NSpace,
  } from 'naive-ui'
  import { fetchAutoCost, getMaterials } from '../entities/material/api'
  import type { AutoCostItem, Material } from '../entities/material/types'
  import {
    createProductTemplate,
    getProductTemplate,
    updateProductTemplate,
  } from '../entities/product-template/api'
  import type { SaveProductTemplateDto } from '../entities/product-template/types'
  import { createProductFromTemplate } from '../entities/product/api'

  type EditableComponent = { materialId: number | null; qty: number }

  const route = useRoute()
  const router = useRouter()
  const isNew = computed(() => route.path.endsWith('/new'))
  const id = computed(() => Number(route.params.id))

  const materials = ref<Material[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const error = ref<string | null>(null)

  const form = ref({
    sku: '',
    name: '',
    description: '',
    laborCost: 0,
    amortizationCost: 0,
    markupPct: 100,
    components: [] as EditableComponent[],
  })

  const materialOptions = computed(() =>
    materials.value.map((m) => ({
      label: `${[m.name, m.kind, m.category, m.shape, m.finish, m.size, m.color].filter(Boolean).join(' · ')} (${Number(m.avgCost).toFixed(2)} ₽/${m.unit})`,
      value: m.id,
    })),
  )

  const materialMap = computed(() => new Map(materials.value.map((m) => [m.id, m])))

  function addComponent() {
    form.value.components.push({ materialId: null, qty: 1 })
  }

  function removeComponent(index: number) {
    form.value.components.splice(index, 1)
  }

  const previewComponents = computed(() =>
    form.value.components.map((c) => {
      const material = c.materialId ? materialMap.value.get(c.materialId) : undefined
      const unitCost = material ? Number(material.avgCost) : 0
      const lineCost = Number(c.qty || 0) * unitCost
      return { ...c, material, unitCost, lineCost }
    }),
  )

  const totals = computed(() => {
    const materialsCost = previewComponents.value.reduce((s, c) => s + c.lineCost, 0)
    const laborCost = Number(form.value.laborCost || 0)
    const amortizationCost = Number(form.value.amortizationCost || 0)
    const totalCost = materialsCost + laborCost + amortizationCost
    const markupPct = Number(form.value.markupPct || 0)
    const recommendedPrice = totalCost * (1 + markupPct / 100)
    const profit = recommendedPrice - totalCost
    return { materialsCost, laborCost, amortizationCost, totalCost, markupPct, recommendedPrice, profit }
  })

  function toPayload(): SaveProductTemplateDto {
    return {
      sku: form.value.sku || null,
      name: form.value.name,
      description: form.value.description || null,
      laborCost: Number(form.value.laborCost),
      amortizationCost: Number(form.value.amortizationCost),
      markupPct: Number(form.value.markupPct),
      components: form.value.components
        .filter((c) => c.materialId)
        .map((c) => ({ materialId: c.materialId as number, qty: Number(c.qty) })),
    }
  }

  async function load() {
    loading.value = true
    error.value = null
    try {
      materials.value = await getMaterials()
      if (!isNew.value) {
        const tpl = await getProductTemplate(id.value)
        form.value = {
          sku: tpl.sku ?? '',
          name: tpl.name,
          description: tpl.description ?? '',
          laborCost: Number(tpl.laborCost),
          amortizationCost: Number(tpl.amortizationCost),
          markupPct: Number(tpl.markupPct),
          components: tpl.components.map((c) => ({ materialId: c.materialId, qty: Number(c.qty) })),
        }
      }
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? e?.message ?? 'Ошибка загрузки'
    } finally {
      loading.value = false
    }
  }

  async function save() {
    saving.value = true
    error.value = null
    try {
      const payload = toPayload()
      if (isNew.value) {
        const created = await createProductTemplate(payload)
        router.replace(`/product-templates/${created.id}`)
      } else {
        await updateProductTemplate(id.value, payload)
        await load()
      }
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? 'Ошибка сохранения'
    } finally {
      saving.value = false
    }
  }

  async function createFromTemplate() {
    if (isNew.value) return
    try {
      const product = await createProductFromTemplate(id.value)
      router.push(`/products/${product.id}`)
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? 'Ошибка создания изделия'
    }
  }

  const autoCost = ref<{ items: AutoCostItem[]; total: number }>({ items: [], total: 0 })
  onMounted(async () => {
    autoCost.value = await fetchAutoCost()
  })

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <h1 style="margin: 0">{{ isNew ? 'Новый шаблон' : form.name || 'Шаблон' }}</h1>
      <n-space>
        <n-button @click="router.push('/product-templates')">К списку</n-button>
        <n-button type="primary" :loading="saving" @click="save">Сохранить</n-button>
        <n-button v-if="!isNew" @click="createFromTemplate">Создать изделие из шаблона</n-button>
      </n-space>
    </n-space>

    <p v-if="error" style="color: #d03050; margin-bottom: 16px">{{ error }}</p>

    <n-card style="margin-bottom: 16px">
      <n-form label-placement="top">
        <n-space wrap>
          <n-form-item label="Название" style="width: 320px">
            <n-input v-model:value="form.name" placeholder="Браслет из агата" />
          </n-form-item>
          <n-form-item label="SKU" style="width: 220px">
            <n-input v-model:value="form.sku" placeholder="TPL-001" />
          </n-form-item>
        </n-space>
        <n-form-item label="Описание">
          <n-input v-model:value="form.description" type="textarea" />
        </n-form-item>
        <n-space wrap>
          <n-form-item label="Стоимость работы, ₽" style="width: 200px">
            <n-input-number v-model:value="form.laborCost" :min="0" style="width: 100%" />
          </n-form-item>
          <n-form-item>
            <n-alert type="info" :bordered="false" style="margin-bottom: 12px">
              Амортизация инструментов и расходников (авто):
              <b>{{ autoCost.total.toFixed(2) }} ₽/изделие</b>
              <div style="font-size: 12px; opacity: 0.75">
                <span v-for="i in autoCost.items" :key="i.id">
                  {{ i.name }} — {{ i.perProduct.toFixed(2) }} ₽<br />
                </span>
              </div>
            </n-alert>
          </n-form-item>
          <n-form-item label="Наценка, %" style="width: 160px">
            <n-input-number v-model:value="form.markupPct" :min="0" style="width: 100%" />
          </n-form-item>
        </n-space>
      </n-form>
    </n-card>

    <n-card title="Состав изделия (BOM)" style="margin-bottom: 16px">
      <div v-for="(c, index) in form.components" :key="index" class="line-row">
        <div class="line-grid">
          <n-select v-model:value="c.materialId" :options="materialOptions" filterable placeholder="Материал" />
          <n-input-number v-model:value="c.qty" :min="0.001" placeholder="Кол-во" />
          <div class="calc">{{ previewComponents[index]?.unitCost.toFixed(2) }} ₽/ед</div>
          <div class="calc">{{ previewComponents[index]?.lineCost.toFixed(2) }} ₽</div>
          <n-button tertiary @click="removeComponent(index)">Удалить</n-button>
        </div>
      </div>
      <n-button style="margin-top: 12px" @click="addComponent">Добавить материал</n-button>
    </n-card>

    <n-card title="Расчёт себестоимости">
      <div class="totals">
        <div>Материалы: <b>{{ totals.materialsCost.toFixed(2) }} ₽</b></div>
        <div>Работа: <b>{{ totals.laborCost.toFixed(2) }} ₽</b></div>
        <div>Амортизация: <b>{{ totals.amortizationCost.toFixed(2) }} ₽</b></div>
        <div>Себестоимость: <b>{{ totals.totalCost.toFixed(2) }} ₽</b></div>
        <div>Рекоменд. цена: <b>{{ totals.recommendedPrice.toFixed(2) }} ₽</b></div>
        <div>Прибыль: <b>{{ totals.profit.toFixed(2) }} ₽</b></div>
      </div>
    </n-card>
  </div>
</template>

<style scoped>
  .line-row { padding: 10px 0; border-bottom: 1px solid #eee; }
  .line-grid {
    display: grid;
    grid-template-columns: 2fr 140px 120px 120px 110px;
    gap: 8px;
    align-items: center;
  }
  .calc { font-size: 13px; color: #555; }
  .totals { display: grid; gap: 8px; font-size: 15px; }
</style>