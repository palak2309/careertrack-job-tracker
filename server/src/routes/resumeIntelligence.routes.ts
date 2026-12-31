import { Router } from 'express'
import {
  analyzeResumeController,
  getResumeIntelligenceStatus,
} from '../controllers/resumeIntelligence.controller.js'
import { authenticate, requireAuthenticatedRole } from '../middleware/authenticate.js'

const resumeIntelligenceRouter = Router()

resumeIntelligenceRouter.get(
  '/status',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  getResumeIntelligenceStatus
)

resumeIntelligenceRouter.post(
  '/analyze',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  analyzeResumeController
)

export default resumeIntelligenceRouter
