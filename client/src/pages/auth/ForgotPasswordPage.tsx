import { useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { authService, mapAuthErrorMessage } from '@/services/authService'
import { forgotPasswordSchema } from '@/utils/authValidation'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    setFormError(null)
    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Enter a valid email address')
      return
    }

    setFieldError(null)
    setIsSubmitting(true)

    try {
      const normalizedEmail = parsed.data.email.toLowerCase()
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: authService.getEmailRedirectUrl('/reset-password'),
      })

      if (error) {
        setFormError(mapAuthErrorMessage(error, 'Unable to process password recovery right now.'))
        return
      }

      // Generic non-enumerating success confirmation
      setSubmitted(true)
    } catch (err) {
      setFormError(mapAuthErrorMessage(err, 'Unable to process password recovery right now.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Password Recovery"
      title="Regain access to your workspace."
      subtitle="Enter the email address associated with your CareerTrack profile to receive a secure single-use reset link."
      footer={
        <span>
          Remembered your password?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Return to Sign In
          </Link>
        </span>
      }
    >
      {submitted ? (
        <div className="space-y-5 py-2" role="status" aria-live="polite">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary text-[var(--brand-teal)]">
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
          </div>

          <div className="space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
              Check your email for reset instructions
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              If a CareerTrack account exists for that email address, we have sent a password recovery link. Open the link in this browser to choose a new password.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubmitted(false)}
              className="flex-1"
            >
              Try another email
            </Button>
            <Button asChild className="flex-1">
              <Link to="/login">Back to Sign In</Link>
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1 mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
              Forgot password
            </h2>
            <p className="text-xs text-muted-foreground">
              We will send a time-limited recovery link to your inbox.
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
            <Label htmlFor="forgot-email">Email address</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (fieldError) setFieldError(null)
              }}
              placeholder="you@domain.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldError)}
            />
            {fieldError && <p className="text-xs text-destructive">{fieldError}</p>}
          </div>

          <Button type="submit" className="w-full h-10 mt-2" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending recovery link...
              </>
            ) : (
              'Send Recovery Link'
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
