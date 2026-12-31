import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { AppError } from '../middleware/errorHandler.js'
import { getAiProviderStatus } from '../services/aiProvider.js'
import { analyzeUserResume } from '../services/resumeIntelligence.service.js'

const analyzeRequestSchema = z.object({
  resumeId: z.string().uuid('A valid resumeId UUID is required.'),
  consentGranted: z.boolean(),
})

export function getResumeIntelligenceStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    ...getAiProviderStatus(),
  })
}

export async function analyzeResumeController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.auth?.user.id
    const accessToken = req.auth?.accessToken
    if (!userId || !accessToken) {
      throw new AppError('Authentication required.', 401)
    }

    const parsed = analyzeRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Invalid resume analysis request payload.',
        400
      )
    }

    const analysis = await analyzeUserResume({
      accessToken,
      userId,
      resumeId: parsed.data.resumeId,
      consentGranted: parsed.data.consentGranted,
    })

    res.status(200).json({
      success: true,
      ...analysis,
    })
  } catch (err) {
    next(err)
  }
}
