import { Activity } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { ActivityLog } from '@/types'
import { formatRelativeTime } from '@/utils/formatters'

interface ActivityTimelineCardProps {
  logs: ActivityLog[]
}

export function ActivityTimelineCard({ logs }: ActivityTimelineCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="border-b border-border/70 pb-4">
        <p className="font-mono text-[11px] text-muted-foreground">04 · Audit Log</p>
        <CardTitle className="mt-1">Recent Activity Timeline</CardTitle>
        <CardDescription>Chronological record of workspace updates</CardDescription>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {logs.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No recent activity"
            description="Every application update, status transition, and interview note is logged here."
          />
        ) : (
          <ol className="relative space-y-4 border-l border-border ml-2 pl-5">
            {logs.map((item) => (
              <li key={item.id} className="relative">
                <span
                  className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary"
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
