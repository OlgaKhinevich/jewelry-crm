import { FastifyInstance } from 'fastify'
import { saveProductTemplateSchema } from './product-templates.schemas'
import {
  archiveProductTemplate,
  createProductTemplate,
  getProductTemplateById,
  listProductTemplates,
  updateProductTemplate,
} from './product-templates.service'

export async function productTemplatesRoutes(app: FastifyInstance) {
  app.get('/', async () => listProductTemplates())

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const item = await getProductTemplateById(Number(id))
    if (!item) return reply.code(404).send({ message: 'Шаблон не найден' })
    return item
  })

  app.post('/', async (request, reply) => {
    const parsed = saveProductTemplateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return reply.code(201).send(await createProductTemplate(parsed.data))
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = saveProductTemplateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ errors: parsed.error.flatten() })
    try {
      return await updateProductTemplate(Number(id), parsed.data)
    } catch (e: any) {
      return reply.code(400).send({ message: e.message })
    }
  })

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string }
    return archiveProductTemplate(Number(id))
  })
}