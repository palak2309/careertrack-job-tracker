import type { EmailOtpType } from '@supabase/supabase-js'

export interface ParsedAuthUrlParams {
  code: string | null
  tokenHash: string | null
  type: EmailOtpType | null
  accessToken: string | null
  errorCode: string | null
  errorDescription: string | null
}

const VALID_OTP_TYPES: readonly EmailOtpType[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]

export function parseAuthUrlParams(search: string, hash: string): ParsedAuthUrlParams {
  const searchParams = new URLSearchParams(search)
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash
  const hashParams = new URLSearchParams(rawHash)

  const getParam = (key: string) => searchParams.get(key) ?? hashParams.get(key)

  const rawType = getParam('type')
  const type =
    rawType && VALID_OTP_TYPES.includes(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null

  const rawError = getParam('error_description') ?? getParam('error')
  const errorDescription = rawError ? rawError.replace(/\+/g, ' ') : null

  return {
    code: getParam('code'),
    tokenHash: getParam('token_hash'),
    type,
    accessToken: getParam('access_token'),
    errorCode: getParam('error_code'),
    errorDescription,
  }
}
