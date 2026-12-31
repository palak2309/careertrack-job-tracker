import { cn } from '@/utils/cn'

interface BrandMarkProps {
  className?: string
  size?: 'sm' | 'md'
}

/** Flat architectural folio monogram for CareerTrack. */
export function BrandMark({ className, size = 'md' }: BrandMarkProps) {
  const dimensions = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-strong)]/60 bg-[var(--text-primary)] text-[var(--bg-card)] shadow-[var(--shadow-xs)]',
        dimensions,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 6.5h10" />
        <path d="M4 12h16" />
        <path d="M4 17.5h7" />
        <circle cx="18" cy="17.5" r="2" fill="var(--brand-primary)" stroke="none" />
      </svg>
    </span>
  )
}
