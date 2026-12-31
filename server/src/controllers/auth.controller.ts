import type { Request, Response, NextFunction } from 'express'
import { createUserSupabaseClient } from '../config/supabase.js'
import { AppError } from '../middleware/errorHandler.js'

/**
 * Returns the authenticated user's verified identity along with their RLS-scoped
 * `public.profiles` record. User identity comes strictly from `req.auth.user`.
 */
export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      throw new AppError('Authentication required.', 401)
    }

    const { user, accessToken } = req.auth
    const userClient = createUserSupabaseClient(accessToken)

    const { data: profile, error } = await userClient
      .from('profiles')
      .select('id, email, full_name, avatar_url, timezone, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      throw new AppError('Unable to load user profile for the authenticated session.', 500)
    }

    if (!profile) {
      throw new AppError('Authenticated user profile record was not found.', 403)
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          emailConfirmedAt: user.emailConfirmedAt,
        },
        profile,
      },
    })
  } catch (err) {
    next(err)
  }
}
