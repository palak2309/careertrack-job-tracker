import { Router, type Request, type Response } from 'express'
import { env } from '../config/env.js'

const healthRouter = Router()

healthRouter.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'careertrack-server',
    environment: env.NODE_ENV,
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
  })
})

export default healthRouter
