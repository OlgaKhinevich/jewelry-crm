import { FastifyInstance } from 'fastify'
import { prisma } from '../../lib/prisma'
import { savePurchaseSchema } from './purchases.schemas'
import {
  createPurchase,
  getPurchaseById,
  receivePurchase,
  updatePurchase,
} from './purchases.service'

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
    try {
      return reply.code(201).send(await createPurchase(parsed.data))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = savePurchaseSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return await updatePurchase(Number(id), parsed.data)
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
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