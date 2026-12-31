import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { mapAuthErrorMessage } from '@/services/authService'
import { parseAuthUrlParams } from '@/utils/authCallbackParams'

type CallbackStatus = 'verifying' | 'verified' | 'error'

export function AuthCallbackPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, session, isLoading, isRecoveryMode, markRecoveryMode } = useAuth()

  const urlParams = useMemo(
    () => parseAuthUrlParams(location.search, location.hash),
    [location.search, location.hash]
  )

  const otpAttemptedRef = useRef(false)
  const [otpError, setOtpError] = useState<string | null>(null)
  const [otpVerified, setOtpVerified] = useState(false)

  useEffect(() => {
    if (urlParams.errorDescription) return
    if (!urlParams.tokenHash || !urlParams.type) return
    if (otpAttemptedRef.current) return

    otpAttemptedRef.current = true

    void supabase.auth
      .verifyOtp({
        token_hash: urlParams.tokenHash,
        type: urlParams.type,
      })
      .then(({ error }) => {
        if (error) {
          setOtpError(mapAuthErrorMessage(error, 'Verification link is invalid or has expired.'))
          return
        }
        if (urlParams.type === 'recovery') {
          markRecoveryMode()
          navigate('/reset-password', { replace: true })
          return
        }
        setOtpVerified(true)
      })
  }, [urlParams, markRecoveryMode, navigate])

  useEffect(() => {
    if (!isLoading && (isRecoveryMode || urlParams.type === 'recovery') && session && !urlParams.errorDescription) {
      markRecoveryMode()
      navigate('/reset-password', { replace: true })
    }
  }, [isLoading, isRecoveryMode, urlParams.type, urlParams.errorDescription, session, markRecoveryMode, navigate])

  let status: CallbackStatus = 'verifying'
  let message = 'Confirming your email and establishing a verified CareerTrack session...'

  if (urlParams.errorDescription || otpError) {
    status = 'error'
    message =
      otpError ??
      mapAuthErrorMessage(
        { message: urlParams.errorDescription },
        'This verification link has expired or is invalid.'
      )
  } else if (otpVerified || (!isLoading && session && user)) {
    status = 'verified'
    message = 'Your email address is verified and your CareerTrack workspace is ready.'
  } else if (!isLoading && !session && !urlParams.tokenHash) {
    status = 'error'
    message = urlParams.code
      ? 'This verification code is expired, already used, or was opened in a different browser than where you signed up. Please sign in or request a new verification link.'
      : 'No active verification token was found in this link.'
  }

  return (
    <AuthShell
      eyebrow="Email Verification"
      title={
        status === 'verified'
          ? 'Your account is verified.'
          : status === 'error'
            ? 'Verification could not be completed.'
            : 'Verifying your link...'
      }
      subtitle="CareerTrack confirms every account email before granting access to private workspace records."
    >
      <div className="space-y-5 py-2" role="status" aria-live="polite">
        <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary">
          {status === 'verifying' && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
          {status === 'verified' && (
            <CheckCircle2 className="h-5 w-5 text-[var(--brand-teal)]" strokeWidth={1.75} />
          )}
          {status === 'error' && (
            <AlertCircle className="h-5 w-5 text-destructive" strokeWidth={1.75} />
          )}
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
            {status === 'verifying'
              ? 'Processing verification'
              : status === 'verified'
                ? 'Verification complete'
                : 'Expired or invalid verification link'}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{message}</p>
        </div>

        {status === 'verified' && (
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            {session ? (
              <Button asChild className="flex-1">
                <Link to="/dashboard">Open Dashboard</Link>
              </Button>
            ) : (
              <Button asChild className="flex-1">
                <Link to="/login" state={{ verified: true }}>
                  Continue to Sign In
                </Link>
              </Button>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button asChild variant="outline" className="flex-1">
              <Link to="/signup">Back to Sign Up</Link>
            </Button>
            <Button asChild className="flex-1">
              <Link to="/login">Go to Sign In</Link>
            </Button>
          </div>
        )}
      </div>
    </AuthShell>
  )
}
