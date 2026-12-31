import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Eye,
  MapPin,
  Pencil,
  X,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { ImportToApplicationModal } from '@/components/jobs/ImportToApplicationModal'
import { JobEditDialog } from '@/components/jobs/JobEditDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useDiscoveredJobDetail,
  useMarkJobViewed,
  useToggleSaveJob,
} from '@/hooks/useJobs'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: job, isLoading, isError, error } = useDiscoveredJobDetail(id)
  const toggleSaveMutation = useToggleSaveJob()
  const markViewedMutation = useMarkJobViewed()
  const [importOpen, setImportOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
        <div className="h-64 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <p className="mt-2 text-sm font-semibold">Unable to load opportunity</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {error instanceof Error ? error.message : 'An unexpected error occurred.'}
        </p>
      </div>
    )
  }

  if (!job) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Opportunity not found"
        description="This listing may have been removed or does not belong to your account."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/jobs">Back to Job Discovery</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/jobs">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Jobs
          </Link>
        </Button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-foreground"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {job.sourceLabel}
              </span>
              {job.isViewed && (
                <span className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  <Eye className="h-3 w-3" />
                  Viewed
                </span>
              )}
              {job.importedApplicationId && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] px-2 py-0.5 font-mono text-[10px] text-foreground">
                  <CheckCircle2 className="h-3 w-3 text-[var(--brand-teal)]" />
                  Imported to Applications
                </span>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {job.jobTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{job.companyName}</span>
              <span>·</span>
              <span>{job.workMode}</span>
              <span>·</span>
              <span>{job.employmentType}</span>
              {job.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.location}
                  </span>
                </>
              )}
              {job.salaryDisplay && (
                <>
                  <span>·</span>
                  <span className="font-mono font-medium text-foreground">{job.salaryDisplay}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void toggleSaveMutation.mutateAsync({ jobId: job.id, isSaved: !job.isSaved })
              }
            >
              <Bookmark className={cn('h-3.5 w-3.5', job.isSaved && 'fill-current')} />
              {job.isSaved ? 'Saved' : 'Save'}
            </Button>

            {job.sourceKey === 'manual' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setNotice(null)
                  setEditOpen(true)
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Job
              </Button>
            )}

            {!job.isViewed && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void markViewedMutation.mutateAsync(job.id)}
              >
                <Eye className="h-3.5 w-3.5" />
                Mark Viewed
              </Button>
            )}

            {job.jobUrl && (
              <Button asChild variant="outline" size="sm">
                <a href={job.jobUrl} target="_blank" rel="noopener noreferrer">
                  Reference URL
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}

            {job.importedApplicationId ? (
              <Button asChild size="sm">
                <Link to={`/applications/${job.importedApplicationId}`}>
                  <Briefcase className="h-3.5 w-3.5" />
                  Open Application
                </Link>
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => setImportOpen(true)}>
                Import to Applications
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle>Role Description &amp; Requirements</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5 space-y-5 text-sm">
            <div>
              <h2 className="text-xs font-medium text-muted-foreground mb-1.5">Description</h2>
              <p className="leading-relaxed whitespace-pre-wrap text-foreground">
                {job.description || 'No description recorded for this opportunity.'}
              </p>
            </div>
            <div className="border-t border-border/70 pt-4">
              <h2 className="text-xs font-medium text-muted-foreground mb-1.5">Requirements</h2>
              <p className="leading-relaxed whitespace-pre-wrap text-foreground">
                {job.requirements || 'No explicit requirements recorded.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle>Metadata &amp; Skills</CardTitle>
            <CardDescription>Source timeline and required skills</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5 space-y-4 text-xs">
            <dl className="space-y-2.5">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Posted Date</dt>
                <dd className="font-mono text-foreground">
                  {formatShortDate(job.postedAt || job.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Deadline</dt>
                <dd className="font-mono text-foreground">
                  {job.applicationDeadline ? formatShortDate(job.applicationDeadline) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Experience Level</dt>
                <dd className="text-foreground">{job.experienceLevel || '—'}</dd>
              </div>
            </dl>

            {job.requiredSkills.length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2">
                <p className="font-medium text-foreground">Required Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {job.requiredSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded border border-border bg-secondary/50 px-2 py-0.5 font-mono text-[11px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.preferredSkills.length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2">
                <p className="font-medium text-foreground">Preferred Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {job.preferredSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ImportToApplicationModal
        open={importOpen}
        onOpenChange={setImportOpen}
        job={job}
        onImported={(created) => navigate(`/applications/${created.id}`)}
      />

      <JobEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        job={job}
        onSuccess={(updated) =>
          setNotice(`Updated "${updated.jobTitle}" at ${updated.companyName}.`)
        }
      />
    </div>
  )
}
