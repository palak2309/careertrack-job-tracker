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
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 pb-4">
        <div>
          <p className="font-mono text-[11px] text-muted-foreground">01 · Active Roles</p>
          <CardTitle className="mt-1">Recent Applications</CardTitle>
          <CardDescription>Latest opportunities added to your pipeline</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/applications">
            View all <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No applications tracked yet"
            description="Add your first internship or job application to start tracking stages and follow-ups."
            action={
              <Button type="button" size="sm" onClick={onOpenQuickAdd}>
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                Quick Add Application
              </Button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {applications.map((app) => (
              <Link
                key={app.id}
                to={`/applications/${app.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3.5 transition-colors duration-150 hover:bg-secondary/60 hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-foreground truncate">{app.jobTitle}</p>
                    <span
                      className={cn(
                        'inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium',
                        PRIORITY_BADGE_STYLES[app.priority]
                      )}
                    >
                      {app.priority}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {app.companyName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{app.employmentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{app.workMode}</span>
                    {app.jobLocation && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" strokeWidth={1.65} aria-hidden="true" />
                          {app.jobLocation}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                      STATUS_BADGE_STYLES[app.status]
                    )}
                  >
                    {app.status}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    Applied {formatShortDate(app.applicationDate)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
