import type { Request, Response, NextFunction } from 'express'
import { supabase } from '../config/supabase.js'
import { AppError } from './errorHandler.js'
import '../types/auth.js'

const BEARER_PREFIX = /^Bearer\s+(.+)$/i

/**
 * Verifies the incoming Supabase access JWT via Supabase Auth (`getUser`)
 * and binds the verified user identity and scoped token onto `req.auth`.
 *
 * Security notes:
 * - Never merely decodes JWT payloads without signature/server verification.
 * - Never trusts user IDs supplied in request bodies, query params, or `user_metadata`.
 * - Never logs raw JWT strings or includes token material in error responses.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader) {
      throw new AppError('Authentication required. Missing Authorization header.', 401)
    }

    const match = authHeader.trim().match(BEARER_PREFIX)
    const token = match?.[1]?.trim()

    if (!token) {
      throw new AppError('Authentication required. Authorization header must use Bearer scheme.', 401)
    }

    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      const errorMessage = error?.message?.toLowerCase() ?? ''
      const isExpired = errorMessage.includes('expired')
      throw new AppError(
        isExpired ? 'Authentication session has expired. Please sign in again.' : 'Invalid or unauthorized access token.',
        401
      )
    }

    req.auth = {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        role: data.user.role ?? null,
        emailConfirmedAt: data.user.email_confirmed_at ?? null,
      },
      accessToken: token,
    }

    next()
  } catch (err) {
    if (err instanceof AppError) {
      next(err)
      return
    }
    next(new AppError('Unable to verify authentication token.', 401))
  }
}

/**
 * Enforces an authenticated role check returning 403 Forbidden when an
 * authenticated user does not satisfy a required Supabase Auth role.
 */
export function requireAuthenticatedRole(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth?.user) {
      next(new AppError('Authentication required.', 401))
      return
    }

    const userRole = req.auth.user.role ?? ''
    if (!allowedRoles.includes(userRole)) {
      next(new AppError('You do not have permission to access this resource.', 403))
      return
    }

    next()
  }
}
