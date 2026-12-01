import { FastifyInstance } from 'fastify'
import { prisma } from '../../lib/prisma'
import { savePurchaseSchema } from './purchases.schemas'
import {
  createPurchase,
  getPurchaseById,
  receivePurchase,
  updatePurchase,
} from './purchases.service'


async function resolveSupplierId(
  supplierId?: number | null,
  supplierName?: string | null,
): Promise<number | null> {
  if (supplierId) return supplierId
  const name = supplierName?.trim()
  if (!name) return null
  const existing = await prisma.supplierStore.findFirst({ where: { name } })
  if (existing) return existing.id
  const created = await prisma.supplierStore.create({ data: { name } })
  return created.id
}

export async function purchasesRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const { includeArchived } = request.query as { includeArchived?: string }

    return prisma.purchase.findMany({
      where: includeArchived === 'true' ? {} : { isArchived: false },
      orderBy: { purchaseDate: 'desc' },
      include: {
        supplier: true,
        lines: { include: { material: true } },
      },
    })
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const purchase = await getPurchaseById(Number(id))
    if (!purchase) return reply.code(404).send({ message: 'Закупка не найдена' })
    return purchase
  })

  app.post('/', async (request, reply) => {
    const parsed = savePurchaseSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })

    const { supplierId, supplierName, ...rest } = parsed.data
    const resolvedSupplierId = await resolveSupplierId(supplierId, supplierName)

    try {
      const purchase = await createPurchase(rest)
      if (resolvedSupplierId) {
        const saved = await prisma.purchase.update({
          where: { id: purchase.id },
          data: { supplierId: resolvedSupplierId },
          include: { supplier: true, lines: { include: { material: true } } },
        })
        return reply.code(201).send(saved)
      }
      return reply.code(201).send(purchase)
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = savePurchaseSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })

    const { supplierId, supplierName, ...rest } = parsed.data
    const hasSupplierChange = supplierId !== undefined || supplierName !== undefined
    const resolvedSupplierId = hasSupplierChange
      ? await resolveSupplierId(supplierId, supplierName)
      : undefined

    try {
      const updated = await updatePurchase(Number(id), rest)
      if (hasSupplierChange) {
        const saved = await prisma.purchase.update({
          where: { id: Number(id) },
          data: { supplierId: resolvedSupplierId ?? null },
          include: { supplier: true, lines: { include: { material: true } } },
        })
        return saved
      }
      return updated
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.patch('/:id/supplier', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = (request.body ?? {}) as {
      supplierId?: number | null
      supplierName?: string | null
    }

    const purchase = await prisma.purchase.findUnique({
      where: { id: Number(id) },
    })
    if (!purchase) {
      return reply.code(404).send({ message: 'Закупка не найдена' })
    }

    const supplierId = await resolveSupplierId(body.supplierId, body.supplierName)

    return prisma.purchase.update({
      where: { id: Number(id) },
      data: { supplierId },
      include: { supplier: true, lines: { include: { material: true } } },
    })
  })

  app.post('/:id/receive', async (request, reply) => {
    const { id } = request.params as { id: string }
    try {
      return await receivePurchase(Number(id))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.patch('/:id/archive', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = (request.body ?? {}) as { isArchived?: boolean }
    const isArchived = body.isArchived ?? true

    const purchase = await prisma.purchase.findUnique({
      where: { id: Number(id) },
    })
    if (!purchase) {
      return reply.code(404).send({ message: 'Закупка не найдена' })
    }

    return prisma.purchase.update({
      where: { id: Number(id) },
      data: { isArchived },
    })
  })

  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    const purchase = await prisma.purchase.findUnique({
      where: { id: Number(id) },
    })
    if (!purchase) {
      return reply.code(404).send({ message: 'Закупка не найдена' })
    }

    if (purchase.status === 'RECEIVED') {
      return reply.code(409).send({
        message:
          'Полученную закупку нельзя удалить: она уже повлияла на остатки и среднюю стоимость. Используйте архивацию.',
      })
    }

    await prisma.$transaction([
      prisma.purchaseLine.deleteMany({ where: { purchaseId: purchase.id } }),
      prisma.purchase.delete({ where: { id: purchase.id } }),
    ])

    return { ok: true }
  })
}