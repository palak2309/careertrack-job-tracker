import { ArrowRight, Briefcase, MapPin, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { JobApplication } from '@/types'
import { formatShortDate } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES, STATUS_BADGE_STYLES } from '@/utils/statusStyles'
import { cn } from '@/utils/cn'

interface RecentApplicationsCardProps {
  applications: JobApplication[]
  onOpenQuickAdd: () => void
}

export function RecentApplicationsCard({
  applications,
  onOpenQuickAdd,
}: RecentApplicationsCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle>Recent Applications</CardTitle>
          <CardDescription>Latest roles added to your pipeline</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/applications">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No applications tracked yet"
            description="Add your first internship or job application to start tracking stages and follow-ups."
            action={
              <Button type="button" size="sm" onClick={onOpenQuickAdd}>
                <Plus className="h-4 w-4" />
                Quick Add Application
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/80 bg-secondary/25 p-3.5 transition-colors hover:bg-secondary/50"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-foreground truncate">{app.jobTitle}</p>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                        PRIORITY_BADGE_STYLES[app.priority]
                      )}
                    >
                      {app.priority}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/85">{app.companyName}</span>
                    <span>{app.employmentType}</span>
                    <span>{app.workMode}</span>
                    {app.jobLocation && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {app.jobLocation}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                      STATUS_BADGE_STYLES[app.status]
                    )}
                  >
                    {app.status}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Applied {formatShortDate(app.applicationDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
