import { Router } from 'express'
import {
  getJobSourcesController,
  searchJobSourceController,
} from '../controllers/jobs.controller.js'
import { authenticate, requireAuthenticatedRole } from '../middleware/authenticate.js'

const jobsRouter = Router()

jobsRouter.get(
  '/sources',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  getJobSourcesController
)

jobsRouter.post(
  '/sources/:sourceKey/search',
  authenticate,
  requireAuthenticatedRole('authenticated'),
  searchJobSourceController
)

export default jobsRouter
