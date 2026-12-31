import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilterX,
  Globe,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { CompanyFormDialog } from '@/components/companies/CompanyFormDialog'
import { EmptyState } from '@/components/dashboard/EmptyState'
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
import { useCompaniesList, useDeleteCompany } from '@/hooks/useCompanies'
import type { CompanyRecord } from '@/types'
import { cn } from '@/utils/cn'

export function CompaniesPage() {
  const { data: items = [], isLoading, isFetching, isError, error, refetch } = useCompaniesList()
  const deleteMutation = useDeleteCompany()

  const [searchQuery, setSearchQuery] = useState('')
  const [industryFilter, setIndustryFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'name' | 'applications' | 'updatedAt'>('name')
  const [page, setPage] = useState(1)
  const pageSize = 9

  const [formOpen, setFormOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<CompanyRecord | null>(null)
  const [deletingCompany, setDeletingCompany] = useState<CompanyRecord | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const industries = useMemo(() => {
    const unique = new Set<string>()
    for (const item of items) {
      if (item.company.industry?.trim()) {
        unique.add(item.company.industry.trim())
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b))
  }, [items])

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = items.filter(({ company }) => {
      if (industryFilter !== 'all' && (company.industry || '') !== industryFilter) return false
      if (!q) return true
      return (
        company.name.toLowerCase().includes(q) ||
        (company.industry ?? '').toLowerCase().includes(q) ||
        (company.location ?? '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'applications') {
        const diff = b.applicationsCount - a.applicationsCount
        return diff !== 0 ? diff : a.company.name.localeCompare(b.company.name)
      }
      if (sortBy === 'updatedAt') {
        return b.company.updatedAt.localeCompare(a.company.updatedAt)
      }
      return a.company.name.localeCompare(b.company.name)
    })
  }, [items, industryFilter, searchQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage])

  const hasFilters = Boolean(searchQuery.trim() || industryFilter !== 'all')

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-44 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load companies</h2>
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {items.length} target {items.length === 1 ? 'organization' : 'organizations'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Company Directory
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Organize target employers, track per-company pipeline volume, and store research notes.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh companies"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingCompany(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add Company
            </Button>
          </div>
        </div>
      </section>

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
          <div className="flex items-center gap-2">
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
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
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
            placeholder="Search company name, industry, or location"
            className="h-9 pl-9"
            aria-label="Search companies"
          />
        </div>

        <Select
          value={industryFilter}
          onValueChange={(v) => {
            setIndustryFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-9 w-full sm:w-[190px] text-xs" aria-label="Filter by industry">
            <SelectValue placeholder="All industries" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All industries</SelectItem>
            {industries.map((ind) => (
              <SelectItem key={ind} value={ind}>
                {ind}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs" aria-label="Sort companies">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name (A–Z)</SelectItem>
            <SelectItem value="applications">Most applications</SelectItem>
            <SelectItem value="updatedAt">Recently updated</SelectItem>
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
              setIndustryFilter('all')
              setPage(1)
            }}
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </section>

      {items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies added yet"
          description="Add companies you are targeting to group related applications, contacts, and interview prep notes."
          action={
            <Button
              type="button"
              onClick={() => {
                setEditingCompany(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add First Company
            </Button>
          }
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No matching companies"
          description="Try clearing or adjusting your company search and industry filter."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('')
                setIndustryFilter('all')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map(({ company, applicationsCount, activeCount, interviewsCount, offersCount }) => (
              <article
                key={company.id}
                className="flex flex-col justify-between rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/companies/${company.id}`}
                        className="font-display text-lg font-semibold tracking-tight text-foreground hover:text-primary hover:underline truncate block"
                      >
                        {company.name}
                      </Link>
                      {company.industry && (
                        <p className="mt-0.5 text-xs text-muted-foreground truncate">
                          {company.industry}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditingCompany(company)
                          setFormOpen(true)
                        }}
                        aria-label={`Edit ${company.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeletingCompany(company)}
                        aria-label={`Delete ${company.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                    {company.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        {company.location}
                      </span>
                    )}
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Website
                      </a>
                    )}
                  </div>

                  {company.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {company.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-border/75 pt-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                    <span>{applicationsCount} apps</span>
                    <span>{activeCount} active</span>
                    {interviewsCount > 0 && <span>{interviewsCount} interviews</span>}
                    {offersCount > 0 && (
                      <span className="text-[var(--brand-teal)]">{offersCount} offers</span>
                    )}
                  </div>
                  <Link
                    to={`/companies/${company.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Dossier
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-[var(--radius-card)] border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <span className="font-mono tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <CompanyFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingCompany(null)
        }}
        company={editingCompany}
        onSuccess={(saved, mode) => {
          setFeedback({
            type: 'success',
            text:
              mode === 'edit'
                ? `Updated "${saved.name}".`
                : `Added "${saved.name}" to your company directory.`,
          })
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingCompany)}
        title="Delete company"
        description={`Delete "${deletingCompany?.name}"? Linked job applications and contacts will remain in your workspace with their company reference cleared.`}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingCompany(null)
        }}
        onConfirm={async () => {
          if (deletingCompany) {
            const name = deletingCompany.name
            await deleteMutation.mutateAsync(deletingCompany.id)
            setFeedback({ type: 'success', text: `Deleted "${name}".` })
          }
        }}
      />
    </div>
  )
}
