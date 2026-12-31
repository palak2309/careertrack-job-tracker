import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Eye,
  FilterX,
  MessageSquareMore,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { InterviewFormDialog } from '@/components/interviews/InterviewFormDialog'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useDeleteInterview, useInterviewsList } from '@/hooks/useInterviews'
import type { InterviewResult, InterviewRound, InterviewType } from '@/types'
import { cn } from '@/utils/cn'
import { formatDateTime } from '@/utils/formatters'

const RESULT_BADGE: Record<InterviewResult, string> = {
  Pending: 'bg-accent text-accent-foreground border-[var(--brand-primary)]/25',
  Passed:
    'bg-emerald-500/12 text-emerald-700 border-emerald-600/25 dark:text-emerald-300 dark:border-emerald-500/30',
  Failed:
    'bg-rose-500/10 text-rose-700 border-rose-600/25 dark:text-rose-300 dark:border-rose-500/30',
  Rescheduled: 'bg-secondary text-[var(--text-secondary)] border-border',
  Cancelled: 'bg-muted text-muted-foreground border-border',
}

export function InterviewsPage() {
  const { data: interviews = [], isLoading, isFetching, isError, error, refetch } =
    useInterviewsList()
  const deleteMutation = useDeleteInterview()

  const [scopeTab, setScopeTab] = useState<'upcoming' | 'all' | 'past'>('upcoming')
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | InterviewType>('all')
  const [resultFilter, setResultFilter] = useState<'all' | InterviewResult>('all')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [editingInterview, setEditingInterview] = useState<InterviewRound | null>(null)
  const [deletingInterview, setDeletingInterview] = useState<InterviewRound | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const [nowTimestamp] = useState(() => Date.now())

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const filtered = interviews.filter((round) => {
      const scheduledMs = new Date(round.scheduledAt).getTime()
      if (scopeTab === 'upcoming' && scheduledMs < nowTimestamp) return false
      if (scopeTab === 'past' && scheduledMs >= nowTimestamp) return false
      if (typeFilter !== 'all' && round.interviewType !== typeFilter) return false
      if (resultFilter !== 'all' && (round.result ?? 'Pending') !== resultFilter) return false

      if (!q) return true
      return (
        round.roundName.toLowerCase().includes(q) ||
        round.companyName.toLowerCase().includes(q) ||
        round.jobTitle.toLowerCase().includes(q) ||
        (round.interviewerName ?? '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) =>
      sortOrder === 'asc'
        ? a.scheduledAt.localeCompare(b.scheduledAt)
        : b.scheduledAt.localeCompare(a.scheduledAt)
    )
  }, [interviews, nowTimestamp, resultFilter, scopeTab, searchQuery, sortOrder, typeFilter])

  const hasFilters = Boolean(
    searchQuery.trim() || typeFilter !== 'all' || resultFilter !== 'all'
  )

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load interviews</h2>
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

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {interviews.length} scheduled {interviews.length === 1 ? 'round' : 'rounds'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Interview Schedule
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Track screening, technical, and HR interview rounds with preparation notes and outcomes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-secondary/60 p-1">
              {(['upcoming', 'past', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setScopeTab(tab)}
                  className={cn(
                    'rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                    scopeTab === tab
                      ? 'bg-card text-foreground shadow-[var(--shadow-xs)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh interviews"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingInterview(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Schedule Interview
            </Button>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 px-4 py-3 text-xs sm:text-sm text-foreground"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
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

      {/* Search & Filter Toolbar */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.65}
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search round, company, role, or interviewer"
            className="h-9 pl-9"
            aria-label="Search interviews"
          />
        </div>

        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
          <SelectTrigger className="h-9 w-full md:w-[150px] text-xs" aria-label="Filter by format">
            <SelectValue placeholder="All formats" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All formats</SelectItem>
            <SelectItem value="Online">Online</SelectItem>
            <SelectItem value="Phone">Phone</SelectItem>
            <SelectItem value="In-person">In-person</SelectItem>
          </SelectContent>
        </Select>

        <Select value={resultFilter} onValueChange={(v) => setResultFilter(v as typeof resultFilter)}>
          <SelectTrigger className="h-9 w-full md:w-[160px] text-xs" aria-label="Filter by result">
            <SelectValue placeholder="All results" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All results</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Passed">Passed</SelectItem>
            <SelectItem value="Failed">Failed</SelectItem>
            <SelectItem value="Rescheduled">Rescheduled</SelectItem>
            <SelectItem value="Cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as 'asc' | 'desc')}>
          <SelectTrigger className="h-9 w-full md:w-[160px] text-xs" aria-label="Sort interviews">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">Soonest first</SelectItem>
            <SelectItem value="desc">Latest first</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 text-xs text-primary"
            onClick={() => {
              setSearchQuery('')
              setTypeFilter('all')
              setResultFilter('all')
            }}
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </section>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={scopeTab === 'upcoming' ? CalendarClock : MessageSquareMore}
          title={
            interviews.length === 0
              ? 'No interviews scheduled yet'
              : `No ${scopeTab === 'all' ? 'matching' : scopeTab} interviews`
          }
          description={
            interviews.length === 0
              ? 'Schedule an interview linked to an application to keep meeting links and prep notes organized.'
              : 'Try switching tabs (Upcoming / Past / All) or clearing filters.'
          }
          action={
            interviews.length === 0 ? (
              <Button
                type="button"
                onClick={() => {
                  setEditingInterview(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="h-4 w-4" />
                Schedule First Interview
              </Button>
            ) : scopeTab !== 'all' ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setScopeTab('all')}>
                Show all interviews
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredAndSorted.map((round) => {
            const roundResult = round.result ?? 'Pending'
            return (
              <article
                key={round.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-xs)] hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/interviews/${round.id}`}
                      className="text-base font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {round.roundName}
                    </Link>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                        RESULT_BADGE[roundResult]
                      )}
                    >
                      {roundResult}
                    </span>
                    <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                      {round.interviewType}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-secondary)]">
                    <Link
                      to={`/applications/${round.applicationId}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {round.jobTitle}
                    </Link>
                    {' · '}
                    <span>{round.companyName}</span>
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono tabular-nums font-medium text-[var(--brand-teal)]">
                      {formatDateTime(round.scheduledAt)}
                    </span>
                    {round.durationMinutes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{round.durationMinutes} min</span>
                      </>
                    )}
                    {round.interviewerName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Interviewer: {round.interviewerName}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {round.meetingLink && (
                    <Button asChild variant="soft" size="sm" className="h-8 text-xs">
                      <a href={round.meetingLink} target="_blank" rel="noopener noreferrer">
                        <Video className="h-3.5 w-3.5" />
                        Join
                      </a>
                    </Button>
                  )}
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link to={`/interviews/${round.id}`}>
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setEditingInterview(round)
                      setFormOpen(true)
                    }}
                    aria-label={`Edit ${round.roundName}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeletingInterview(round)}
                    aria-label={`Delete ${round.roundName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <InterviewFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingInterview(null)
        }}
        interview={editingInterview}
        onSuccess={(saved, mode) => {
          setFeedback({
            type: 'success',
            text:
              mode === 'edit'
                ? `Updated "${saved.roundName}".`
                : `Scheduled "${saved.roundName}" for ${saved.companyName}.`,
          })
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingInterview)}
        title="Delete interview round"
        description={`Remove "${deletingInterview?.roundName}" (${deletingInterview?.companyName})? Linked notes and interview reminders will also be removed.`}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingInterview(null)
        }}
        onConfirm={async () => {
          if (deletingInterview) {
            const name = deletingInterview.roundName
            await deleteMutation.mutateAsync(deletingInterview.id)
            setFeedback({ type: 'success', text: `Deleted "${name}".` })
          }
        }}
      />
    </div>
  )
}
