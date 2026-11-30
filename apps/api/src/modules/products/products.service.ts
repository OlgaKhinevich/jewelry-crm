import { prisma } from '../../lib/prisma'
import type { SaveProductInput } from './products.schemas'

const include = {
  components: { include: { material: true } },
  template: true,
} as const

function buildSnapshot(input: {
  laborCost: number
  amortizationCost: number
  markupPct: number
  components: Array<{ qty: any; unitCostSnapshot: any; lineCostSnapshot: any; material: { id: number; name: string; sku: string; avgCost: any } }>
}) {
  const materialsCost = input.components.reduce((s, c) => s + Number(c.lineCostSnapshot), 0)
  const totalCost = materialsCost + input.laborCost + input.amortizationCost
  const recommendedPrice = totalCost * (1 + input.markupPct / 100)
  const profit = recommendedPrice - totalCost
  return {
    materialsCost,
    laborCost: input.laborCost,
    amortizationCost: input.amortizationCost,
    totalCost,
    markupPct: input.markupPct,
    recommendedPrice,
    profit,
    components: input.components.map((c) => ({
      materialId: c.material.id,
      sku: c.material.sku,
      name: c.material.name,
      qty: Number(c.qty),
      unitCost: Number(c.unitCostSnapshot),
      lineCost: Number(c.lineCostSnapshot),
    })),
  }
}

function withComputed<T extends any>(product: T) {
  const p: any = product
  const materialsCost = p.components.reduce((s: number, c: any) => s + Number(c.lineCostSnapshot), 0)
  const laborCost = Number(p.laborCost)
  const amortizationCost = Number(p.amortizationCost)
  const totalCost = materialsCost + laborCost + amortizationCost
  const recommendedPrice = totalCost * (1 + Number(p.markupPct) / 100)
  return { ...p, materialsCost, totalCost, recommendedPrice, profit: recommendedPrice - totalCost }
}

async function prepareComponents(components: SaveProductInput['components']) {
  const materialIds = [...new Set(components.map((c) => c.materialId))]
  const materials = await prisma.material.findMany({ where: { id: { in: materialIds } } })
  if (materials.length !== materialIds.length) throw new Error('Некоторые материалы не найдены')
  const map = new Map(materials.map((m) => [m.id, m]))

  return components.map((c) => {
    const material = map.get(c.materialId)!
    const unitCost = Number(material.avgCost)
    const lineCost = Number(c.qty) * unitCost
    return {
      materialId: c.materialId,
      qty: c.qty,
      unitCostSnapshot: unitCost,
      lineCostSnapshot: lineCost,
    }
  })
}

export async function listProducts() {
  const items = await prisma.product.findMany({
    where: { isArchived: false },
    include,
    orderBy: { createdAt: 'desc' },
  })
  return items.map(withComputed)
}

export async function getProductById(id: number) {
  const item = await prisma.product.findUnique({ where: { id }, include })
  return item ? withComputed(item) : null
}

export async function createProduct(input: SaveProductInput) {
  const prepared = await prepareComponents(input.components)
  const tempForSnapshot = prepared.map((c, i) => ({
    ...c,
    material: { id: input.components[i].materialId, name: '', sku: '', avgCost: c.unitCostSnapshot },
  }))
  // We'll build proper snapshot after create; simpler to compute now from prepared
  const materialsCost = prepared.reduce((s, c) => s + c.lineCostSnapshot, 0)
  const totalCost = materialsCost + Number(input.laborCost) + Number(input.amortizationCost)
  const snapshotData = JSON.stringify({
    calculatedAt: new Date().toISOString(),
    materialsCost,
    laborCost: Number(input.laborCost),
    amortizationCost: Number(input.amortizationCost),
    totalCost,
    markupPct: Number(input.markupPct),
    recommendedPrice: totalCost * (1 + Number(input.markupPct) / 100),
  })

  const created = await prisma.product.create({
    data: {
      sku: input.sku || null,
      name: input.name,
      description: input.description ?? null,
      templateId: input.templateId ?? null,
      status: input.status,
      laborCost: input.laborCost,
      amortizationCost: input.amortizationCost,
      markupPct: input.markupPct,
      salePrice: input.salePrice,
      costSnapshotTotal: totalCost,
      costSnapshotAt: new Date(),
      costSnapshotData: snapshotData,
      components: { create: prepared },
    },
    include,
  })
  return withComputed(created)
}

export async function createProductFromTemplate(templateId: number) {
  const tpl = await prisma.productTemplate.findUnique({
    where: { id: templateId },
    include: { components: { include: { material: true } } },
  })
  if (!tpl) throw new Error('Шаблон не найден')

  return createProduct({
    name: tpl.name,
    sku: null,
    description: tpl.description,
    templateId: tpl.id,
    status: 'IDEA',
    laborCost: Number(tpl.laborCost),
    amortizationCost: Number(tpl.amortizationCost),
    markupPct: Number(tpl.markupPct),
    salePrice: 0,
    components: tpl.components.map((c) => ({ materialId: c.materialId, qty: Number(c.qty) })),
  })
}

export async function updateProduct(id: number, input: SaveProductInput) {
  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) throw new Error('Изделие не найдено')

  const prepared = await prepareComponents(input.components)
  const materialsCost = prepared.reduce((s, c) => s + c.lineCostSnapshot, 0)
  const totalCost = materialsCost + Number(input.laborCost) + Number(input.amortizationCost)
  const snapshotData = JSON.stringify({
    calculatedAt: new Date().toISOString(),
    materialsCost,
    laborCost: Number(input.laborCost),
    amortizationCost: Number(input.amortizationCost),
    totalCost,
    markupPct: Number(input.markupPct),
    recommendedPrice: totalCost * (1 + Number(input.markupPct) / 100),
  })

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productComponent.deleteMany({ where: { productId: id } })
    return tx.product.update({
      where: { id },
      data: {
        sku: input.sku || null,
        name: input.name,
        description: input.description ?? null,
        templateId: input.templateId ?? null,
        status: input.status,
        laborCost: input.laborCost,
        amortizationCost: input.amortizationCost,
        markupPct: input.markupPct,
        salePrice: input.salePrice,
        costSnapshotTotal: totalCost,
        costSnapshotAt: new Date(),
        costSnapshotData: snapshotData,
        components: { create: prepared },
      },
      include,
    })
  })
  return withComputed(updated)
}

export async function archiveProduct(id: number) {
  return prisma.product.update({ where: { id }, data: { isArchived: true, status: 'ARCHIVED' } })
}