import Fastify from 'fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import fastifyStatic from '@fastify/static'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { materialsRoutes } from './modules/materials/materials.routes'
import { purchasesRoutes } from './modules/purchases/purchases.routes'
import { productTemplatesRoutes } from './modules/product-templates/product-templates.routes'
import { productsRoutes } from './modules/products/products.routes'
import { salesRoutes } from './modules/sales/sales.routes'
import { uploadsRoutes } from './modules/uploads/uploads.routes'
import { suppliersRoutes } from './modules/suppliers/suppliers.routes'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsDir = path.resolve(__dirname, '../data/uploads')
fs.mkdirSync(uploadsDir, { recursive: true })

export function buildApp() {
  const app = Fastify({ logger: true })

  app.register(cors, { origin: 'http://localhost:5173' })
  app.register(multipart)
  app.register(fastifyStatic, {
    root: uploadsDir,
    prefix: '/uploads/',
  })

  app.get('/health', async () => ({ ok: true }))

  app.register(materialsRoutes, { prefix: '/api/materials' })
  app.register(purchasesRoutes, { prefix: '/api/purchases' })
  app.register(productTemplatesRoutes, { prefix: '/api/product-templates' })
  app.register(productsRoutes, { prefix: '/api/products' })
  app.register(salesRoutes, { prefix: '/api/sales' })
  app.register(uploadsRoutes, { prefix: '/api/uploads' })
  app.register(suppliersRoutes, { prefix: '/api/suppliers' })

  return app
}