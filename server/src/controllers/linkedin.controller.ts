import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../middleware/errorHandler.js'
import {
  consumeLinkedInImportPreview,
  createLinkedInAuthorizationUrl,
  getLinkedInConfigSummary,
  handleLinkedInCallback,
} from '../services/linkedinOAuth.service.js'

export function getLinkedInStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    ...getLinkedInConfigSummary(),
  })
}

export async function startLinkedInOAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.auth?.user.id
    if (!userId) {
      throw new AppError('Authentication required.', 401)
    }

    const summary = getLinkedInConfigSummary()
    if (!summary.configured) {
      res.status(503).json({
        success: false,
        configured: false,
        message:
          'LinkedIn OpenID Connect is not configured on the server. Set LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, and LINKEDIN_REDIRECT_URI in server/.env.',
        missingEnvVars: summary.missingEnvVars,
      })
      return
    }

    const authorizationUrl = await createLinkedInAuthorizationUrl(userId)
    res.status(200).json({
      success: true,
      authorizationUrl,
    })
  } catch (err) {
    next(err)
  }
}

export async function linkedInOAuthCallback(req: Request, res: Response): Promise<void> {
  const errorParam = typeof req.query.error === 'string' ? req.query.error : ''
  const errorDesc =
    typeof req.query.error_description === 'string' ? req.query.error_description : ''
  const code = typeof req.query.code === 'string' ? req.query.code : undefined
  const state = typeof req.query.state === 'string' ? req.query.state : undefined

  const redirectBase = `${env.CLIENT_URL.replace(/\/$/, '')}/profile`

  if (errorParam) {
    const cancelled =
      errorParam === 'user_cancelled_login' ||
      errorParam === 'user_cancelled_authorize' ||
      errorParam === 'access_denied'
    const target = new URL(redirectBase)
    target.searchParams.set('linkedin_status', cancelled ? 'cancelled' : 'error')
    target.searchParams.set(
      'linkedin_message',
      errorDesc || (cancelled ? 'LinkedIn authorization was cancelled.' : 'LinkedIn OAuth failed.')
    )
    res.redirect(target.toString())
    return
  }

  try {
    const previewCode = await handleLinkedInCallback({ code, state })
    const target = new URL(redirectBase)
    target.searchParams.set('linkedin_preview', previewCode)
    res.redirect(target.toString())
  } catch (err) {
    const target = new URL(redirectBase)
    target.searchParams.set('linkedin_status', 'error')
    target.searchParams.set(
      'linkedin_message',
      err instanceof Error ? err.message : 'Unable to verify LinkedIn callback.'
    )
    res.redirect(target.toString())
  }
}

export function getLinkedInImportPreview(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.auth?.user.id
    if (!userId) {
      throw new AppError('Authentication required.', 401)
    }

    const previewCode = typeof req.params.code === 'string' ? req.params.code.trim() : ''
    if (!previewCode) {
      throw new AppError('Preview code is required.', 400)
    }

    const preview = consumeLinkedInImportPreview(previewCode, userId)
    if (!preview) {
      throw new AppError('LinkedIn import preview expired or does not belong to this account.', 404)
    }

    res.status(200).json({
      success: true,
      preview,
    })
  } catch (err) {
    next(err)
  }
}
