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
      <CardHeader className="pb-3">
        <CardTitle>Recent Activity Timeline</CardTitle>
        <CardDescription>Audit log of your latest workspace updates</CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No recent activity"
            description="Every application update, status transition, and interview note is logged here."
          />
        ) : (
          <ol className="relative space-y-4 border-l border-purple-200 dark:border-purple-800/70 ml-2.5 pl-5">
            {logs.map((item) => (
              <li key={item.id} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-gradient-to-br from-purple-600 to-pink-500" />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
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
