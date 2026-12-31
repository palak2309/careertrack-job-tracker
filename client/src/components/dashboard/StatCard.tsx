import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/utils/cn'

interface StatCardProps {
  indexLabel?: string
  title: string
  value: number
  subtitle: string
  icon: LucideIcon
  tone?: 'purple' | 'lavender' | 'pink' | 'emerald' | 'rose' | 'indigo'
}

const ACCENT_DOT_MAP: Record<NonNullable<StatCardProps['tone']>, string> = {
  purple: 'bg-primary',
  lavender: 'bg-[var(--brand-lavender)]',
  indigo: 'bg-[var(--brand-teal)]',
  emerald: 'bg-[var(--semantic-positive)]',
  rose: 'bg-[var(--semantic-negative)]',
  pink: 'bg-[var(--brand-rose)]',
}

export function StatCard({
  indexLabel,
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'purple',
}: StatCardProps) {
  return (
    <Card className="h-full hover:border-[var(--border-strong)]">
      <CardContent className="flex h-full flex-col p-4 pt-4 sm:p-5 sm:pt-4">
        <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
          <div className="flex items-center gap-2">
            <span
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', ACCENT_DOT_MAP[tone])}
              aria-hidden="true"
            />
            {indexLabel && (
              <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
                {indexLabel}
              </span>
            )}
          </div>
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.65} aria-hidden="true" />
        </div>

        <p className="mt-3 text-xs font-medium leading-4 text-[var(--text-secondary)]">
          {title}
        </p>

        <div className="mt-auto pt-3">
          <p className="font-display text-3xl font-medium tracking-tight tabular-nums text-foreground leading-none">
            {value}
          </p>
          <p className="mt-2 text-xs leading-4 text-muted-foreground">{subtitle}</p>
        </div>
      </CardContent>
    </Card>
  )
}
