import { useMemo, useState } from 'react'
import {
  AlertCircle,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  FilterX,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { ReminderFormDialog } from '@/components/reminders/ReminderFormDialog'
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
import {
  useDeleteReminder,
  useRemindersList,
  useSetReminderStatus,
} from '@/hooks/useReminders'
import { DB_REMINDER_TYPES } from '@/services/remindersService'
import type {
  DbReminderTypeValue,
  Reminder,
  ReminderPriority,
  ReminderStatusValue,
} from '@/types'
import { cn } from '@/utils/cn'
import { formatDateTime } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES } from '@/utils/statusStyles'

const PRIORITY_RANK: Record<ReminderPriority, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
}

export function RemindersPage() {
  const { data: reminders = [], isLoading, isFetching, isError, error, refetch } =
    useRemindersList()
  const statusMutation = useSetReminderStatus()
  const deleteMutation = useDeleteReminder()

  const [statusTab, setStatusTab] = useState<'Pending' | 'Completed' | 'Dismissed' | 'all'>(
    'Pending'
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | DbReminderTypeValue>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | ReminderPriority>('all')
  const [sortBy, setSortBy] = useState<'dueAt' | 'priority'>('dueAt')

  const [formOpen, setFormOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null)
  const [deletingReminder, setDeletingReminder] = useState<Reminder | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const [nowTimestamp] = useState(() => Date.now())

  const overdueCount = useMemo(
    () =>
      reminders.filter(
        (r) => r.status === 'Pending' && new Date(r.dueAt).getTime() < nowTimestamp
      ).length,
    [reminders, nowTimestamp]
  )

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const filtered = reminders.filter((r) => {
      if (statusTab !== 'all' && r.status !== statusTab) return false
      if (typeFilter !== 'all' && r.dbType !== typeFilter) return false
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false
      if (!q) return true
      return (
        r.title.toLowerCase().includes(q) ||
        (r.notes ?? '').toLowerCase().includes(q) ||
        (r.companyName ?? '').toLowerCase().includes(q) ||
        (r.applicationTitle ?? '').toLowerCase().includes(q) ||
        (r.contactName ?? '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
        if (diff !== 0) return diff
      }
      return a.dueAt.localeCompare(b.dueAt)
    })
  }, [priorityFilter, reminders, searchQuery, sortBy, statusTab, typeFilter])

  const handleQuickStatus = async (reminder: Reminder, nextStatus: ReminderStatusValue) => {
    if (statusMutation.isPending) return
    await statusMutation.mutateAsync({ id: reminder.id, status: nextStatus })
    setFeedback({
      type: 'success',
      text: `Marked "${reminder.title}" as ${nextStatus.toLowerCase()}.`,
    })
  }

  const hasFilters = Boolean(
    searchQuery.trim() || typeFilter !== 'all' || priorityFilter !== 'all'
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
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load reminders</h2>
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
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="tabular-nums">
                {reminders.filter((r) => r.status === 'Pending').length} pending
              </span>
              {overdueCount > 0 && (
                <span className="rounded border border-destructive/35 bg-destructive/10 px-2 py-0.5 font-medium text-destructive tabular-nums">
                  {overdueCount} overdue
                </span>
              )}
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Reminders &amp; Follow-ups
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Stay ahead of application deadlines, follow-up emails, and interview prep checkpoints.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-secondary/60 p-1">
              {(['Pending', 'Completed', 'Dismissed', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={cn(
                    'rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                    statusTab === tab
                      ? 'bg-card text-foreground shadow-[var(--shadow-xs)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab === 'all' ? 'All' : tab}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh reminders"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingReminder(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              New Reminder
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
            placeholder="Search reminders, companies, or notes"
            className="h-9 pl-9"
            aria-label="Search reminders"
          />
        </div>

        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
          <SelectTrigger className="h-9 w-full md:w-[190px] text-xs" aria-label="Filter by type">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All reminder types</SelectItem>
            {DB_REMINDER_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={priorityFilter}
          onValueChange={(v) => setPriorityFilter(v as typeof priorityFilter)}
        >
          <SelectTrigger className="h-9 w-full md:w-[140px] text-xs" aria-label="Filter by priority">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'dueAt' | 'priority')}>
          <SelectTrigger className="h-9 w-full md:w-[155px] text-xs" aria-label="Sort reminders">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dueAt">Due date</SelectItem>
            <SelectItem value="priority">Priority (High first)</SelectItem>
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
              setPriorityFilter('all')
            }}
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </section>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title={
            reminders.length === 0
              ? 'No reminders scheduled'
              : `No ${statusTab === 'all' ? 'matching' : statusTab.toLowerCase()} reminders`
          }
          description={
            reminders.length === 0
              ? 'Create a reminder to track follow-ups, recruiter outreach, and deadlines.'
              : 'Try switching tabs or clearing your active filters.'
          }
          action={
            reminders.length === 0 ? (
              <Button
                type="button"
                onClick={() => {
                  setEditingReminder(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="h-4 w-4" />
                Create First Reminder
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredAndSorted.map((rem) => {
            const isOverdue =
              rem.status === 'Pending' && new Date(rem.dueAt).getTime() < nowTimestamp
            return (
              <article
                key={rem.id}
                className={cn(
                  'flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[var(--radius-card)] border p-4 sm:p-5 shadow-[var(--shadow-xs)] transition-colors',
                  isOverdue
                    ? 'border-destructive/40 bg-destructive/[0.03]'
                    : 'border-border bg-card'
                )}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={cn(
                        'text-sm sm:text-base font-semibold text-foreground',
                        rem.status === 'Completed' && 'line-through text-muted-foreground'
                      )}
                    >
                      {rem.title}
                    </h3>
                    <span
                      className={cn(
                        'inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium',
                        PRIORITY_BADGE_STYLES[rem.priority]
                      )}
                    >
                      {rem.priority}
                    </span>
                    <span className="rounded border border-border bg-secondary px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {rem.dbType}
                    </span>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 rounded border border-destructive/40 bg-destructive/10 px-2 py-0.5 font-mono text-[10px] font-medium text-destructive">
                        <Clock className="h-3 w-3" />
                        Overdue
                      </span>
                    )}
                  </div>

                  {(rem.applicationId || rem.contactName) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                      {rem.applicationId && rem.applicationTitle && (
                        <Link
                          to={`/applications/${rem.applicationId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {rem.applicationTitle}
                          {rem.companyName ? ` · ${rem.companyName}` : ''}
                        </Link>
                      )}
                      {rem.contactId && rem.contactName && (
                        <Link
                          to={`/recruiters/${rem.contactId}`}
                          className="text-primary hover:underline"
                        >
                          Contact: {rem.contactName}
                        </Link>
                      )}
                    </div>
                  )}

                  {rem.notes && (
                    <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-wrap">
                      {rem.notes}
                    </p>
                  )}

                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    Due {formatDateTime(rem.dueAt)}
                    {rem.status === 'Completed' && rem.completedAt
                      ? ` · Completed ${formatDateTime(rem.completedAt)}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {rem.status === 'Pending' ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-[var(--brand-teal)]"
                        onClick={() => void handleQuickStatus(rem, 'Completed')}
                        disabled={statusMutation.isPending}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Complete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-muted-foreground"
                        onClick={() => void handleQuickStatus(rem, 'Dismissed')}
                        disabled={statusMutation.isPending}
                        title="Dismiss reminder"
                      >
                        <BellOff className="h-3.5 w-3.5" />
                        Dismiss
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => void handleQuickStatus(rem, 'Pending')}
                      disabled={statusMutation.isPending}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setEditingReminder(rem)
                      setFormOpen(true)
                    }}
                    aria-label={`Edit ${rem.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeletingReminder(rem)}
                    aria-label={`Delete ${rem.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ReminderFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingReminder(null)
        }}
        reminder={editingReminder}
        onSuccess={(saved, mode) => {
          setFeedback({
            type: 'success',
            text:
              mode === 'edit'
                ? `Updated reminder "${saved.title}".`
                : `Created reminder "${saved.title}".`,
          })
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingReminder)}
        title="Delete reminder"
        description={`Remove "${deletingReminder?.title}"? This action cannot be undone.`}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingReminder(null)
        }}
        onConfirm={async () => {
          if (deletingReminder) {
            const title = deletingReminder.title
            await deleteMutation.mutateAsync(deletingReminder.id)
            setFeedback({ type: 'success', text: `Deleted "${title}".` })
          }
        }}
      />
    </div>
  )
}
