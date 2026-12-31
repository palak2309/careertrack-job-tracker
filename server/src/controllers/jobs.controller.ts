import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { AppError } from '../middleware/errorHandler.js'
import {
  getJobSourceProvider,
  listJobSourceStatuses,
} from '../services/jobSources/jobSourceAdapters.js'

const searchBodySchema = z.object({
  keywords: z.string().trim().max(200).optional(),
  location: z.string().trim().max(120).optional(),
  workMode: z.enum(['Remote', 'Hybrid', 'Onsite']).optional(),
  employmentType: z
    .enum(['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export function getJobSourcesController(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    sources: listJobSourceStatuses(),
  })
}

export async function searchJobSourceController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sourceKey = typeof req.params.sourceKey === 'string' ? req.params.sourceKey : ''
    const provider = getJobSourceProvider(sourceKey)

    if (!provider) {
      throw new AppError(`Unknown job source "${sourceKey}".`, 404)
    }

    const parsed = searchBodySchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || 'Invalid search query.', 400)
    }

    const result = await provider.search(parsed.data)
    res.status(200).json({
      success: true,
      source: provider.getStatus(),
      ...result,
    })
  } catch (err) {
    next(err)
  }
}
