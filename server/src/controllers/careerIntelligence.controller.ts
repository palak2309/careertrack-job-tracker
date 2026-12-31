import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../middleware/errorHandler.js'
import {
  careerIntelligenceRequestSchema,
  checkCareerAiRateLimit,
  GeminiCareerIntelligenceProvider,
  getCareerIntelligenceProviderStatus,
} from '../services/careerIntelligenceProvider.js'

export function getCareerIntelligenceStatusController(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    ...getCareerIntelligenceProviderStatus(),
  })
}

export async function generateCareerIntelligenceController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.auth?.user.id
    if (!userId) {
      throw new AppError('Authentication required.', 401)
    }

    const parsed = careerIntelligenceRequestSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || 'Invalid request payload.', 400)
    }

    const provider = new GeminiCareerIntelligenceProvider()
    if (!provider.isConfigured()) {
      throw new AppError(
        'External AI provider is not configured. Live AI coaching will be enabled in the final integration stage.',
        503
      )
    }

    checkCareerAiRateLimit(userId)
    const result = await provider.generate(parsed.data)

    res.status(200).json({
      success: true,
      ...result,
    })
  } catch (err) {
    next(err)
  }
}
