import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
  User,
  Video,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { InterviewFormDialog } from '@/components/interviews/InterviewFormDialog'
import { EntityNotesPanel } from '@/components/notes/EntityNotesPanel'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useDeleteInterview, useInterviewDetail } from '@/hooks/useInterviews'
import { formatDateTime } from '@/utils/formatters'

export function InterviewDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useInterviewDetail(id)
  const deleteMutation = useDeleteInterview()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-72 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load interview details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'Unexpected database error.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Interview round not found"
        description="This interview may have been deleted or does not belong to your account."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/interviews">Back to Interviews</Link>
          </Button>
        }
      />
    )
  }

  const { interview } = data

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/interviews">
            <ArrowLeft className="h-4 w-4" />
            Back to Interviews
          </Link>
        </Button>
      </div>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={`/applications/${interview.applicationId}`}
                className="font-medium text-primary hover:underline"
              >
                {interview.jobTitle} · {interview.companyName}
              </Link>
              <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-[11px]">
                {interview.result ?? 'Pending'}
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {interview.roundName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--brand-teal)] font-medium">
                <CalendarClock className="h-3.5 w-3.5" />
                {formatDateTime(interview.scheduledAt)}
              </span>
              <span>{interview.interviewType}</span>
              {interview.durationMinutes && (
                <span className="font-mono tabular-nums">{interview.durationMinutes} min</span>
              )}
              {interview.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  {interview.location}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {interview.meetingLink && (
              <Button asChild variant="soft" size="sm">
                <a href={interview.meetingLink} target="_blank" rel="noopener noreferrer">
                  <Video className="h-3.5 w-3.5" />
                  Join Meeting
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Interviewer &amp; Preparation</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Interviewer</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-foreground">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    {interview.interviewerName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Interviewer Contact</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-foreground">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    {interview.interviewerContact || '—'}
                  </p>
                </div>
              </div>

              <div className="border-t border-border/70 pt-4">
                <h3 className="text-xs font-medium text-muted-foreground mb-1.5">
                  Preparation Notes
                </h3>
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {interview.interviewNotes || 'No preparation notes recorded yet.'}
                </p>
              </div>

              <div className="border-t border-border/70 pt-4">
                <h3 className="text-xs font-medium text-muted-foreground mb-1.5">Feedback</h3>
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {interview.feedback || 'No feedback recorded yet.'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <EntityNotesPanel
            parentType="interview"
            parentId={interview.id}
            heading="Round Notes"
            description="Scratchpad, technical questions asked, and debrief takeaways."
          />
        </div>
      </div>

      <InterviewFormDialog open={editOpen} onOpenChange={setEditOpen} interview={interview} />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete interview round"
        description={`Remove "${interview.roundName}" for ${interview.companyName}?`}
        isPending={deleteMutation.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={async () => {
          await deleteMutation.mutateAsync(interview.id)
          navigate('/interviews', { replace: true })
        }}
      />
    </div>
  )
}
