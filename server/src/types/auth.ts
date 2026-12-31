export interface AuthenticatedUser {
  id: string
  email: string | null
  role: string | null
  emailConfirmedAt: string | null
}

export interface RequestAuthContext {
  user: AuthenticatedUser
  accessToken: string
}

declare global {
  namespace Express {
    interface Request {
      auth?: RequestAuthContext
    }
  }
}
