import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { env } from '../config/env.js'

export class AppError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly details?: unknown

  constructor(message: string, statusCode = 500, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.isOperational = true
    this.details = details
    Error.captureStackTrace(this, this.constructor)
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500
  let message = 'Internal server error'
  let details: unknown = undefined

  if (err instanceof AppError) {
    statusCode = err.statusCode
    message = err.message
    details = err.details
  } else if (err instanceof ZodError) {
    statusCode = 400
    message = 'Validation error'
    details = err.flatten().fieldErrors
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400
    message = 'Invalid JSON request payload'
  } else if (err instanceof Error) {
    message = env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  }

  if (statusCode >= 500) {
    console.error('[CareerTrack Server Error]', err)
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      statusCode,
      ...(details !== undefined ? { details } : {}),
    },
  })
}
