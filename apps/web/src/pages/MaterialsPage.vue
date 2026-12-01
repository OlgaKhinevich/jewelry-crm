<script setup lang="ts">
  import { computed, h, onMounted, ref } from 'vue'
  import {
    NButton, NCard, NDataTable, NForm, NFormItem, NInput, NInputNumber, NModal, NSelect, NSpace, type DataTableColumns,
  } from 'naive-ui'
  import { archiveMaterial, createMaterial, getMaterials, updateMaterial, uploadMaterialPhoto } from '../entities/material/api'
  import { colorOptions, generateMaterialSku, getCategoryOptions, getFinishOptions, getShapeOptions, materialKindOptions, unitOptions } from '../entities/material/sku'
  import type { CreateMaterialDto, Material } from '../entities/material/types'

  const apiOrigin = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/api$/, '')

  const materials = ref<Material[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const showModal = ref(false)
  const editingId = ref<number | null>(null)
  const error = ref<string | null>(null)

  const search = ref('')
  const filterKind = ref<string | null>(null)
  const filterCategory = ref<string | null>(null)
  const filterColor = ref<string | null>(null)

  const sizeValue = ref('')
  const sizeUnit = ref('мм')
  const sizeUnitOptions = ['мм', 'см', 'м'].map((v) => ({ label: v, value: v }))

   const editingAvgCost = ref<number | null>(null)

  function parseSize(size: string | null | undefined) {
    if (!size) return { value: '', unit: 'мм' }
    const m = size.trim().match(/^([\d.,]+)\s*(.*)$/)
    if (m) return { value: m[1], unit: m[2]?.trim() || 'мм' }
    return { value: size, unit: 'мм' }
  }
  function syncSizeToForm() {
    const v = sizeValue.value.trim()
    form.value.size = v ? (sizeUnit.value ? `${v} ${sizeUnit.value}` : v) : ''
  }

  function materialDisplayName(m: Material) {
    return [m.name, m.kind, m.category, m.shape, m.finish, m.size, m.color].filter(Boolean).join(' · ') || m.sku
  }

  const emptyForm = (): CreateMaterialDto => ({
    sku: '', name: '', kind: '', category: '', shape: '', finish: '', color: '', size: '',
    unit: 'шт', notes: '', photoUrl: '',
    resourceQty: null,
  })
  const form = ref<CreateMaterialDto>(emptyForm())

  const categoryOptions = computed(() => getCategoryOptions(form.value.kind))
  const shapeOptions = computed(() => getShapeOptions(form.value.kind, form.value.category))
  const finishOptions = computed(() => getFinishOptions(form.value.kind, form.value.category))

  function onKindChange(val: string | null) {
    form.value.category = ''
    form.value.shape = ''
    form.value.finish = ''
  }

  function onCategoryChange() {
    const allowed = shapeOptions.value.map((o) => o.value)
    if (form.value.shape && !allowed.includes(form.value.shape)) form.value.shape = ''
    const allowedFinish = finishOptions.value.map((o) => o.value)
    if (form.value.finish && !allowedFinish.includes(form.value.finish)) form.value.finish = ''
  }

  function openCreate() {
    editingId.value = null
    editingAvgCost.value = null
    form.value = emptyForm()
    sizeValue.value = ''; sizeUnit.value = 'мм'
    showModal.value = true
  }

  function openEdit(row: Material) {
    editingId.value = row.id
    editingAvgCost.value = Number(row.avgCost) || null
    form.value = {
      sku: row.sku, name: row.name ?? '', kind: row.kind ?? '', category: row.category ?? '',
      shape: row.shape ?? '', color: row.color ?? '', size: row.size ?? '', unit: row.unit,
      finish: row.finish ?? '',
      notes: row.notes ?? '', photoUrl: row.photoUrl ?? '',
    }
    const s = parseSize(row.size)
    sizeValue.value = s.value; sizeUnit.value = s.unit
    showModal.value = true
  }

  function onGenerateSku() { syncSizeToForm(); form.value.sku = generateMaterialSku(form.value) }

  async function onPhotoChange(e: Event) {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    try { form.value.photoUrl = await uploadMaterialPhoto(file) }
    catch (err: any) { error.value = err?.response?.data?.message ?? 'Ошибка загрузки фото' }
    finally { input.value = '' }
  }

  async function loadMaterials() {
    loading.value = true; error.value = null
    try { materials.value = await getMaterials() }
    catch (e: any) { error.value = e?.response?.data?.message ?? e?.message ?? 'Ошибка загрузки' }
    finally { loading.value = false }
  }

  async function submit() {
    syncSizeToForm()
    saving.value = true; error.value = null
    const payload: CreateMaterialDto = {
      ...form.value,
      name: form.value.name || null,
      category: form.value.category || null,
      kind: form.value.kind || null,
      shape: form.value.shape || null,
      finish: form.value.finish || null,
      color: form.value.color || null,
      size: form.value.size || null,
      notes: form.value.notes || null,
      photoUrl: form.value.photoUrl || null,
      resourceQty: form.value.resourceQty || null,
    }

    try {
      if (editingId.value) await updateMaterial(editingId.value, payload)
      else await createMaterial(payload)
      showModal.value = false
      await loadMaterials()
    } catch (e: any) { error.value = e?.response?.data?.message ?? 'Ошибка сохранения' }
    finally { saving.value = false }
  }

  async function handleArchive(row: Material) {
    if (!confirm(`Архивировать материал "${row.name || row.sku}"?`)) return
    try { await archiveMaterial(row.id); await loadMaterials() }
    catch (e: any) { error.value = e?.response?.data?.message ?? 'Ошибка архивации' }
  }

  const filterKindOptions = computed(() =>
    [...new Set(materials.value.map((m) => m.kind).filter(Boolean))].map((v) => ({ label: v!, value: v! })))
  const filterCategoryOptions = computed(() =>
    [...new Set(materials.value.map((m) => m.category).filter(Boolean))].map((v) => ({ label: v!, value: v! })))
  const filterColorOptions = computed(() =>
    [...new Set(materials.value.map((m) => m.color).filter(Boolean))].map((v) => ({ label: v!, value: v! })))

  const filteredMaterials = computed(() => {
    const q = search.value.trim().toLowerCase()
    return materials.value.filter((m) => {
      if (q) {
        const hay = [m.sku, m.name, m.kind, m.category, m.shape, m.color, m.size].filter(Boolean).join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (filterKind.value && m.kind !== filterKind.value) return false
      if (filterCategory.value && m.category !== filterCategory.value) return false
      if (filterColor.value && m.color !== filterColor.value) return false
      return true
    })
  })

  function resetFilters() { search.value = ''; filterKind.value = null; filterCategory.value = null; filterColor.value = null }

  const columns: DataTableColumns<Material> = [
    { title: 'Фото', key: 'photoUrl', width: 72, render: (r) => r.photoUrl ? h('img', { src: `${apiOrigin}${r.photoUrl}`, style: 'width:40px;height:40px;object-fit:cover;border-radius:6px;' }) : '' },
    { title: 'SKU', key: 'sku', width: 320, sorter: (a,b) => a.sku.localeCompare(b.sku) },
    {
      title: 'Название',
      key: 'name',
      minWidth: 250,
      sorter: (a, b) => materialDisplayName(a).localeCompare(materialDisplayName(b)),
      render: (r) => materialDisplayName(r),
    },
    { title: 'Цвет', key: 'color', width: 120, sorter: (a,b) => (a.color||'').localeCompare(b.color||'') },
    { title: 'Размер', key: 'size', width: 90 },
    { title: 'Ед.', key: 'unit', width: 70 },
    { title: 'Остаток', key: 'stockQty', width: 120, sorter: (a,b) => Number(a.stockQty) - Number(b.stockQty), render: (r) => String(r.stockQty) },
    { title: 'Средняя цена', key: 'avgCost', width: 120, sorter: (a,b) => Number(a.avgCost) - Number(b.avgCost), render: (r) => `${Number(r.avgCost).toFixed(2)} ₽` },
    { title: 'Действия', key: 'actions', width: 180, render: (r) => h(NSpace, { size: 'small' }, () => [
      h(NButton, { size: 'small', onClick: () => openEdit(r) }, () => 'Изменить'),
      h(NButton, { size: 'small', tertiary: true, onClick: () => handleArchive(r) }, () => 'Архив'),
    ]) },
  ]

  onMounted(loadMaterials)
</script>

<template>
  <div>
    <n-space justify="space-between" align="center" style="margin-bottom: 16px">
      <h1 style="margin: 0">Материалы</h1>
      <n-button type="primary" @click="openCreate">Добавить материал</n-button>
    </n-space>

    <n-card style="margin-bottom: 16px">
      <n-space wrap>
        <n-input v-model:value="search" placeholder="Поиск: название, SKU, цвет..." style="width: 260px" clearable />
        <n-select v-model:value="filterKind" :options="filterKindOptions" clearable placeholder="Тип" style="width: 180px" />
        <n-select v-model:value="filterCategory" :options="filterCategoryOptions" clearable placeholder="Категория" style="width: 180px" />
        <n-select v-model:value="filterColor" :options="filterColorOptions" clearable placeholder="Цвет" style="width: 160px" />
        <n-button @click="resetFilters">Сбросить</n-button>
      </n-space>
    </n-card>

    <p v-if="error" style="color: #d03050; margin-bottom: 16px">{{ error }}</p>

    <n-card>
      <n-data-table :columns="columns" :data="filteredMaterials" :loading="loading" :bordered="false" :scroll-x="1500" />
    </n-card>

    <n-modal v-model:show="showModal" preset="card" :title="editingId ? 'Редактировать материал' : 'Новый материал'" style="width: 760px">
      <n-form label-placement="top">
        <n-form-item label="Артикул (SKU)">
          <div style="display: flex; gap: 8px; width: 100%;">
            <n-input v-model:value="form.sku" placeholder="RSH-KRIM-..." style="flex: 1" />
            <n-button @click="onGenerateSku">Сгенерировать</n-button>
          </div>
        </n-form-item>

        <n-form-item label="Название / бренд (необязательно)">
          <n-input v-model:value="form.name" placeholder="Flexy, Toho или оставьте пустым" />
        </n-form-item>

        <n-form-item label="Фото">
          <div style="display: flex; gap: 12px; align-items: center; width: 100%;">
            <img v-if="form.photoUrl" :src="`${apiOrigin}${form.photoUrl}`" style="width:80px;height:80px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;" />
            <input type="file" accept="image/*" @change="onPhotoChange" />
            <n-button v-if="form.photoUrl" size="small" tertiary @click="form.photoUrl = ''">Убрать</n-button>
          </div>
        </n-form-item>

        <n-form-item label="Тип">
          <n-select
            v-model:value="form.kind"
            :options="materialKindOptions"
            filterable
            tag
            placeholder="Выберите тип"
            @update:value="onKindChange"
          />
        </n-form-item>

        <n-form-item label="Категория">
          <n-select
            v-model:value="form.category"
            :options="categoryOptions"
            filterable
            tag
            clearable
            :disabled="!form.kind"
            :placeholder="form.kind ? 'Выберите категорию' : 'Сначала выберите тип'"
            @update:value="onCategoryChange"
          />
        </n-form-item>

        <n-form-item v-if="shapeOptions.length" label="Форма / подтип">
          <n-select v-model:value="form.shape" :options="shapeOptions" filterable tag clearable placeholder="Выберите форму" />
        </n-form-item>

        <n-form-item v-if="finishOptions.length" label="Отделка / декор">
          <n-select
            v-model:value="form.finish"
            :options="finishOptions"
            filterable
            tag
            clearable
            placeholder="Выберите отделку"
          />
        </n-form-item>

        <n-form-item label="Цвет">
          <n-select v-model:value="form.color" :options="colorOptions" filterable tag clearable />
        </n-form-item>

        <n-form-item label="Единица учёта остатка">
          <n-select v-model:value="form.unit" :options="unitOptions" filterable tag clearable />
        </n-form-item>

        <n-form-item label="Хватает на (изделий)">
          <div style="width: 100%">
            <n-input-number
              v-model:value="form.resourceQty"
              :min="1"
              clearable
              placeholder="напр. 500 — для инструментов и расходников"
              style="width: 100%"
            />
            <div
              v-if="form.resourceQty && editingAvgCost"
              style="font-size: 12px; opacity: 0.7; margin-top: 4px"
            >
              ≈ {{ (editingAvgCost / form.resourceQty).toFixed(2) }} ₽ на изделие
              (средняя цена {{ editingAvgCost.toFixed(2) }} ₽)
            </div>
          </div>
        </n-form-item>

        <n-form-item label="Размер / характеристика">
          <n-space style="width: 100%" :wrap="false">
            <n-input v-model:value="sizeValue" placeholder="0.45" style="flex: 1" />
            <n-select v-model:value="sizeUnit" :options="sizeUnitOptions" style="width: 120px" />
          </n-space>
        </n-form-item>

        <n-form-item label="Примечание">
          <n-input v-model:value="form.notes" type="textarea" />
        </n-form-item>
      </n-form>

      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false">Отмена</n-button>
          <n-button type="primary" :loading="saving" @click="submit">Сохранить</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>