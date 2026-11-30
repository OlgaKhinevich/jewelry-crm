import { FastifyInstance } from 'fastify'
import { saveProductSchema } from './products.schemas'
import {
  archiveProduct,
  createProduct,
  createProductFromTemplate,
  getProductById,
  listProducts,
  updateProduct,
} from './products.service'

export async function productsRoutes(app: FastifyInstance) {
  app.get('/', async () => listProducts())

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const item = await getProductById(Number(id))
    if (!item) return reply.code(404).send({ message: 'Изделие не найдено' })
    return item
  })

  app.post('/', async (request, reply) => {
    const parsed = saveProductSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return reply.code(201).send(await createProduct(parsed.data))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.post('/from-template/:templateId', async (request, reply) => {
    const { templateId } = request.params as { templateId: string }
    try {
      return reply.code(201).send(await createProductFromTemplate(Number(templateId)))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = saveProductSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return await updateProduct(Number(id), parsed.data)
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string }
    return archiveProduct(Number(id))
  })
}