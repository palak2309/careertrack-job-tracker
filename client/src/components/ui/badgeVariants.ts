import { cva } from 'class-variance-authority'

export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[var(--border-color)] bg-accent text-accent-foreground',
        secondary: 'border-border bg-secondary text-[var(--text-secondary)]',
        pink: 'border-[var(--brand-rose)]/25 bg-[var(--brand-rose-soft)] text-[var(--brand-rose)]',
        teal: 'border-[var(--brand-teal)]/25 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]',
        outline: 'border-border bg-card text-[var(--text-secondary)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)
