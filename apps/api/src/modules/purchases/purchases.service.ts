import Decimal from 'decimal.js'
import { prisma } from '../../lib/prisma'
import { calculatePurchase } from './purchases.calculations'
import type { SavePurchaseInput } from './purchases.schemas'

async function prepareLines(input: SavePurchaseInput) {
  const materialIds = [...new Set(input.lines.map((l) => l.materialId))]
  const materials = await prisma.material.findMany({
    where: { id: { in: materialIds } },
  })
  const map = new Map(materials.map((m) => [m.id, m]))

  for (const line of input.lines) {
    if (!map.has(line.materialId)) {
      throw new Error(`Материал с id=${line.materialId} не найден`)
    }
  }

  const calc = calculatePurchase(input.lines, input.deliveryTotal)

  return {
    ...calc,
    lines: calc.lines.map((line) => {
      const material = map.get(line.materialId)!
      return {
        itemType: 'MATERIAL' as const,
        materialId: line.materialId,
        nameSnapshot: material.name || [material.kind, material.category, material.shape, material.finish, material.size, material.color].filter(Boolean).join(' ') || material.sku,
        qty: line.qty,
        unit: material.unit,
        unitPrice: line.unitPrice,
        lineSubtotal: line.lineSubtotal,
        deliveryShare: line.deliveryShare,
        landedTotal: line.landedTotal,
        landedUnitCost: line.landedUnitCost,
      }
    }),
  }
}

export async function listPurchases() {
  return prisma.purchase.findMany({
    include: { supplier: true, lines: true },
    orderBy: [{ purchaseDate: 'desc' }, { id: 'desc' }],
  })
}

export async function getPurchaseById(id: number) {
  return prisma.purchase.findUnique({
    where: { id },
    include: { supplier: true, lines: { include: { material: true } } },
  })
}

export async function createPurchase(input: SavePurchaseInput) {
  const prepared = await prepareLines(input)

  return prisma.purchase.create({
    data: {
      number: input.number,
      supplierId: input.supplierId ?? null,
      purchaseDate: new Date(input.purchaseDate),
      deliveryTotal: input.deliveryTotal,
      subtotal: prepared.subtotal,
      total: prepared.total,
      comment: input.comment ?? null,
      lines: { create: prepared.lines },
    },
    include: { supplier: true, lines: { include: { material: true } } },
  })
}

export async function updatePurchase(id: number, input: SavePurchaseInput) {
  const existing = await prisma.purchase.findUnique({ where: { id } })
  if (!existing) throw new Error('Закупка не найдена')
  if (existing.status === 'RECEIVED') {
    throw new Error('Принятую закупку нельзя редактировать')
  }

  const prepared = await prepareLines(input)

  return prisma.$transaction(async (tx) => {
    await tx.purchaseLine.deleteMany({ where: { purchaseId: id } })

    return tx.purchase.update({
      where: { id },
      data: {
        number: input.number,
        supplierId: input.supplierId ?? null,
        purchaseDate: new Date(input.purchaseDate),
        deliveryTotal: input.deliveryTotal,
        subtotal: prepared.subtotal,
        total: prepared.total,
        comment: input.comment ?? null,
        lines: { create: prepared.lines },
      },
      include: { supplier: true, lines: { include: { material: true } } },
    })
  })
}

export async function receivePurchase(id: number) {
  return prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id },
      include: { lines: true },
    })

    if (!purchase) throw new Error('Закупка не найдена')
    if (purchase.status === 'RECEIVED') throw new Error('Закупка уже принята')
    if (purchase.lines.length === 0) throw new Error('В закупке нет строк')

    for (const line of purchase.lines) {
      if (line.itemType !== 'MATERIAL' || !line.materialId) continue

      const material = await tx.material.findUniqueOrThrow({
        where: { id: line.materialId },
      })

      const oldQty = new Decimal(material.stockQty.toString())
      const oldAvg = new Decimal(material.avgCost.toString())
      const newQty = new Decimal(line.qty.toString())
      const newCost = new Decimal(line.landedUnitCost.toString())
      const totalQty = oldQty.plus(newQty)

      const nextAvg = totalQty.gt(0)
        ? oldQty.mul(oldAvg).plus(newQty.mul(newCost)).div(totalQty).toDecimalPlaces(4)
        : new Decimal(0)

      await tx.material.update({
        where: { id: material.id },
        data: {
          stockQty: totalQty.toNumber(),
          avgCost: nextAvg.toNumber(),
        },
      })

      await tx.inventoryMovement.create({
        data: {
          itemType: 'MATERIAL',
          materialId: material.id,
          type: 'PURCHASE_IN',
          qty: newQty.toNumber(),
          unitCost: newCost.toNumber(),
          totalCost: new Decimal(line.landedTotal.toString()).toNumber(),
          sourceType: 'purchase',
          sourceId: purchase.id,
          note: `Закупка ${purchase.number}`,
        },
      })
    }

    return tx.purchase.update({
      where: { id },
      data: { status: 'RECEIVED' },
      include: { supplier: true, lines: { include: { material: true } } },
    })
  })
}

export async function deletePurchase(id: number) {
  const existing = await prisma.purchase.findUnique({ where: { id } })
  if (!existing) throw new Error('Закупка не найдена')
  if (existing.status === 'RECEIVED') {
    throw new Error('Нельзя удалить принятую закупку: она уже повлияла на остатки и себестоимость')
  }
  return prisma.purchase.delete({ where: { id } })
}