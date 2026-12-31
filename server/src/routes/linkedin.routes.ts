import { Router } from 'express'
import {
  getLinkedInImportPreview,
  getLinkedInStatus,
  linkedInOAuthCallback,
  startLinkedInOAuth,
} from '../controllers/linkedin.controller.js'
import { authenticate, requireAuthenticatedRole } from '../middleware/authenticate.js'

const linkedinRouter = Router()

linkedinRouter.get(
  '/status',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  getLinkedInStatus
)

linkedinRouter.post(
  '/start',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  startLinkedInOAuth
)

linkedinRouter.get('/callback', linkedInOAuthCallback)

linkedinRouter.get(
  '/preview/:code',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  getLinkedInImportPreview
)

export default linkedinRouter
