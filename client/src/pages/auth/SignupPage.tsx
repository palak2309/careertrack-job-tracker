import { useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { authService, mapAuthErrorMessage } from '@/services/authService'
import { signupSchema } from '@/utils/authValidation'

export function SignupPage() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptTerms, setAcceptTerms] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null)
  const [resendStatus, setResendStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resendMessage, setResendMessage] = useState<string | null>(null)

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
    const parsed = signupSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      acceptTerms,
    })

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
      const normalizedEmail = parsed.data.email.toLowerCase()
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
          },
          emailRedirectTo: authService.getEmailRedirectUrl('/auth/callback'),
        },
      })

      if (error) {
        setFormError(mapAuthErrorMessage(error, 'Unable to create your account.'))
        return
      }

      // Supabase returns empty identities when email confirmation is on and the email already exists
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setFormError(
          'An account with this email address already exists. Sign in instead or reset your password.'
        )
        return
      }

      if (data.session && data.user) {
        // Ensure `handle_new_user()` provisioned `public.profiles` cleanly
        const createdProfile = await authService.fetchOwnProfile(data.user.id)
        if (!createdProfile) {
          await supabase.auth.signOut()
          setFormError(
            'Account creation could not complete profile provisioning. Please contact support or try again.'
          )
          return
        }
        navigate('/dashboard', { replace: true })
        return
      }

      // Email verification required: no session is issued until confirmed
      setPendingVerificationEmail(normalizedEmail)
    } catch (err) {
      setFormError(mapAuthErrorMessage(err, 'Unexpected error creating account.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail || resendStatus === 'sending') return
    setResendStatus('sending')
    setResendMessage(null)

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerificationEmail,
        options: {
          emailRedirectTo: authService.getEmailRedirectUrl('/auth/callback'),
        },
      })

      if (error) {
        setResendStatus('error')
        setResendMessage(mapAuthErrorMessage(error, 'Could not resend verification email.'))
        return
      }

      setResendStatus('sent')
      setResendMessage('A fresh verification link has been dispatched to your inbox.')
    } catch (err) {
      setResendStatus('error')
      setResendMessage(mapAuthErrorMessage(err, 'Could not resend verification email.'))
    }
  }

  return (
    <AuthShell
      eyebrow="Create Workspace"
      title="Start tracking every opportunity with clarity."
      subtitle="Create your personal CareerTrack account to organize applications, interview prep, and career insights."
      footer={
        <span>
          Already have a CareerTrack account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      {pendingVerificationEmail ? (
        <div className="space-y-5 py-2" role="status" aria-live="polite">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary text-primary">
            <MailCheck className="h-5 w-5" strokeWidth={1.75} />
          </div>

          <div className="space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
              Verify your email to activate your workspace
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              We sent a confirmation link to{' '}
              <span className="font-medium text-foreground">{pendingVerificationEmail}</span>. Open the link in this browser to verify your account and enter CareerTrack.
            </p>
          </div>

          {resendMessage && (
            <div
              className={`flex items-start gap-2.5 rounded-[var(--radius-control)] border p-3 text-xs ${
                resendStatus === 'error'
                  ? 'border-destructive/40 bg-destructive/10 text-destructive'
                  : 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 text-foreground'
              }`}
            >
              {resendStatus === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--brand-teal)]" strokeWidth={1.75} />
              )}
              <span>{resendMessage}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleResendVerification}
              disabled={resendStatus === 'sending'}
              className="flex-1"
            >
              {resendStatus === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}
              Resend verification email
            </Button>
            <Button asChild className="flex-1">
              <Link to="/login">Go to Sign In</Link>
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1 mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
              Create your account
            </h2>
            <p className="text-xs text-muted-foreground">
              Fields marked with * are required to provision your profile.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="space-y-1">
                <p>{formError}</p>
                {formError.toLowerCase().includes('already exists') && (
                  <p className="text-[11px] text-foreground/80">
                    <Link to="/login" className="font-medium text-primary hover:underline">
                      Sign in
                    </Link>{' '}
                    or{' '}
                    <Link to="/forgot-password" className="font-medium text-primary hover:underline">
                      reset your password
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="signup-fullname">Full name *</Label>
            <Input
              id="signup-fullname"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                clearFieldError('fullName')
              }}
              placeholder="e.g. Aarav Mehta"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.fullName)}
            />
            {fieldErrors.fullName && (
              <p className="text-xs text-destructive">{fieldErrors.fullName}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email address *</Label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearFieldError('email')
              }}
              placeholder="you@domain.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && <p className="text-xs text-destructive">{fieldErrors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password *</Label>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearFieldError('password')
                }}
                placeholder="Create a strong password"
                className="pr-10"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
            <Label htmlFor="signup-confirm-password">Confirm password *</Label>
            <div className="relative">
              <Input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  clearFieldError('confirmPassword')
                }}
                placeholder="Re-enter your password"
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

          <div className="space-y-1.5 pt-1">
            <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked)
                  clearFieldError('acceptTerms')
                }}
                disabled={isSubmitting}
                className="mt-0.5 h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-ring/25"
              />
              <span className="leading-relaxed">
                I agree to the CareerTrack Terms of Service and Privacy Policy for storing my personal application workspace data.
              </span>
            </label>
            {fieldErrors.acceptTerms && (
              <p className="text-xs text-destructive">{fieldErrors.acceptTerms}</p>
            )}
          </div>

          <Button type="submit" className="w-full h-10 mt-2" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              'Create CareerTrack Account'
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
