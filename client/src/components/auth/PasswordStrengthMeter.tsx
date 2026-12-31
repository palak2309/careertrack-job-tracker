import { Check, Circle } from 'lucide-react'
import { cn } from '@/utils/cn'
import { evaluatePasswordStrength, PASSWORD_REQUIREMENT_LABELS } from '@/utils/authValidation'

interface PasswordStrengthMeterProps {
  password: string
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { score, label, checks } = evaluatePasswordStrength(password)

  const barColors = [
    'bg-border',
    'bg-destructive',
    'bg-[var(--brand-rose)]',
    'bg-primary',
    'bg-[var(--brand-teal)]',
  ]

  return (
    <div className="mt-2 space-y-2 rounded-[var(--radius-control)] border border-border/80 bg-secondary/50 p-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono uppercase tracking-wider text-muted-foreground">
          Password strength
        </span>
        <span
          className={cn(
            'font-medium',
            score >= 4
              ? 'text-[var(--brand-teal)]'
              : score >= 3
                ? 'text-primary'
                : score >= 1
                  ? 'text-[var(--brand-rose)]'
                  : 'text-muted-foreground'
          )}
        >
          {password ? label : 'Enter password'}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-200',
              score >= step ? barColors[score] : 'bg-border'
            )}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
        {PASSWORD_REQUIREMENT_LABELS.map((item) => {
          const met = checks[item.key]
          return (
            <li
              key={item.key}
              className={cn(
                'flex items-center gap-1.5 text-[11px] transition-colors',
                met ? 'text-foreground' : 'text-muted-foreground'
              )}
            >
              {met ? (
                <Check className="h-3 w-3 shrink-0 text-[var(--brand-teal)]" strokeWidth={2.2} />
              ) : (
                <Circle className="h-2.5 w-2.5 shrink-0 text-border" strokeWidth={2} />
              )}
              <span>{item.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
