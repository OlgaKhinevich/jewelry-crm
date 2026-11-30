import { FastifyInstance } from 'fastify';
import { prisma } from '../../lib/prisma';
import { createMaterialSchema, updateMaterialSchema } from './materials.schemas';

export async function materialsRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const { search } = request.query as { search?: string };

    return prisma.material.findMany({
      where: {
        isArchived: false,
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { sku: { contains: search } },
                { kind: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const parsed = updateMaterialSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.code(400).send({ errors: parsed.error.flatten() })
    }

    const material = await prisma.material.findUnique({
      where: { id: Number(id) },
    });

    if (!material) {
      return reply.code(404).send({ message: 'Material not found' });
    }

    return material;
  });

  app.post('/', async (request, reply) => {
    const parsed = createMaterialSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ errors: parsed.error.flatten() });
    }

    const material = await prisma.material.create({
      data: parsed.data,
    });

    return reply.code(201).send(material);
  });

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateMaterialSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ errors: parsed.error.flatten() });
    }

    const material = await prisma.material.update({
      where: { id: Number(id) },
      data: parsed.data,
    });

    return material;
  });

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string };

    // Мягкое удаление: архивируем, чтобы не ломать историю закупок
    return prisma.material.update({
      where: { id: Number(id) },
      data: { isArchived: true },
    });
  });
}