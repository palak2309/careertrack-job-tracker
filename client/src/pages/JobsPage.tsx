import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  FilterX,
  LayoutGrid,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Server,
  SlidersHorizontal,
  Table2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { ImportToApplicationModal } from '@/components/jobs/ImportToApplicationModal'
import { ManualJobImportDialog } from '@/components/jobs/ManualJobImportDialog'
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
import { useCareerProfile } from '@/hooks/useCareerProfile'
import {
  useDeleteDiscoveredJob,
  useDiscoveredJobsList,
  useJobSourceStatuses,
  useMarkJobViewed,
  useToggleSaveJob,
} from '@/hooks/useJobs'
import type { EmploymentType } from '@/types'
import type {
  DiscoveredJob,
  DiscoveredWorkMode,
  JobDiscoveryFilters,
  JobSortOption,
  JobSourceKey,
} from '@/types/jobs'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'
import {
  buildFiltersFromCareerProfile,
  createDefaultJobFilters,
  filterAndSortJobs,
  paginateList,
} from '@/utils/jobDiscoveryEngine'

export function JobsPage() {
  const navigate = useNavigate()
  const { data: listResult, isLoading, isFetching, isError, error, refetch } =
    useDiscoveredJobsList()
  const { data: careerProfile } = useCareerProfile()
  const { data: sourceStatuses = [] } = useJobSourceStatuses()

  const toggleSaveMutation = useToggleSaveJob()
  const markViewedMutation = useMarkJobViewed()
  const deleteMutation = useDeleteDiscoveredJob()

  const jobs = useMemo(() => listResult?.jobs ?? [], [listResult])
  const migrationPending = Boolean(listResult?.migrationPending)

  const [referenceDate] = useState(() => new Date())
  const [filters, setFilters] = useState<JobDiscoveryFilters>(createDefaultJobFilters)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [showSourcesPanel, setShowSourcesPanel] = useState(false)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [page, setPage] = useState(1)
  const pageSize = 8

  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [importingToAppJob, setImportingToAppJob] = useState<DiscoveredJob | null>(null)
  const [deletingJob, setDeletingJob] = useState<DiscoveredJob | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const filteredAndSorted = useMemo(
    () => filterAndSortJobs(jobs, filters, careerProfile, referenceDate),
    [jobs, filters, careerProfile, referenceDate]
  )

  const { items: paginatedJobs, safePage, totalPages } = useMemo(
    () => paginateList(filteredAndSorted, page, pageSize),
    [filteredAndSorted, page]
  )

  const updateFilter = <K extends keyof JobDiscoveryFilters>(
    key: K,
    value: JobDiscoveryFilters[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const handleApplyProfileDefaults = () => {
    if (!careerProfile) return
    const defaults = buildFiltersFromCareerProfile(careerProfile)
    setFilters((prev) => ({ ...prev, ...defaults }))
    setPage(1)
    setFeedback({
      type: 'success',
      text: 'Applied Career Profile role, location, skill, and work-mode preferences to search filters.',
    })
  }

  const hasActiveFilters = Boolean(
    filters.query ||
      filters.company ||
      filters.location ||
      filters.workMode !== 'all' ||
      filters.employmentType !== 'all' ||
      filters.sourceKey !== 'all' ||
      filters.savedFilter !== 'all' ||
      filters.experienceLevel ||
      filters.requiredSkill ||
      filters.minSalary ||
      filters.maxSalary ||
      filters.postedWithinDays !== 'all' ||
      filters.deadlineBefore
  )

  const handleConfirmDelete = async () => {
    if (!deletingJob) return
    const title = deletingJob.jobTitle
    await deleteMutation.mutateAsync(deletingJob.id)
    setDeletingJob(null)
    setFeedback({
      type: 'success',
      text: `Removed "${title}" from Job Discovery.`,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            USP 3 · Multi-Source Pipeline
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
            Unified Job Discovery
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Collect opportunities from manual imports and permitted source adapters, deduplicate
            openings, filter by Career Profile preferences, and promote matches to Applications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {careerProfile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleApplyProfileDefaults}
              className="h-9"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Use Profile Defaults
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowSourcesPanel((v) => !v)}
            className="h-9"
          >
            <Server className="h-3.5 w-3.5" />
            Sources ({sourceStatuses.length || 5})
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
            Refresh
          </Button>
          <Button type="button" size="sm" onClick={() => setImportDialogOpen(true)} className="h-9">
            <Plus className="h-4 w-4" />
            Import Job
          </Button>
        </div>
      </section>

      {/* Pending Migration Notice if discovered_jobs hasn't been applied remotely */}
      {migrationPending && (
        <div className="rounded-[var(--radius-card)] border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-4 text-xs space-y-1.5">
          <p className="font-semibold text-foreground">
            Local Job Discovery Migration Ready for Review
          </p>
          <p className="text-muted-foreground leading-relaxed">
            The <span className="font-mono text-foreground">public.discovered_jobs</span> table is
            defined in{' '}
            <span className="font-mono text-foreground">
              supabase/migrations/20261228164553_unified_job_discovery.sql
            </span>{' '}
            and has not been applied to the remote database yet. Review and apply that migration to
            persist discovered jobs across sessions.
          </p>
        </div>
      )}

      {/* Source Management Panel */}
      {showSourcesPanel && (
        <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-xs)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">Job Source Management</h2>
              <p className="text-xs text-muted-foreground">
                Honest connection status for manual imports and external provider adapters (no
                scraping or simulated listings)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSourcesPanel(false)}
              className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {sourceStatuses.map((src) => (
              <div
                key={src.key}
                className="rounded-[var(--radius-control)] border border-border bg-background/70 p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{src.name}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {src.providerType}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono text-[10px]',
                      src.connectionState === 'ready_manual'
                        ? 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
                        : 'border-border bg-secondary/60 text-muted-foreground'
                    )}
                  >
                    {src.connectionState === 'ready_manual' ? 'Ready' : 'Not connected'}
                  </span>
                </div>
                <p className="text-muted-foreground leading-relaxed">{src.setupHint}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {src.supportedFeatures.map((feat) => (
                    <span
                      key={feat}
                      className="rounded border border-border bg-secondary/40 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
                <p className="font-mono text-[10px] text-muted-foreground pt-1 border-t border-border/60">
                  Last sync: {src.lastSyncedAt ?? 'Never'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm',
            feedback.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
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
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 min-w-0 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.65}
            />
            <Input
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
              placeholder="Search by job title, skills, or company…"
              className="pl-9"
              aria-label="Search jobs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.workMode}
              onValueChange={(v) => updateFilter('workMode', v as 'all' | DiscoveredWorkMode)}
            >
              <SelectTrigger className="w-[135px]">
                <SelectValue placeholder="Work Mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modes</SelectItem>
                <SelectItem value="Remote">Remote</SelectItem>
                <SelectItem value="Hybrid">Hybrid</SelectItem>
                <SelectItem value="Onsite">Onsite</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.employmentType}
              onValueChange={(v) => updateFilter('employmentType', v as 'all' | EmploymentType)}
            >
              <SelectTrigger className="w-[145px]">
                <SelectValue placeholder="Employment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Full-time">Full-time</SelectItem>
                <SelectItem value="Internship">Internship</SelectItem>
                <SelectItem value="Part-time">Part-time</SelectItem>
                <SelectItem value="Contract">Contract</SelectItem>
                <SelectItem value="Freelance">Freelance</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.sortBy}
              onValueChange={(v) => updateFilter('sortBy', v as JobSortOption)}
            >
              <SelectTrigger className="w-[165px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recently Posted</SelectItem>
                <SelectItem value="relevance">Profile Relevance</SelectItem>
                <SelectItem value="deadline">Earliest Deadline</SelectItem>
                <SelectItem value="compensation">Highest Compensation</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className="h-10"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </Button>

            <div className="inline-flex rounded-md border border-border bg-secondary/40 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={cn(
                  'rounded p-1.5 cursor-pointer',
                  viewMode === 'cards' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                )}
                aria-label="Card view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={cn(
                  'rounded p-1.5 cursor-pointer',
                  viewMode === 'table' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                )}
                aria-label="Table view"
              >
                <Table2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-border/60">
            <Input
              value={filters.company}
              onChange={(e) => updateFilter('company', e.target.value)}
              placeholder="Filter by company…"
            />
            <Input
              value={filters.location}
              onChange={(e) => updateFilter('location', e.target.value)}
              placeholder="Filter by location…"
            />
            <Input
              value={filters.requiredSkill}
              onChange={(e) => updateFilter('requiredSkill', e.target.value)}
              placeholder="Filter by skill (e.g. React)…"
            />
            <Input
              value={filters.experienceLevel}
              onChange={(e) => updateFilter('experienceLevel', e.target.value)}
              placeholder="Experience level…"
            />
            <Select
              value={filters.sourceKey}
              onValueChange={(v) => updateFilter('sourceKey', v as 'all' | JobSourceKey)}
            >
              <SelectTrigger><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="manual">Manual Import</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
                <SelectItem value="wellfound">Wellfound</SelectItem>
                <SelectItem value="internshala">Internshala</SelectItem>
                <SelectItem value="public_api">Public Feed</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filters.savedFilter}
              onValueChange={(v) => updateFilter('savedFilter', v as 'all' | 'saved' | 'unsaved')}
            >
              <SelectTrigger><SelectValue placeholder="Saved status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Opportunities</SelectItem>
                <SelectItem value="saved">Saved Only</SelectItem>
                <SelectItem value="unsaved">Unsaved Only</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filters.postedWithinDays}
              onValueChange={(v) => updateFilter('postedWithinDays', v as 'all' | '7' | '14' | '30')}
            >
              <SelectTrigger><SelectValue placeholder="Date posted" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Post Date</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="14">Last 14 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Input
                type="number"
                value={filters.minSalary}
                onChange={(e) => updateFilter('minSalary', e.target.value)}
                placeholder="Min salary"
              />
              <Input
                type="number"
                value={filters.maxSalary}
                onChange={(e) => updateFilter('maxSalary', e.target.value)}
                placeholder="Max salary"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Deadline before:</span>
                <Input
                  type="date"
                  value={filters.deadlineBefore}
                  onChange={(e) => updateFilter('deadlineBefore', e.target.value)}
                  className="w-[160px]"
                />
              </div>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFilters(createDefaultJobFilters())
                    setPage(1)
                  }}
                >
                  <FilterX className="h-3.5 w-3.5" />
                  Reset All Filters
                </Button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Listings */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
          <p className="mt-2 text-sm font-semibold text-foreground">Unable to load Job Discovery</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {error instanceof Error ? error.message : 'An unexpected error occurred.'}
          </p>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No opportunities in Job Discovery yet"
          description="Use Import Job to add openings by URL or manually, save roles for later, and promote them into your Applications pipeline."
          action={
            <Button type="button" size="sm" onClick={() => setImportDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Import First Job
            </Button>
          }
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching opportunities"
          description="Try broadening your filters or resetting search keywords."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilters(createDefaultJobFilters())}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <section className="space-y-4">
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedJobs.map((job) => (
                <article
                  key={job.id}
                  className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-xs)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {job.sourceLabel}
                          </span>
                          {job.isViewed && (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                              <Eye className="h-3 w-3" />
                              Viewed
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/jobs/${job.id}`}
                          className="block text-base font-semibold text-foreground hover:text-[var(--brand-primary)] transition-colors"
                        >
                          {job.jobTitle}
                        </Link>
                        <p className="text-xs font-medium text-muted-foreground">
                          {job.companyName}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void toggleSaveMutation.mutateAsync({
                            jobId: job.id,
                            isSaved: !job.isSaved,
                          })
                        }
                        className={cn(
                          'rounded-md border p-2 transition-colors cursor-pointer shrink-0',
                          job.isSaved
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]'
                            : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                        aria-label={job.isSaved ? 'Unsave job' : 'Save job'}
                      >
                        <Bookmark className={cn('h-4 w-4', job.isSaved && 'fill-current')} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{job.workMode}</span>
                      <span>·</span>
                      <span>{job.employmentType}</span>
                      {job.location && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {job.location}
                          </span>
                        </>
                      )}
                      {job.salaryDisplay && (
                        <>
                          <span>·</span>
                          <span className="font-mono font-medium text-foreground">
                            {job.salaryDisplay}
                          </span>
                        </>
                      )}
                    </div>

                    {job.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {job.requiredSkills.slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-border bg-secondary/40 px-2 py-0.5 font-mono text-[10px] text-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/70">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Posted {formatShortDate(job.postedAt || job.createdAt)}
                      {job.applicationDeadline
                        ? ` · Due ${formatShortDate(job.applicationDeadline)}`
                        : ''}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!job.isViewed) void markViewedMutation.mutate(job.id)
                        }}
                      >
                        <Link to={`/jobs/${job.id}`}>
                          Details
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {job.importedApplicationId ? (
                        <Button asChild variant="soft" size="sm">
                          <Link to={`/applications/${job.importedApplicationId}`}>
                            <Briefcase className="h-3.5 w-3.5" />
                            View Application
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setImportingToAppJob(job)}
                        >
                          Import to Apps
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setDeletingJob(job)}
                        aria-label={`Delete ${job.jobTitle}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-xs)]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/40 text-[11px] font-mono uppercase tracking-[0.08em] text-muted-foreground">
                    <th className="py-3 px-4 font-medium">Role &amp; Company</th>
                    <th className="py-3 px-4 font-medium">Mode &amp; Type</th>
                    <th className="py-3 px-4 font-medium">Compensation</th>
                    <th className="py-3 px-4 font-medium">Source</th>
                    <th className="py-3 px-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {paginatedJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-secondary/20">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="font-semibold text-foreground hover:text-[var(--brand-primary)]"
                        >
                          {job.jobTitle}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {job.companyName}
                          {job.location ? ` · ${job.location}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground">
                        {job.workMode} · {job.employmentType}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">
                        {job.salaryDisplay || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground">
                        {job.sourceLabel}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {job.jobUrl && (
                            <Button asChild variant="outline" size="sm">
                              <a href={job.jobUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                          {job.importedApplicationId ? (
                            <Button asChild variant="soft" size="sm">
                              <Link to={`/applications/${job.importedApplicationId}`}>App</Link>
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setImportingToAppJob(job)}
                            >
                              Import
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                Page {safePage} of {totalPages} ({filteredAndSorted.length} listings)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      <ManualJobImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        existingJobs={jobs}
        onSuccess={(saved) =>
          setFeedback({
            type: 'success',
            text: `Saved "${saved.jobTitle}" at ${saved.companyName} to Job Discovery.`,
          })
        }
      />

      <ImportToApplicationModal
        open={Boolean(importingToAppJob)}
        onOpenChange={(open) => {
          if (!open) setImportingToAppJob(null)
        }}
        job={importingToAppJob}
        onImported={(created) => {
          setFeedback({
            type: 'success',
            text: `Imported "${created.jobTitle}" into Applications.`,
          })
          navigate(`/applications/${created.id}`)
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingJob)}
        onOpenChange={(open) => {
          if (!open) setDeletingJob(null)
        }}
        title="Remove Opportunity"
        description={
          deletingJob
            ? `Remove "${deletingJob.jobTitle}" at ${deletingJob.companyName} from Job Discovery? Any already-imported Application record will be preserved.`
            : ''
        }
        isPending={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
