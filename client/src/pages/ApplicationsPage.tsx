import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowDownUp,
  Briefcase,
  CheckCircle2,
  Columns3,
  FilterX,
  Plus,
  RefreshCw,
  Search,
  Table2,
  X,
} from 'lucide-react'
import { ApplicationFormDialog } from '@/components/applications/ApplicationFormDialog'
import { ApplicationsKanban } from '@/components/applications/ApplicationsKanban'
import {
  ApplicationsTable,
  type SortDirection,
  type SortField,
} from '@/components/applications/ApplicationsTable'
import { DeleteApplicationDialog } from '@/components/applications/DeleteApplicationDialog'
import { EmptyState } from '@/components/dashboard/EmptyState'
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
  useApplicationsList,
  useUpdateApplicationStatus,
} from '@/hooks/useApplications'
import {
  APPLICATION_STATUSES,
  type ApplicationPriority,
  type ApplicationStatus,
  type EmploymentType,
  type JobApplication,
  type WorkMode,
} from '@/types'
import { cn } from '@/utils/cn'

const PRIORITY_RANK: Record<ApplicationPriority, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
}

const STATUS_RANK: Record<ApplicationStatus, number> = APPLICATION_STATUSES.reduce(
  (acc, status, idx) => {
    acc[status] = idx
    return acc
  },
  {} as Record<ApplicationStatus, number>
)

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeView = searchParams.get('view') === 'kanban' ? 'kanban' : 'table'

  const { data: applications = [], isLoading, isFetching, isError, error, refetch } =
    useApplicationsList()
  const statusMutation = useUpdateApplicationStatus()

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all')
  const [workModeFilter, setWorkModeFilter] = useState<'all' | WorkMode>('all')
  const [employmentFilter, setEmploymentFilter] = useState<'all' | EmploymentType>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | ApplicationPriority>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Sorting & pagination state
  const [sortField, setSortField] = useState<SortField>('applicationDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Modal & feedback state
  const [formOpen, setFormOpen] = useState(false)
  const [editingApplication, setEditingApplication] = useState<JobApplication | null>(null)
  const [deletingApplication, setDeletingApplication] = useState<JobApplication | null>(null)
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const setViewMode = (view: 'table' | 'kanban') => {
    const next = new URLSearchParams(searchParams)
    if (view === 'kanban') {
      next.set('view', 'kanban')
    } else {
      next.delete('view')
    }
    setSearchParams(next, { replace: true })
  }

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      statusFilter !== 'all' ||
      workModeFilter !== 'all' ||
      employmentFilter !== 'all' ||
      priorityFilter !== 'all' ||
      dateFrom ||
      dateTo
  )

  const resetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setWorkModeFilter('all')
    setEmploymentFilter('all')
    setPriorityFilter('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const filtered = applications.filter((app) => {
      if (query) {
        const matchCompany = app.companyName.toLowerCase().includes(query)
        const matchTitle = app.jobTitle.toLowerCase().includes(query)
        if (!matchCompany && !matchTitle) return false
      }
      if (statusFilter !== 'all' && app.status !== statusFilter) return false
      if (workModeFilter !== 'all' && app.workMode !== workModeFilter) return false
      if (employmentFilter !== 'all' && app.employmentType !== employmentFilter) return false
      if (priorityFilter !== 'all' && app.priority !== priorityFilter) return false
      if (dateFrom && app.applicationDate < dateFrom) return false
      if (dateTo && app.applicationDate > dateTo) return false
      return true
    })

    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortField === 'applicationDate') {
        cmp = (a.applicationDate || '').localeCompare(b.applicationDate || '')
      } else if (sortField === 'companyName') {
        cmp = a.companyName.localeCompare(b.companyName)
      } else if (sortField === 'status') {
        cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status]
      } else if (sortField === 'priority') {
        cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      }

      if (cmp === 0) {
        cmp = a.createdAt.localeCompare(b.createdAt)
      }

      return sortDirection === 'asc' ? cmp : -cmp
    })
  }, [
    applications,
    searchQuery,
    statusFilter,
    workModeFilter,
    employmentFilter,
    priorityFilter,
    dateFrom,
    dateTo,
    sortField,
    sortDirection,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedApplications = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage, pageSize])

  const handleSortToggle = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection(field === 'companyName' || field === 'status' ? 'asc' : 'desc')
    }
    setPage(1)
  }

  const handleStatusChange = async (app: JobApplication, nextStatus: ApplicationStatus) => {
    if (app.status === nextStatus || updatingStatusId) return
    setFeedback(null)
    setUpdatingStatusId(app.id)

    try {
      await statusMutation.mutateAsync({
        id: app.id,
        fromStatus: app.status,
        toStatus: nextStatus,
      })
      setFeedback({
        type: 'success',
        text: `Moved "${app.jobTitle}" at ${app.companyName} from ${app.status} to ${nextStatus}.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update application status.',
      })
    } finally {
      setUpdatingStatusId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-20 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-96 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" strokeWidth={1.65} />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load applications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'An unexpected database error occurred.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" strokeWidth={1.65} />
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {applications.length} tracked {applications.length === 1 ? 'opportunity' : 'opportunities'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Applications Pipeline
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Track every application stage, manage status transitions, and preserve audit history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-[var(--radius-control)] border border-border bg-secondary/60 p-1"
              role="group"
              aria-label="View mode"
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  activeView === 'table'
                    ? 'bg-card text-foreground shadow-[var(--shadow-xs)]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Table2 className="h-3.5 w-3.5" strokeWidth={1.65} />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  activeView === 'kanban'
                    ? 'bg-card text-foreground shadow-[var(--shadow-xs)]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Columns3 className="h-3.5 w-3.5" strokeWidth={1.65} />
                Kanban
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh applications"
              title="Refresh applications"
            >
              <RefreshCw
                className={cn('h-4 w-4', isFetching && 'animate-spin')}
                strokeWidth={1.65}
              />
            </Button>

            <Button
              type="button"
              onClick={() => {
                setEditingApplication(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Add Application
            </Button>
          </div>
        </div>
      </section>

      {/* Feedback alert */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-xs sm:text-sm',
            feedback.type === 'error'
              ? 'border-destructive/35 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 text-foreground'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[var(--brand-teal)]"
                strokeWidth={1.75}
              />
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

      {/* Search, Filters & Sort Toolbar */}
      <section
        aria-label="Filter and sort applications"
        className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.65}
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search company or job title"
              className="pl-9 h-9"
              aria-label="Search applications by company or job title"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as 'all' | ApplicationStatus)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 text-xs" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={workModeFilter}
            onValueChange={(v) => {
              setWorkModeFilter(v as 'all' | WorkMode)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 text-xs" aria-label="Filter by work mode">
              <SelectValue placeholder="Work mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All work modes</SelectItem>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
              <SelectItem value="On-site">On-site</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={employmentFilter}
            onValueChange={(v) => {
              setEmploymentFilter(v as 'all' | EmploymentType)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 text-xs" aria-label="Filter by employment type">
              <SelectValue placeholder="Employment type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All job types</SelectItem>
              <SelectItem value="Internship">Internship</SelectItem>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={priorityFilter}
            onValueChange={(v) => {
              setPriorityFilter(v as 'all' | ApplicationPriority)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 text-xs" aria-label="Filter by priority">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Applied date:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value)
                setPage(1)
              }}
              className="h-8 w-[142px] text-xs"
              aria-label="Applied date from"
            />
            <span>to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setPage(1)
              }}
              className="h-8 w-[142px] text-xs"
              aria-label="Applied date to"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>Sort:</span>
              <Select
                value={sortField}
                onValueChange={(v) => {
                  setSortField(v as SortField)
                  setPage(1)
                }}
              >
                <SelectTrigger className="h-8 w-[148px] text-xs" aria-label="Sort field">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="applicationDate">Application Date</SelectItem>
                  <SelectItem value="companyName">Company</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                aria-label={`Sort direction ${sortDirection === 'asc' ? 'ascending' : 'descending'}`}
              >
                <ArrowDownUp className="h-3.5 w-3.5" />
                {sortDirection === 'asc' ? 'Asc' : 'Desc'}
              </Button>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 text-xs text-primary"
                onClick={resetFilters}
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear filters
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      {applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications tracked yet"
          description="Add your first internship or job application to manage stages in table or Kanban view."
          action={
            <Button
              type="button"
              onClick={() => {
                setEditingApplication(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Add First Application
            </Button>
          }
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No matching applications"
          description="No opportunities match your active search and filter criteria."
          action={
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          }
        />
      ) : activeView === 'kanban' ? (
        <ApplicationsKanban
          applications={filteredAndSorted}
          updatingStatusId={updatingStatusId}
          onStatusChange={(app, nextStatus) => void handleStatusChange(app, nextStatus)}
          onInvalidTransition={(msg) => setFeedback({ type: 'error', text: msg })}
          onEdit={(app) => {
            setEditingApplication(app)
            setFormOpen(true)
          }}
          onDelete={(app) => setDeletingApplication(app)}
        />
      ) : (
        <ApplicationsTable
          applications={paginatedApplications}
          totalCount={filteredAndSorted.length}
          page={safePage}
          pageSize={pageSize}
          totalPages={totalPages}
          sortField={sortField}
          sortDirection={sortDirection}
          updatingStatusId={updatingStatusId}
          onSortChange={handleSortToggle}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize)
            setPage(1)
          }}
          onStatusChange={(app, nextStatus) => void handleStatusChange(app, nextStatus)}
          onEdit={(app) => {
            setEditingApplication(app)
            setFormOpen(true)
          }}
          onDelete={(app) => setDeletingApplication(app)}
        />
      )}

      {/* Create / Edit Modal */}
      <ApplicationFormDialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen)
          if (!nextOpen) setEditingApplication(null)
        }}
        application={editingApplication}
        onSuccess={(saved, mode) => {
          setFeedback({
            type: 'success',
            text:
              mode === 'edit'
                ? `Updated "${saved.jobTitle}" at ${saved.companyName}.`
                : `Added "${saved.jobTitle}" at ${saved.companyName}.`,
          })
        }}
      />

      {/* Delete Confirmation Modal */}
      <DeleteApplicationDialog
        application={deletingApplication}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeletingApplication(null)
        }}
        onDeleted={(deleted) => {
          setFeedback({
            type: 'success',
            text: `Deleted "${deleted.jobTitle}" at ${deleted.companyName}.`,
          })
        }}
      />
    </div>
  )
}
