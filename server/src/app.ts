import express, { type Express } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import healthRoutes from './routes/health.routes.js'
import { notFoundHandler } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'

export function createApp(): Express {
  const app = express()

  // Security headers
  app.use(helmet())

  // Restrict cross-origin requests to the configured frontend origin
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  )

  // Body parsing
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // API routes
  app.use('/api/health', healthRoutes)

  // 404 and centralized error handling
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

const app = createApp()
export default app
