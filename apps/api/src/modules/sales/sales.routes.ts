import { FastifyInstance } from 'fastify'
import { saveSaleSchema } from './sales.schemas'
import { createSale, getSaleById, listSales, updateSale } from './sales.service'

export async function salesRoutes(app: FastifyInstance) {
  app.get('/', async () => listSales())

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const sale = await getSaleById(Number(id))
    if (!sale) return reply.code(404).send({ message: 'Продажа не найдена' })
    return sale
  })

  app.post('/', async (request, reply) => {
    const parsed = saveSaleSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return reply.code(201).send(await createSale(parsed.data))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = saveSaleSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return await updateSale(Number(id), parsed.data)
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })
}