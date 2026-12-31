import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  History,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApplicationFormDialog } from '@/components/applications/ApplicationFormDialog'
import { DeleteApplicationDialog } from '@/components/applications/DeleteApplicationDialog'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { EntityNotesPanel } from '@/components/notes/EntityNotesPanel'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApplicationDetail, useUpdateApplicationStatus } from '@/hooks/useApplications'
import type { ApplicationStatus } from '@/types'
import { getValidNextStatuses } from '@/utils/applicationTransitions'
import { cn } from '@/utils/cn'
import { formatDateTime, formatRelativeTime, formatShortDate } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES, STATUS_BADGE_STYLES } from '@/utils/statusStyles'

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useApplicationDetail(id)
  const statusMutation = useUpdateApplicationStatus()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-72 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
          <div className="lg:col-span-5 h-72 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" strokeWidth={1.65} />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load application details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'An unexpected error occurred.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/applications">Back to Applications</Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Application not found"
        description="This record may have been deleted or does not belong to your account."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/applications">Return to Applications</Link>
          </Button>
        }
      />
    )
  }

  const { application, statusHistory, interviews, reminders } = data
  const validStatuses: ApplicationStatus[] = [
    application.status,
    ...getValidNextStatuses(application.status),
  ]

  const handleStatusChange = async (nextStatus: ApplicationStatus) => {
    if (nextStatus === application.status || statusMutation.isPending) return
    setFeedback(null)
    try {
      await statusMutation.mutateAsync({
        id: application.id,
        fromStatus: application.status,
        toStatus: nextStatus,
      })
      setFeedback({
        type: 'success',
        text: `Status updated from ${application.status} to ${nextStatus}.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/applications">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.65} />
            Back to Applications
          </Link>
        </Button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-xs sm:text-sm',
            feedback.type === 'error'
              ? 'border-destructive/35 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 text-foreground'
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-primary">{application.companyName}</span>
              <span
                className={cn(
                  'inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium',
                  PRIORITY_BADGE_STYLES[application.priority]
                )}
              >
                {application.priority} Priority
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {application.jobTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{application.workMode}</span>
              <span aria-hidden="true">·</span>
              <span>{application.employmentType}</span>
              {application.jobLocation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.65} aria-hidden="true" />
                    {application.jobLocation}
                  </span>
                </>
              )}
              {application.salaryOrStipend && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {application.salaryOrStipend}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Select
              value={application.status}
              onValueChange={(v) => void handleStatusChange(v as ApplicationStatus)}
              disabled={statusMutation.isPending}
            >
              <SelectTrigger
                className={cn(
                  'h-9 w-[170px] rounded-md border px-3 text-xs font-medium shadow-none',
                  STATUS_BADGE_STYLES[application.status]
                )}
                aria-label="Update application status"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {validStatuses.map((s) => (
                  <SelectItem key={s} value={s} className="text-xs">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {application.jobPostingUrl && (
              <Button asChild variant="outline" size="sm" className="h-9">
                <a href={application.jobPostingUrl} target="_blank" rel="noopener noreferrer">
                  Job Posting
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}

            <Button type="button" variant="outline" size="sm" className="h-9" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Application Info, Description & Notes */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Application Record</CardTitle>
              <CardDescription>Stored fields, dates, and linked entities</CardDescription>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Application Date</dt>
                  <dd className="mt-1 font-mono tabular-nums text-foreground">
                    {formatShortDate(application.applicationDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Deadline</dt>
                  <dd className="mt-1 font-mono tabular-nums text-foreground">
                    {formatShortDate(application.applicationDeadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Work Mode &amp; Type</dt>
                  <dd className="mt-1 text-foreground">
                    {application.workMode} · {application.employmentType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Salary / Stipend</dt>
                  <dd className="mt-1 font-mono tabular-nums text-foreground">
                    {application.salaryOrStipend || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Linked Recruiter</dt>
                  <dd className="mt-1 text-foreground">{application.recruiterName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Resume Version</dt>
                  <dd className="mt-1 text-foreground">
                    {application.resumeVersion ? (
                      <Link
                        to="/resumes"
                        className="font-medium text-[var(--brand-primary)] hover:underline"
                      >
                        {application.resumeVersion}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Role Description &amp; Personal Notes</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5 space-y-5">
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-1.5">Job Description</h3>
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {application.jobDescription || 'No job description recorded yet.'}
                </p>
              </div>
              <div className="border-t border-border/70 pt-4">
                <h3 className="text-xs font-medium text-muted-foreground mb-1.5">Personal Notes</h3>
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {application.personalNotes || 'No personal notes recorded yet.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <EntityNotesPanel
            parentType="application"
            parentId={application.id}
            heading="Application Notes"
            description="Structured preparation notes, questions, and takeaways linked to this role."
          />
        </div>

        {/* Right: Status History, Interviews, Reminders */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Status History</CardTitle>
              <CardDescription>Automatic database audit log for stage changes</CardDescription>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              {statusHistory.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No history entries"
                  description="Stage updates are recorded automatically when status changes."
                />
              ) : (
                <ol className="relative space-y-4 border-l border-border ml-2 pl-5">
                  {statusHistory.map((entry) => (
                    <li key={entry.id} className="relative">
                      <span
                        className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary"
                        aria-hidden="true"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {entry.previousStatus
                              ? `${entry.previousStatus} → ${entry.newStatus}`
                              : entry.newStatus}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {entry.notes || 'Stage transition recorded'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                          {formatRelativeTime(entry.changedAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Linked Interviews</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              {interviews.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="No interviews linked"
                  description="Interview rounds linked to this application will appear here."
                />
              ) : (
                <div className="space-y-2.5">
                  {interviews.map((round) => (
                    <div
                      key={round.id}
                      className="rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">{round.roundName}</p>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {round.result || 'Pending'}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatShortDate(round.interviewDate)} · {round.interviewTime} · {round.interviewType}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Linked Reminders</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              {reminders.length === 0 ? (
                <EmptyState
                  icon={BellRing}
                  title="No reminders linked"
                  description="Follow-ups and deadlines tied to this application will appear here."
                />
              ) : (
                <div className="space-y-2.5">
                  {reminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">{rem.title}</p>
                        <span className="font-mono text-[11px] text-muted-foreground">{rem.status}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {rem.type} · Due {formatDateTime(rem.dueAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ApplicationFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        application={application}
        onSuccess={(saved) => {
          setFeedback({
            type: 'success',
            text: `Updated "${saved.jobTitle}" at ${saved.companyName}.`,
          })
        }}
      />

      <DeleteApplicationDialog
        application={deleteOpen ? application : null}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate('/applications', { replace: true })}
      />
    </div>
  )
}
