import { useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { authService, mapAuthErrorMessage } from '@/services/authService'
import { loginSchema } from '@/utils/authValidation'

interface LocationState {
  from?: { pathname?: string; search?: string; hash?: string }
  resetSuccess?: boolean
  verified?: boolean
}

function getIntendedPath(state: LocationState | null): string {
  const pathname = state?.from?.pathname
  if (typeof pathname === 'string' && pathname.startsWith('/') && !pathname.startsWith('//')) {
    return `${pathname}${state?.from?.search ?? ''}${state?.from?.hash ?? ''}`
  }
  return '/dashboard'
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state as LocationState | null) ?? null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [showResendConfirmation, setShowResendConfirmation] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
    setResendMessage(null)
    setShowResendConfirmation(false)

    const parsed = loginSchema.safeParse({ email, password })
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: parsed.data.password,
      })

      if (error || !data.session || !data.user) {
        const rawMsg = error?.message?.toLowerCase() ?? ''
        if (rawMsg.includes('email not confirmed')) {
          setShowResendConfirmation(true)
        }
        setFormError(mapAuthErrorMessage(error, 'Unable to sign in with these credentials.'))
        return
      }

      navigate(getIntendedPath(state), { replace: true })
    } catch (err) {
      setFormError(mapAuthErrorMessage(err, 'Unexpected sign-in error.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) return
    setResendMessage('Sending verification email...')
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: authService.getEmailRedirectUrl('/auth/callback'),
      },
    })
    if (error) {
      setResendMessage(mapAuthErrorMessage(error, 'Could not resend verification email.'))
    } else {
      setResendMessage('Verification link sent. Please check your inbox.')
    }
  }

  return (
    <AuthShell
      eyebrow="Sign In"
      title="Welcome back to your command center."
      subtitle="Access your application pipeline, interview rounds, reminders, and synced profile across sessions."
      footer={
        <span>
          New to CareerTrack?{' '}
          <Link to="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1 mb-5">
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
            Sign in to your account
          </h2>
          <p className="text-xs text-muted-foreground">
            Enter your credentials to open your CareerTrack workspace.
          </p>
        </div>

        {(state?.resetSuccess || state?.verified) && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 p-3 text-xs text-foreground"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--brand-teal)]" strokeWidth={1.75} />
            <span>
              {state.resetSuccess
                ? 'Your password has been updated. Sign in with your new password.'
                : 'Your email has been verified. Sign in to open your workspace.'}
            </span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="space-y-2 rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{formError}</span>
            </div>
            {showResendConfirmation && (
              <div className="pl-6">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Resend verification email
                </button>
                {resendMessage && <p className="mt-1 text-[11px] text-foreground">{resendMessage}</p>}
              </div>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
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
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                clearFieldError('password')
              }}
              placeholder="Enter your password"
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
          {fieldErrors.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
        </div>

        <Button type="submit" className="w-full h-10 mt-2" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>
    </AuthShell>
  )
}
