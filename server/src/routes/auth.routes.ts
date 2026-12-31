import { Router } from 'express'
import { getCurrentUser } from '../controllers/auth.controller.js'
import { authenticate, requireAuthenticatedRole } from '../middleware/authenticate.js'
import linkedinRoutes from './linkedin.routes.js'

const authRouter = Router()

authRouter.get('/me', authenticate, requireAuthenticatedRole('authenticated'), getCurrentUser)
authRouter.use('/linkedin', linkedinRoutes)

export default authRouter
