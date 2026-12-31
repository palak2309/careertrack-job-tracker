import express, { type Express } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import authRoutes from './routes/auth.routes.js'
import careerIntelligenceRoutes from './routes/careerIntelligence.routes.js'
import healthRoutes from './routes/health.routes.js'
import jobsRoutes from './routes/jobs.routes.js'
import resumeIntelligenceRoutes from './routes/resumeIntelligence.routes.js'
import { notFoundHandler } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'

export function createApp(): Express {
  const app = express()

  // Security headers
  app.use(helmet())

  // Restrict cross-origin requests to the configured frontend origin allowlist
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true)
          return
        }
        const normalized = origin.replace(/\/+$/, '')
        if (env.ALLOWED_ORIGINS.includes(normalized)) {
          callback(null, true)
          return
        }
        callback(null, false)
      },
      credentials: true,
    })
  )

  // Body parsing
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // API routes
  app.use('/api/health', healthRoutes)
  app.use('/api/auth', authRoutes)
  app.use('/api/career-intelligence', careerIntelligenceRoutes)
  app.use('/api/jobs', jobsRoutes)
  app.use('/api/resume-intelligence', resumeIntelligenceRoutes)

  // 404 and centralized error handling
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

const app = createApp()
export default app
