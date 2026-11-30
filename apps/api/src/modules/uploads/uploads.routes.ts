import { FastifyInstance } from 'fastify'
import fs from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsDir = path.resolve(__dirname, '../../../data/uploads/materials')

export async function uploadsRoutes(app: FastifyInstance) {
  app.post('/', async (request, reply) => {
    const file = await request.file()
    if (!file) return reply.code(400).send({ message: 'Файл не загружен' })

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowed.includes(file.mimetype)) {
      return reply.code(400).send({ message: 'Поддерживаются только JPG, PNG, WebP, GIF' })
    }

    fs.mkdirSync(uploadsDir, { recursive: true })

    const ext = path.extname(file.filename) || '.jpg'
    const filename = `${Date.now()}-${randomUUID()}${ext}`
    const filepath = path.join(uploadsDir, filename)

    const buffer = await file.toBuffer()
    fs.writeFileSync(filepath, buffer)

    return { url: `/uploads/materials/${filename}` }
  })
}