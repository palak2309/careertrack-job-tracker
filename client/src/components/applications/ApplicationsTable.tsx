import { ArrowUpDown, ChevronLeft, ChevronRight, Eye, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ApplicationStatus, JobApplication } from '@/types'
import { getValidNextStatuses } from '@/utils/applicationTransitions'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES, STATUS_BADGE_STYLES } from '@/utils/statusStyles'

export type SortField = 'applicationDate' | 'companyName' | 'status' | 'priority'
export type SortDirection = 'asc' | 'desc'

interface ApplicationsTableProps {
  applications: JobApplication[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  sortField: SortField
  sortDirection: SortDirection
  updatingStatusId: string | null
  onSortChange: (field: SortField) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onStatusChange: (app: JobApplication, nextStatus: ApplicationStatus) => void
  onEdit: (app: JobApplication) => void
  onDelete: (app: JobApplication) => void
}

function SortableHeader({
  label,
  field,
  activeField,
  direction,
  onClick,
}: {
  label: string
  field: SortField
  activeField: SortField
  direction: SortDirection
  onClick: (field: SortField) => void
}) {
  const isActive = activeField === field
  return (
    <button
      type="button"
      onClick={() => onClick(field)}
      className={cn(
        'inline-flex items-center gap-1.5 text-left text-xs font-medium transition-colors cursor-pointer',
        isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <span>{label}</span>
      <ArrowUpDown
        className={cn(
          'h-3.5 w-3.5 transition-transform',
          isActive && direction === 'asc' ? 'text-primary rotate-180' : isActive ? 'text-primary' : 'opacity-60'
        )}
        strokeWidth={1.65}
      />
    </button>
  )
}

export function ApplicationsTable({
  applications,
  totalCount,
  page,
  pageSize,
  totalPages,
  sortField,
  sortDirection,
  updatingStatusId,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  onStatusChange,
  onEdit,
  onDelete,
}: ApplicationsTableProps) {
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = Math.min(totalCount, page * pageSize)

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-xs)] overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/45 text-left">
              <th className="px-4 py-3 font-medium">
                <SortableHeader
                  label="Company"
                  field="companyName"
                  activeField={sortField}
                  direction={sortDirection}
                  onClick={onSortChange}
                />
              </th>
              <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Role</th>
              <th className="px-4 py-3 font-medium">
                <SortableHeader
                  label="Applied"
                  field="applicationDate"
                  activeField={sortField}
                  direction={sortDirection}
                  onClick={onSortChange}
                />
              </th>
              <th className="px-4 py-3 font-medium">
                <SortableHeader
                  label="Status"
                  field="status"
                  activeField={sortField}
                  direction={sortDirection}
                  onClick={onSortChange}
                />
              </th>
              <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Work / Type</th>
              <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Compensation</th>
              <th className="px-4 py-3 font-medium">
                <SortableHeader
                  label="Priority"
                  field="priority"
                  activeField={sortField}
                  direction={sortDirection}
                  onClick={onSortChange}
                />
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/75">
            {applications.map((app) => {
              const validStatuses: ApplicationStatus[] = [
                app.status,
                ...getValidNextStatuses(app.status),
              ]
              const isUpdating = updatingStatusId === app.id

              return (
                <tr
                  key={app.id}
                  className="transition-colors hover:bg-secondary/35 focus-within:bg-secondary/25"
                >
                  <td className="px-4 py-3.5 font-medium text-foreground whitespace-nowrap">
                    {app.companyName}
                  </td>
                  <td className="px-4 py-3.5 min-w-[200px]">
                    <Link
                      to={`/applications/${app.id}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {app.jobTitle}
                    </Link>
                    {app.jobLocation && (
                      <p className="mt-0.5 text-xs text-muted-foreground truncate max-w-[240px]">
                        {app.jobLocation}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                    {formatShortDate(app.applicationDate)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Select
                      value={app.status}
                      onValueChange={(next) => onStatusChange(app, next as ApplicationStatus)}
                      disabled={isUpdating}
                    >
                      <SelectTrigger
                        className={cn(
                          'h-8 w-[156px] rounded-md border px-2.5 text-xs font-medium shadow-none',
                          STATUS_BADGE_STYLES[app.status]
                        )}
                        aria-label={`Change status for ${app.jobTitle}`}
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
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                    <span>{app.workMode}</span>
                    <span className="mx-1.5 text-muted-foreground" aria-hidden="true">
                      ·
                    </span>
                    <span>{app.employmentType}</span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                    {app.salaryOrStipend || '—'}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={cn(
                        'inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium',
                        PRIORITY_BADGE_STYLES[app.priority]
                      )}
                    >
                      {app.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <Link
                          to={`/applications/${app.id}`}
                          aria-label={`View ${app.jobTitle} details`}
                          title="View details"
                        >
                          <Eye className="h-4 w-4" strokeWidth={1.65} />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => onEdit(app)}
                        aria-label={`Edit ${app.jobTitle}`}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.65} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => onDelete(app)}
                        aria-label={`Delete ${app.jobTitle}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.65} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="divide-y divide-border md:hidden">
        {applications.map((app) => {
          const validStatuses: ApplicationStatus[] = [
            app.status,
            ...getValidNextStatuses(app.status),
          ]
          return (
            <div key={app.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/applications/${app.id}`}
                    className="text-sm font-semibold text-foreground hover:text-primary hover:underline block truncate"
                  >
                    {app.jobTitle}
                  </Link>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {app.companyName}
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium',
                    PRIORITY_BADGE_STYLES[app.priority]
                  )}
                >
                  {app.priority}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{formatShortDate(app.applicationDate)}</span>
                <span aria-hidden="true">·</span>
                <span>{app.workMode}</span>
                <span aria-hidden="true">·</span>
                <span>{app.employmentType}</span>
                {app.salaryOrStipend && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{app.salaryOrStipend}</span>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Select
                  value={app.status}
                  onValueChange={(next) => onStatusChange(app, next as ApplicationStatus)}
                  disabled={updatingStatusId === app.id}
                >
                  <SelectTrigger
                    className={cn(
                      'h-8 w-[150px] rounded-md border px-2.5 text-xs font-medium shadow-none',
                      STATUS_BADGE_STYLES[app.status]
                    )}
                    aria-label={`Change status for ${app.jobTitle}`}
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

                <div className="flex items-center gap-1">
                  <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                    <Link to={`/applications/${app.id}`}>Details</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(app)}
                    aria-label={`Edit ${app.jobTitle}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => onDelete(app)}
                    aria-label={`Delete ${app.jobTitle}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border bg-secondary/30 px-4 py-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums">
            Showing {startItem}–{endItem} of {totalCount}
          </span>
          <div className="flex items-center gap-1.5">
            <span>Rows:</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => onPageSizeChange(Number(v))}
            >
              <SelectTrigger className="h-7 w-[68px] text-xs px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>
          <span className="font-mono tabular-nums px-1">
            Page {page} of {Math.max(1, totalPages)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
