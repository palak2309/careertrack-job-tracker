import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/utils/cn'

interface StatCardProps {
  title: string
  value: number
  subtitle: string
  icon: LucideIcon
  tone?: 'purple' | 'lavender' | 'pink' | 'emerald' | 'rose' | 'indigo'
}

const TONE_MAP: Record<NonNullable<StatCardProps['tone']>, { iconBg: string; iconText: string; ring: string }> = {
  purple: {
    iconBg: 'bg-purple-100 dark:bg-purple-950/70',
    iconText: 'text-purple-700 dark:text-purple-300',
    ring: 'hover:border-purple-300 dark:hover:border-purple-700/80',
  },
  lavender: {
    iconBg: 'bg-violet-100 dark:bg-violet-950/70',
    iconText: 'text-violet-700 dark:text-violet-300',
    ring: 'hover:border-violet-300 dark:hover:border-violet-700/80',
  },
  pink: {
    iconBg: 'bg-pink-100 dark:bg-pink-950/70',
    iconText: 'text-pink-600 dark:text-pink-300',
    ring: 'hover:border-pink-300 dark:hover:border-pink-700/80',
  },
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/70',
    iconText: 'text-emerald-700 dark:text-emerald-300',
    ring: 'hover:border-emerald-300 dark:hover:border-emerald-700/80',
  },
  rose: {
    iconBg: 'bg-rose-100 dark:bg-rose-950/70',
    iconText: 'text-rose-600 dark:text-rose-300',
    ring: 'hover:border-rose-300 dark:hover:border-rose-700/80',
  },
  indigo: {
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/70',
    iconText: 'text-indigo-700 dark:text-indigo-300',
    ring: 'hover:border-indigo-300 dark:hover:border-indigo-700/80',
  },
}

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'purple' }: StatCardProps) {
  const styles = TONE_MAP[tone]

  return (
    <Card className={cn('group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md', styles.ring)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium leading-snug text-muted-foreground">{title}</p>
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {value}
            </p>
          </div>
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
              styles.iconBg
            )}
          >
            <Icon className={cn('h-5 w-5', styles.iconText)} />
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  )
}
