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
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle>Pending Reminders</CardTitle>
          <CardDescription>Follow-ups &amp; approaching deadlines</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/reminders">
            Manage <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {reminders.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="All caught up"
            description="Follow-up reminders, assessment deadlines, and recruiter check-ins will appear here."
          />
        ) : (
          <div className="space-y-3">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-secondary/25 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-foreground truncate">{reminder.title}</p>
                  <p className="text-xs text-muted-foreground">{reminder.type}</p>
                  <p className="text-xs font-medium text-pink-600 dark:text-pink-400">
                    Due {formatDateTime(reminder.dueAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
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
