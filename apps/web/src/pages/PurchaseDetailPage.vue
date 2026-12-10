<script setup lang="ts">
  import { computed, h, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    NAlert, NButton, NCard, NForm, NFormItem, NInput, NInputNumber, NSelect, NSpace, NTag, useMessage,
  } from 'naive-ui'
  import { getMaterials } from '../entities/material/api'
  import type { Material } from '../entities/material/types'
  import {
    createPurchase,
    deletePurchase,
    fetchSuppliers,
    getPurchase,
    receivePurchase,
    updatePurchase,
    updatePurchaseSupplier,
    type SupplierOption,
  } from '../entities/purchase/api'
  import type { SavePurchaseDto } from '../entities/purchase/types'

  type EditableLine = { materialId: number | null; qty: number; lineTotal: number }

  const apiOrigin = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/api$/, '')

  const route = useRoute()
  const router = useRouter()
  const message = useMessage()
  const isNew = computed(() => route.path.endsWith('/new'))
  const id = computed(() => Number(route.params.id))
  const loading = ref(false)
  const saving = ref(false)
  const receiving = ref(false)
  const error = ref<string | null>(null)
  const status = ref<string>('DRAFT')
  const materials = ref<Material[]>([])

  // принятая закупка только для чтения (кроме поставщика)
  const isLocked = computed(() => status.value === 'RECEIVED')

  const suppliers = ref<SupplierOption[]>([])
  const supplierValue = ref<number | string | null>(null)
  const supplierSaving = ref(false)

  const supplierSelectOptions = computed(() =>
    suppliers.value.map((s) => ({ label: s.name, value: s.id })),
  )

  const form = ref({
    number: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    deliveryTotal: 0,
    comment: '',
    lines: [] as EditableLine[],
  })

  function materialLabel(m: Material) {
    return [m.name, m.kind, m.category, m.shape, m.finish, m.size, m.color].filter(Boolean).join(' · ') || m.sku
  }

  const materialMap = computed(() => new Map(materials.value.map((m) => [m.id, m])))

  const materialOptions = computed(() =>
    materials.value.map((m) => ({
      label: materialLabel(m),
      value: m.id,
      photoUrl: m.photoUrl ?? null,
    })),
  )

  // опции для конкретной строки: уже выбранные в других строках материалы исключаются
  function materialOptionsFor(index: number) {
    const used = new Set(
      form.value.lines
        .filter((_, i) => i !== index)
        .map((l) => l.materialId)
        .filter((v): v is number => v != null),
    )
    return materialOptions.value.filter((o) => !used.has(o.value))
  }

  // миниатюра в выпадающем списке и в выбранном значении
  function renderMaterialLabel(option: any) {
    const src = option.photoUrl ? `${apiOrigin}${option.photoUrl}` : ''
    return h('div', { style: 'display:flex;align-items:center;gap:8px;min-width:0' }, [
      src
        ? h('img', {
            src,
            style: 'width:26px;height:26px;object-fit:cover;border-radius:4px;flex:none',
          })
        : h('div', {
            style: 'width:26px;height:26px;border-radius:4px;background:#f3f4f6;flex:none',
          }),
      h('span', { style: 'white-space:normal;line-height:1.3' }, option.label),
    ])
  }

  function materialOf(materialId: number | null) {
    return materialId ? materialMap.value.get(materialId) : undefined
  }

  function materialName(materialId: number | null) {
    const m = materialOf(materialId)
    return m ? materialLabel(m) : '—'
  }

  function materialPhoto(materialId: number | null) {
    const m = materialOf(materialId)
    return m?.photoUrl ? `${apiOrigin}${m.photoUrl}` : ''
  }

  function getUnit(materialId: number | null) {
    if (!materialId) return 'ед.'
    return materialMap.value.get(materialId)?.unit || 'ед.'
  }

  function addLine() {
    form.value.lines.push({ materialId: null, qty: 1, lineTotal: 0 })
  }

  function removeLine(index: number) {
    form.value.lines.splice(index, 1)
  }

  const previewLines = computed(() => {
    const lines = form.value.lines.map((l) => {
      const qty = Number(l.qty || 0)
      const lineSubtotal = Number(l.lineTotal || 0)
      const unitPrice = qty > 0 ? lineSubtotal / qty : 0
      return { ...l, qty, lineSubtotal, unitPrice }
    })
    const subtotal = lines.reduce((s, l) => s + l.lineSubtotal, 0)
    const delivery = Number(form.value.deliveryTotal || 0)
    let allocated = 0
    return lines.map((l, i) => {
      const isLast = i === lines.length - 1
      const deliveryShare = subtotal > 0
        ? (isLast ? delivery - allocated : Math.round((delivery * l.lineSubtotal / subtotal) * 100) / 100)
        : 0
      allocated += deliveryShare
      const landedTotal = l.lineSubtotal + deliveryShare
      const landedUnitCost = l.qty > 0 ? landedTotal / l.qty : 0
      return { ...l, deliveryShare, landedTotal, landedUnitCost }
    })
  })

  const totals = computed(() => {
    const subtotal = previewLines.value.reduce((s, l) => s + l.lineSubtotal, 0)
    const delivery = Number(form.value.deliveryTotal || 0)
    return { subtotal, delivery, total: subtotal + delivery }
  })

  function supplierPayload() {
    const v = supplierValue.value
    if (typeof v === 'number') return { supplierId: v, supplierName: null }
    const name = v?.trim()
    return { supplierId: null, supplierName: name ? name : null }
  }

  function toPayload(): SavePurchaseDto {
    return {
      number: form.value.number,
      purchaseDate: new Date(form.value.purchaseDate).toISOString(),
      deliveryTotal: Number(form.value.deliveryTotal),
      comment: form.value.comment || null,
      ...supplierPayload(),
      lines: form.value.lines
        .filter((l) => l.materialId)
        .map((l) => ({
          materialId: l.materialId as number,
          qty: Number(l.qty),
          lineTotal: Number(l.lineTotal),
        })),
    }
  }

  async function loadSuppliers() {
    try {
      suppliers.value = await fetchSuppliers()
    } catch {
    }
  }

  async function onSupplierChange(value: number | string | null) {
    if (isNew.value || !id.value) return

    supplierSaving.value = true
    try {
      const payload =
        typeof value === 'number'
          ? { supplierId: value, supplierName: null }
          : { supplierId: null, supplierName: value?.trim() || null }

      const updated = await updatePurchaseSupplier(id.value, payload)
      supplierValue.value = updated.supplierId ?? updated.supplier?.id ?? updated.supplier?.name ?? null
      if (updated.supplier && !suppliers.value.some((s) => s.id === updated.supplierId)) {
        await loadSuppliers()
      }
      message.success('Поставщик сохранён')
    } catch (e: any) {
      message.error(e?.response?.data?.message ?? 'Не удалось сохранить поставщика')
    } finally {
      supplierSaving.value = false
    }
  }

  async function load() {
    loading.value = true
    error.value = null
    try {
      materials.value = await getMaterials()
      await loadSuppliers()

      if (!isNew.value) {
        const purchase = await getPurchase(id.value)
        status.value = purchase.status
        supplierValue.value =
          purchase.supplierId ?? purchase.supplier?.id ?? purchase.supplier?.name ?? null
        form.value = {
          number: purchase.number,
          purchaseDate: purchase.purchaseDate.slice(0, 10),
          deliveryTotal: Number(purchase.deliveryTotal),
          comment: purchase.comment ?? '',
          lines: purchase.lines.map((l) => ({
            materialId: l.materialId,
            qty: Number(l.qty),
            lineTotal: Number(l.lineSubtotal),
          })),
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
        const created = await createPurchase(payload)
        router.replace(`/purchases/${created.id}`)
      } else {
        await updatePurchase(id.value, payload)
        await load()
      }
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? 'Ошибка сохранения'
    } finally {
      saving.value = false
    }
  }

  async function receive() {
    if (!confirm('Принять закупку на склад? После этого редактирование будет запрещено.')) return
    receiving.value = true
    error.value = null
    try {
      await save()
      await receivePurchase(id.value)
      await load()
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? 'Ошибка приёмки'
    } finally {
      receiving.value = false
    }
  }

  async function remove() {
    if (!confirm(`Удалить закупку ${form.value.number}?`)) return
    try {
      await deletePurchase(id.value)
      router.push('/purchases')
    } catch (e: any) {
      error.value = e?.response?.data?.message ?? 'Ошибка удаления'
    }
  }

  onMounted(load)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <n-space align="center">
        <h1 style="margin: 0">{{ isNew ? 'Новая закупка' : `Закупка ${form.number}` }}</h1>
        <n-tag v-if="!isNew" :bordered="false" :type="isLocked ? 'success' : 'warning'">
          {{ status }}
        </n-tag>
      </n-space>
      <n-space>
        <n-button @click="router.push('/purchases')">К списку</n-button>
        <n-button v-if="!isNew && !isLocked" tertiary type="error" @click="remove">Удалить</n-button>
        <n-button type="primary" :loading="saving" :disabled="isLocked" @click="save">Сохранить</n-button>
        <n-button v-if="!isNew" type="success" :loading="receiving" :disabled="isLocked" @click="receive">
          Принять на склад
        </n-button>
      </n-space>
    </n-space>

    <p v-if="error" style="color: #d03050; margin-bottom: 16px">{{ error }}</p>

    <n-alert v-if="isLocked" type="success" :bordered="false" style="margin-bottom: 16px">
      Закупка принята на склад — позиции только для просмотра. Изменить можно только поставщика
      и дату/комментарий шапки через повторное сохранение (недоступно).
    </n-alert>

    <n-card style="margin-bottom: 16px">
      <n-form label-placement="top">
        <n-space wrap>
          <n-form-item label="Номер закупки" style="width: 200px">
            <n-input v-model:value="form.number" :readonly="isLocked" placeholder="PUR-001" />
          </n-form-item>
          <n-form-item label="Дата" style="width: 170px">
            <input
              v-model="form.purchaseDate"
              type="date"
              class="native-input"
              :disabled="isLocked"
            />
          </n-form-item>
          <n-form-item label="Поставщик" style="width: 260px">
            <n-select
              v-model:value="supplierValue"
              :options="supplierSelectOptions"
              :loading="supplierSaving"
              filterable
              tag
              clearable
              placeholder="Выберите или введите нового"
              @update:value="onSupplierChange"
            />
          </n-form-item>
          <n-form-item label="Стоимость доставки, ₽" style="width: 200px">
            <n-input-number
              v-model:value="form.deliveryTotal"
              :min="0"
              :disabled="isLocked"
              style="width: 100%"
            />
          </n-form-item>
        </n-space>
        <n-form-item label="Комментарий">
          <n-input
            v-model:value="form.comment"
            type="textarea"
            :readonly="isLocked"
            placeholder="Магазин, ссылка, примечание"
          />
        </n-form-item>
        <div v-if="!isNew && !isLocked" style="font-size: 12px; opacity: 0.65">
          Поставщик сохраняется сразу при выборе — это работает и у принятой закупки.
        </div>
      </n-form>
    </n-card>

    <n-card title="Позиции закупки">
      <div class="line-header line-grid">
        <div>Материал</div>
        <div>Количество</div>
        <div>Сумма за позицию, ₽</div>
        <div>Цена за ед.</div>
        <div>Доля дост., ₽</div>
        <div>Себест. за ед.</div>
        <div></div>
      </div>

      <div v-for="(line, index) in form.lines" :key="index" class="line-row">
        <div class="line-grid">
          <!-- материал: заблокировано — текст с миниатюрой -->
          <div v-if="isLocked" class="cell-material">
            <span class="pos-no">{{ index + 1 }}.</span>
            <img v-if="materialPhoto(line.materialId)" :src="materialPhoto(line.materialId)" class="thumb" />
            <span>{{ materialName(line.materialId) }}</span>
          </div>
          <!-- материал: выбор -->
          <div v-else class="cell-material">
            <span class="pos-no">{{ index + 1 }}.</span>
            <n-select
              v-model:value="line.materialId"
              :options="materialOptionsFor(index)"
              :render-label="renderMaterialLabel"
              filterable
              placeholder="Выберите материал"
              style="flex: 1; min-width: 0"
            />
          </div>

          <!-- количество -->
          <div v-if="isLocked" class="calc">
            {{ line.qty }} {{ getUnit(line.materialId) }}
          </div>
          <div v-else class="input-with-unit">
            <n-input-number v-model:value="line.qty" :min="0.001" style="width: 100%" />
            <span class="unit">{{ getUnit(line.materialId) }}</span>
          </div>

          <!-- сумма за позицию -->
          <div v-if="isLocked" class="calc">
            {{ Number(line.lineTotal).toFixed(2) }} ₽
          </div>
          <div v-else class="input-with-unit">
            <n-input-number v-model:value="line.lineTotal" :min="0" style="width: 100%" />
            <span class="unit">₽</span>
          </div>

          <div class="calc">{{ previewLines[index]?.unitPrice.toFixed(2) }} ₽/{{ getUnit(line.materialId) }}</div>
          <div class="calc">{{ previewLines[index]?.deliveryShare.toFixed(2) }}</div>
          <div class="calc">
            {{ previewLines[index]?.landedUnitCost.toFixed(2) }} ₽/{{ getUnit(line.materialId) }}
          </div>

          <n-button v-if="!isLocked" tertiary @click="removeLine(index)">Удалить</n-button>
          <div v-else></div>
        </div>
      </div>

      <n-space v-if="!isLocked" style="margin-top: 12px">
        <n-button @click="addLine">Добавить позицию</n-button>
      </n-space>

      <p v-if="!form.lines.length" style="color: #6b7280; font-size: 13px; margin-top: 12px">
        Позиций пока нет — нажмите «Добавить позицию».
      </p>

      <div class="totals">
        <div>Сумма товаров: <b>{{ totals.subtotal.toFixed(2) }} ₽</b></div>
        <div>Доставка: <b>{{ totals.delivery.toFixed(2) }} ₽</b></div>
        <div>Итого: <b>{{ totals.total.toFixed(2) }} ₽</b></div>
      </div>
    </n-card>
  </div>
</template>

<style scoped>
  .line-header {
    font-size: 12px;
    color: #6b7280;
    font-weight: 600;
    padding: 8px 0;
    border-bottom: 1px solid #e5e7eb;
  }
  .line-row {
    padding: 10px 0;
    border-bottom: 1px solid #eee;
  }
  .line-grid {
    display: grid;
    grid-template-columns: 2.2fr 140px 160px 130px 110px 150px 100px;
    gap: 8px;
    align-items: center;
  }
  .cell-material {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .pos-no {
    font-size: 12px;
    color: #9ca3af;
    min-width: 18px;
    flex: none;
  }
  .thumb {
    width: 28px;
    height: 28px;
    object-fit: cover;
    border-radius: 4px;
    flex: none;
  }
  .input-with-unit {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .unit {
    font-size: 12px;
    color: #6b7280;
    white-space: nowrap;
    min-width: 34px;
  }
  .calc {
    font-size: 13px;
    color: #374151;
  }
  .totals {
    margin-top: 16px;
    display: flex;
    gap: 24px;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .native-input {
    width: 100%;
    height: 34px;
    border: 1px solid #d9d9d9;
    border-radius: 3px;
    padding: 0 12px;
    font: inherit;
  }
  .native-input:disabled {
    background: #f5f5f5;
    color: #9ca3af;
  }
</style>