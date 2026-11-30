import { prisma } from '../../lib/prisma'
import type { SaveProductTemplateInput } from './product-templates.schemas'

const include = {
  components: { include: { material: true } },
} as const

function withCalculatedCost<T extends {
  laborCost: any
  amortizationCost: any
  markupPct: any
  components: Array<{ qty: any; material: { avgCost: any } }>
}>(template: T) {
  const materialsCost = template.components.reduce((sum, c) => {
    return sum + Number(c.qty) * Number(c.material.avgCost)
  }, 0)
  const laborCost = Number(template.laborCost)
  const amortizationCost = Number(template.amortizationCost)
  const markupPct = Number(template.markupPct)
  const totalCost = materialsCost + laborCost + amortizationCost
  const recommendedPrice = totalCost * (1 + markupPct / 100)
  const profit = recommendedPrice - totalCost

  return {
    ...template,
    materialsCost,
    totalCost,
    recommendedPrice,
    profit,
  }
}

export async function listProductTemplates() {
  const items = await prisma.productTemplate.findMany({
    where: { isArchived: false },
    include,
    orderBy: { createdAt: 'desc' },
  })
  return items.map(withCalculatedCost)
}

export async function getProductTemplateById(id: number) {
  const item = await prisma.productTemplate.findUnique({ where: { id }, include })
  return item ? withCalculatedCost(item) : null
}

export async function createProductTemplate(input: SaveProductTemplateInput) {
  const materialIds = [...new Set(input.components.map((c) => c.materialId))]
  if (materialIds.length) {
    const materials = await prisma.material.findMany({ where: { id: { in: materialIds } } })
    if (materials.length !== materialIds.length) throw new Error('Некоторые материалы не найдены')
  }

  const created = await prisma.productTemplate.create({
    data: {
      sku: input.sku || null,
      name: input.name,
      description: input.description ?? null,
      laborCost: input.laborCost,
      amortizationCost: input.amortizationCost,
      markupPct: input.markupPct,
      components: {
        create: input.components.map((c) => ({ materialId: c.materialId, qty: c.qty })),
      },
    },
    include,
  })

  return withCalculatedCost(created)
}

export async function updateProductTemplate(id: number, input: SaveProductTemplateInput) {
  const existing = await prisma.productTemplate.findUnique({ where: { id } })
  if (!existing) throw new Error('Шаблон не найден')

  const materialIds = [...new Set(input.components.map((c) => c.materialId))]
  if (materialIds.length) {
    const materials = await prisma.material.findMany({ where: { id: { in: materialIds } } })
    if (materials.length !== materialIds.length) throw new Error('Некоторые материалы не найдены')
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productTemplateComponent.deleteMany({ where: { templateId: id } })
    return tx.productTemplate.update({
      where: { id },
      data: {
        sku: input.sku || null,
        name: input.name,
        description: input.description ?? null,
        laborCost: input.laborCost,
        amortizationCost: input.amortizationCost,
        markupPct: input.markupPct,
        components: {
          create: input.components.map((c) => ({ materialId: c.materialId, qty: c.qty })),
        },
      },
      include,
    })
  })

  return withCalculatedCost(updated)
}

export async function archiveProductTemplate(id: number) {
  return prisma.productTemplate.update({ where: { id }, data: { isArchived: true } })
}