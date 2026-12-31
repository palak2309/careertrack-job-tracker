import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FilterX,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { RecruiterFormDialog } from '@/components/recruiters/RecruiterFormDialog'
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
import { useCompaniesList } from '@/hooks/useCompanies'
import { useDeleteRecruiter, useRecruitersList } from '@/hooks/useRecruiters'
import type { RecruiterContact } from '@/types'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'

export function RecruitersPage() {
  const { data: items = [], isLoading, isFetching, isError, error, refetch } = useRecruitersList()
  const { data: companies = [] } = useCompaniesList()
  const deleteMutation = useDeleteRecruiter()

  const [searchQuery, setSearchQuery] = useState('')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'name' | 'lastContacted' | 'applications'>('name')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const [formOpen, setFormOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<RecruiterContact | null>(null)
  const [deletingContact, setDeletingContact] = useState<RecruiterContact | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = items.filter(({ contact }) => {
      if (companyFilter !== 'all') {
        if (companyFilter === 'unassigned' && contact.companyId) return false
        if (companyFilter !== 'unassigned' && contact.companyId !== companyFilter) return false
      }
      if (!q) return true
      return (
        contact.name.toLowerCase().includes(q) ||
        (contact.designation ?? '').toLowerCase().includes(q) ||
        (contact.email ?? '').toLowerCase().includes(q) ||
        (contact.companyName ?? '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'applications') {
        return b.applicationsCount - a.applicationsCount
      }
      if (sortBy === 'lastContacted') {
        return (b.contact.lastContactedAt ?? '').localeCompare(a.contact.lastContactedAt ?? '')
      }
      return a.contact.name.localeCompare(b.contact.name)
    })
  }, [items, companyFilter, searchQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage])

  const hasFilters = Boolean(searchQuery.trim() || companyFilter !== 'all')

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
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load contacts</h2>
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
              {items.length} saved {items.length === 1 ? 'contact' : 'contacts'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Recruiter Contacts
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Maintain recruiter relationships, outreach dates, and role associations.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh contacts"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingContact(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add Contact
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
            placeholder="Search name, role, email, or company"
            className="h-9 pl-9"
            aria-label="Search contacts"
          />
        </div>

        <Select
          value={companyFilter}
          onValueChange={(v) => {
            setCompanyFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-9 w-full sm:w-[200px] text-xs" aria-label="Filter by company">
            <SelectValue placeholder="All companies" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All companies</SelectItem>
            <SelectItem value="unassigned">No company linked</SelectItem>
            {companies.map(({ company }) => (
              <SelectItem key={company.id} value={company.id}>
                {company.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="h-9 w-full sm:w-[175px] text-xs" aria-label="Sort contacts">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name (A–Z)</SelectItem>
            <SelectItem value="lastContacted">Recent contact</SelectItem>
            <SelectItem value="applications">Most roles linked</SelectItem>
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
              setCompanyFilter('all')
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
          icon={Users}
          title="No recruiter contacts yet"
          description="Save hiring managers, campus recruiters, and referrals to track outreach and link relevant applications."
          action={
            <Button
              type="button"
              onClick={() => {
                setEditingContact(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add First Contact
            </Button>
          }
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No matching contacts"
          description="Try clearing or adjusting your contact search criteria."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('')
                setCompanyFilter('all')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-xs)] overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/45 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Reach</th>
                  <th className="px-4 py-3 font-medium">Last Contacted</th>
                  <th className="px-4 py-3 font-medium">Roles</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/75">
                {paginated.map(({ contact, applicationsCount }) => (
                  <tr key={contact.id} className="hover:bg-secondary/35 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/recruiters/${contact.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline block"
                      >
                        {contact.name}
                      </Link>
                      {contact.designation && (
                        <p className="text-xs text-muted-foreground">{contact.designation}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {contact.companyId && contact.companyName ? (
                        <Link
                          to={`/companies/${contact.companyId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {contact.companyName}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                        {contact.email && (
                          <a
                            href={`mailto:${contact.email}`}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                            title={contact.email}
                          >
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="truncate max-w-[160px]">{contact.email}</span>
                          </a>
                        )}
                        {contact.phone && (
                          <a
                            href={`tel:${contact.phone}`}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                            title={contact.phone}
                          >
                            <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                          </a>
                        )}
                        {contact.linkedinUrl && (
                          <a
                            href={contact.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                            aria-label={`${contact.name} LinkedIn`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {!contact.email && !contact.phone && !contact.linkedinUrl && '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                      {formatShortDate(contact.lastContactedAt)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-foreground">
                      {applicationsCount}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                          <Link to={`/recruiters/${contact.id}`} aria-label={`View ${contact.name}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingContact(contact)
                            setFormOpen(true)
                          }}
                          aria-label={`Edit ${contact.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeletingContact(contact)}
                          aria-label={`Delete ${contact.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-border md:hidden">
            {paginated.map(({ contact, applicationsCount }) => (
              <div key={contact.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/recruiters/${contact.id}`}
                      className="text-sm font-semibold text-foreground hover:text-primary hover:underline truncate block"
                    >
                      {contact.name}
                    </Link>
                    <p className="text-xs text-muted-foreground truncate">
                      {[contact.designation, contact.companyName].filter(Boolean).join(' · ') ||
                        'Recruiter contact'}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                    {applicationsCount} roles
                  </span>
                </div>

                {contact.email && (
                  <p className="text-xs text-[var(--text-secondary)] truncate">{contact.email}</p>
                )}

                <div className="flex items-center justify-end gap-1 pt-1">
                  <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                    <Link to={`/recruiters/${contact.id}`}>Details</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setEditingContact(contact)
                      setFormOpen(true)
                    }}
                    aria-label={`Edit ${contact.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => setDeletingContact(contact)}
                    aria-label={`Delete ${contact.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border bg-secondary/30 px-4 py-3 text-xs text-muted-foreground">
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
        </div>
      )}

      <RecruiterFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingContact(null)
        }}
        contact={editingContact}
        onSuccess={(saved, mode) => {
          setFeedback({
            type: 'success',
            text:
              mode === 'edit'
                ? `Updated contact "${saved.name}".`
                : `Added "${saved.name}" to your recruiter directory.`,
          })
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingContact)}
        title="Delete recruiter contact"
        description={`Delete "${deletingContact?.name}"? Associated applications and reminders will remain with contact reference cleared.`}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingContact(null)
        }}
        onConfirm={async () => {
          if (deletingContact) {
            const name = deletingContact.name
            await deleteMutation.mutateAsync(deletingContact.id)
            setFeedback({ type: 'success', text: `Deleted "${name}".` })
          }
        }}
      />
    </div>
  )
}
