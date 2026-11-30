import { prisma } from '../../lib/prisma'
import type { SaveSaleInput } from './sales.schemas'

const include = { items: { include: { product: true } } } as const

function calculate(input: SaveSaleInput) {
  const items = input.items.map((item) => {
    const qty = Number(item.qty)
    const salePrice = Number(item.salePrice)
    const costPriceSnapshot = Number(item.costPriceSnapshot)
    const lineRevenue = qty * salePrice
    const lineCost = qty * costPriceSnapshot
    return {
      productId: item.productId ?? null,
      nameSnapshot: item.nameSnapshot,
      skuSnapshot: item.skuSnapshot ?? null,
      qty,
      salePrice,
      costPriceSnapshot,
      lineRevenue,
      lineCost,
      lineProfit: lineRevenue - lineCost,
    }
  })

  const subtotal = items.reduce((s, i) => s + i.lineRevenue, 0)
  const itemsCost = items.reduce((s, i) => s + i.lineCost, 0)
  const totalRevenue = subtotal - Number(input.discountAmount) + Number(input.shippingCharged)
  const totalCost =
    itemsCost + Number(input.shippingPaid) + Number(input.platformFee) + Number(input.otherExpenses)

  return { items, totalRevenue, totalCost, profit: totalRevenue - totalCost }
}

async function markProductsSold(tx: any, items: Array<{ productId: number | null }>, status: string) {
  if (!['PAID', 'COMPLETED'].includes(status)) return
  const productIds = items.map((i) => i.productId).filter((id): id is number => !!id)
  if (!productIds.length) return
  await tx.product.updateMany({
    where: { id: { in: productIds }, status: { in: ['IDEA', 'IN_PROGRESS', 'READY'] } },
    data: { status: 'SOLD' },
  })
}

export async function listSales() {
  return prisma.sale.findMany({
    include,
    orderBy: [{ saleDate: 'desc' }, { id: 'desc' }],
  })
}

export async function getSaleById(id: number) {
  return prisma.sale.findUnique({ where: { id }, include })
}

export async function createSale(input: SaveSaleInput) {
  const calc = calculate(input)

  return prisma.$transaction(async (tx) => {
    const sale = await tx.sale.create({
      data: {
        number: input.number,
        saleDate: new Date(input.saleDate),
        customerName: input.customerName ?? null,
        channel: input.channel ?? null,
        status: input.status,
        discountAmount: input.discountAmount,
        shippingCharged: input.shippingCharged,
        shippingPaid: input.shippingPaid,
        platformFee: input.platformFee,
        otherExpenses: input.otherExpenses,
        totalRevenue: calc.totalRevenue,
        totalCost: calc.totalCost,
        profit: calc.profit,
        notes: input.notes ?? null,
        items: { create: calc.items },
      },
      include,
    })
    await markProductsSold(tx, calc.items, input.status)
    return sale
  })
}

export async function updateSale(id: number, input: SaveSaleInput) {
  const existing = await prisma.sale.findUnique({ where: { id } })
  if (!existing) throw new Error('Продажа не найдена')

  const calc = calculate(input)

  return prisma.$transaction(async (tx) => {
    await tx.saleItem.deleteMany({ where: { saleId: id } })
    const sale = await tx.sale.update({
      where: { id },
      data: {
        number: input.number,
        saleDate: new Date(input.saleDate),
        customerName: input.customerName ?? null,
        channel: input.channel ?? null,
        status: input.status,
        discountAmount: input.discountAmount,
        shippingCharged: input.shippingCharged,
        shippingPaid: input.shippingPaid,
        platformFee: input.platformFee,
        otherExpenses: input.otherExpenses,
        totalRevenue: calc.totalRevenue,
        totalCost: calc.totalCost,
        profit: calc.profit,
        notes: input.notes ?? null,
        items: { create: calc.items },
      },
      include,
    })
    await markProductsSold(tx, calc.items, input.status)
    return sale
  })
}