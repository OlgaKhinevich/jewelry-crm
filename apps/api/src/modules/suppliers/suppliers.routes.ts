import { FastifyInstance } from 'fastify'
import { prisma } from '../../lib/prisma'

export async function suppliersRoutes(app: FastifyInstance) {
  app.get('/', async () => {
    return prisma.supplierStore.findMany({ orderBy: { name: 'asc' } })
  })

  app.post('/', async (request, reply) => {
    const body = (request.body ?? {}) as { name?: string }
    const name = body.name?.trim()
    if (!name) return reply.code(400).send({ message: 'Укажите название поставщика' })

    const existing = await prisma.supplierStore.findFirst({ where: { name } })
    if (existing) return existing

    return reply.code(201).send(await prisma.supplierStore.create({ data: { name } }))
  })
}