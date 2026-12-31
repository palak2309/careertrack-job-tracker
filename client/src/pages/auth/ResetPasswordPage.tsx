import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { mapAuthErrorMessage } from '@/services/authService'
import { parseAuthUrlParams } from '@/utils/authCallbackParams'
import { resetPasswordSchema } from '@/utils/authValidation'

export function ResetPasswordPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { session, isLoading, isRecoveryMode, markRecoveryMode, clearRecoveryMode, signOut } =
    useAuth()

  const urlParams = useMemo(
    () => parseAuthUrlParams(location.search, location.hash),
    [location.search, location.hash]
  )

  const hasRecoveryMarker =
    isRecoveryMode ||
    urlParams.type === 'recovery' ||
    Boolean(urlParams.code) ||
    Boolean(urlParams.tokenHash) ||
    Boolean(urlParams.accessToken)

  const otpAttemptedRef = useRef(false)
  const [otpError, setOtpError] = useState<string | null>(null)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resetComplete, setResetComplete] = useState(false)

  useEffect(() => {
    if (urlParams.errorDescription) return
    if (urlParams.type === 'recovery' || urlParams.code || urlParams.tokenHash) {
      markRecoveryMode()
    }
  }, [urlParams.errorDescription, urlParams.type, urlParams.code, urlParams.tokenHash, markRecoveryMode])

  useEffect(() => {
    if (urlParams.errorDescription) return
    if (!urlParams.tokenHash || otpAttemptedRef.current) return

    otpAttemptedRef.current = true
    void supabase.auth
      .verifyOtp({
        token_hash: urlParams.tokenHash,
        type: 'recovery',
      })
      .then(({ error }) => {
        if (error) {
          setOtpError(mapAuthErrorMessage(error, 'This password recovery link is invalid or expired.'))
          return
        }
        markRecoveryMode()
      })
  }, [urlParams.errorDescription, urlParams.tokenHash, markRecoveryMode])

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    setFormError(null)
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!nextErrors[key]) nextErrors[key] = issue.message
      }
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      })

      if (error) {
        setFormError(mapAuthErrorMessage(error, 'Unable to update your password.'))
        return
      }

      clearRecoveryMode()
      setResetComplete(true)
      await signOut()
      navigate('/login', { replace: true, state: { resetSuccess: true } })
    } catch (err) {
      setFormError(mapAuthErrorMessage(err, 'Unable to update your password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const recoveryErrorMessage =
    urlParams.errorDescription || otpError
      ? otpError ??
        mapAuthErrorMessage(
          { message: urlParams.errorDescription },
          'This password recovery link is invalid or has expired.'
        )
      : !isLoading && (!session || !hasRecoveryMarker)
        ? 'Your password recovery link has expired, was already used, or is missing a valid recovery session.'
        : null

  return (
    <AuthShell
      eyebrow="Reset Password"
      title="Set a fresh password for your account."
      subtitle="Choose a strong password that you have not used on other accounts."
      footer={
        <span>
          Need a new link?{' '}
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Request password reset
          </Link>
        </span>
      }
    >
      {isLoading && !urlParams.errorDescription && !otpError ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="font-mono text-xs text-muted-foreground">
            Validating recovery session...
          </p>
        </div>
      ) : resetComplete ? (
        <div className="space-y-4 py-4" role="status">
          <CheckCircle2 className="h-6 w-6 text-[var(--brand-teal)]" />
          <h2 className="font-display text-xl font-semibold text-foreground">Password updated</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Redirecting you to sign in with your new credentials...
          </p>
        </div>
      ) : recoveryErrorMessage ? (
        <div className="space-y-5 py-2" role="alert">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary text-destructive">
            <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
              Recovery link invalid or expired
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {recoveryErrorMessage}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button asChild className="flex-1">
              <Link to="/forgot-password" onClick={() => clearRecoveryMode()}>
                Request New Reset Link
              </Link>
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link to="/login" onClick={() => clearRecoveryMode()}>
                Back to Sign In
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1 mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
              Choose new password
            </h2>
            <p className="text-xs text-muted-foreground">
              Recovery session verified. Update your password below.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="reset-password">New password *</Label>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearFieldError('password')
                }}
                placeholder="Enter a strong new password"
                className="pr-10"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                aria-pressed={showPassword}
                disabled={isSubmitting}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.65} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.65} />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-destructive">{fieldErrors.password}</p>
            )}
            <PasswordStrengthMeter password={password} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm-password">Confirm new password *</Label>
            <div className="relative">
              <Input
                id="reset-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  clearFieldError('confirmPassword')
                }}
                placeholder="Re-enter your new password"
                className="pr-10"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirmPassword}
                disabled={isSubmitting}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.65} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.65} />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <Button type="submit" className="w-full h-10 mt-2" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              'Update Password'
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
