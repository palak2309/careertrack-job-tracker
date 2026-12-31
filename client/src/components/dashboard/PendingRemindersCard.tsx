import { ArrowRight, BellRing } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { Reminder } from '@/types'
import { formatDateTime } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES } from '@/utils/statusStyles'
import { cn } from '@/utils/cn'

interface PendingRemindersCardProps {
  reminders: Reminder[]
}

export function PendingRemindersCard({ reminders }: PendingRemindersCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 pb-4">
        <div>
          <p className="font-mono text-[11px] text-muted-foreground">03 · Follow-ups</p>
          <CardTitle className="mt-1">Pending Reminders</CardTitle>
          <CardDescription>Follow-ups &amp; approaching deadlines</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/reminders">
            Manage <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {reminders.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="All caught up"
            description="Follow-up reminders, assessment deadlines, and recruiter check-ins will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-foreground truncate">{reminder.title}</p>
                  <p className="text-xs text-muted-foreground">{reminder.type}</p>
                  <p className="font-mono text-xs font-medium tabular-nums text-[var(--brand-rose)]">
                    Due {formatDateTime(reminder.dueAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center rounded border px-2 py-0.5 font-mono text-[10px] font-medium',
                    PRIORITY_BADGE_STYLES[reminder.priority]
                  )}
                >
                  {reminder.priority}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
