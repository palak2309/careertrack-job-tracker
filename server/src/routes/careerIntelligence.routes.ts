import { Router } from 'express'
import {
  generateCareerIntelligenceController,
  getCareerIntelligenceStatusController,
} from '../controllers/careerIntelligence.controller.js'
import { authenticate, requireAuthenticatedRole } from '../middleware/authenticate.js'

const careerIntelligenceRouter = Router()

careerIntelligenceRouter.get(
  '/status',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  getCareerIntelligenceStatusController
)

careerIntelligenceRouter.post(
  '/generate',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  generateCareerIntelligenceController
)

export default careerIntelligenceRouter
