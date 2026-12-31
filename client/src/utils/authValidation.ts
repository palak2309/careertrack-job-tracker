import { z } from 'zod'

export type PasswordRuleKey = 'minLength' | 'uppercase' | 'lowercase' | 'numberOrSymbol'

export const PASSWORD_REQUIREMENT_LABELS: { key: PasswordRuleKey; label: string }[] = [
  { key: 'minLength', label: 'At least 8 characters' },
  { key: 'uppercase', label: 'One uppercase letter' },
  { key: 'lowercase', label: 'One lowercase letter' },
  { key: 'numberOrSymbol', label: 'One number or symbol' },
]

export function evaluatePasswordStrength(password: string): {
  score: number
  label: string
  checks: Record<PasswordRuleKey, boolean>
} {
  const checks: Record<PasswordRuleKey, boolean> = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    numberOrSymbol: /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password),
  }

  const score = Object.values(checks).filter(Boolean).length
  const label =
    score === 0 ? 'Too short' : score === 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong'

  return { score, label, checks }
}

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or fewer')
  .refine((val) => /[A-Z]/.test(val), 'Include at least one uppercase letter')
  .refine((val) => /[a-z]/.test(val), 'Include at least one lowercase letter')
  .refine(
    (val) => /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(val),
    'Include at least one number or symbol'
  )

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be 100 characters or fewer'),
    email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'Please accept the Terms and Conditions to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
})

export const resetPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
