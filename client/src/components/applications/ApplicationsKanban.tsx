import { useState, type DragEvent } from 'react'
import { Eye, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobApplication } from '@/types'
import {
  getTransitionBlockedReason,
  getValidNextStatuses,
  isValidStatusTransition,
} from '@/utils/applicationTransitions'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'
import { PRIORITY_BADGE_STYLES, STATUS_CHART_COLORS } from '@/utils/statusStyles'

interface ApplicationsKanbanProps {
  applications: JobApplication[]
  updatingStatusId: string | null
  onStatusChange: (app: JobApplication, nextStatus: ApplicationStatus) => void
  onInvalidTransition: (message: string) => void
  onEdit: (app: JobApplication) => void
  onDelete: (app: JobApplication) => void
}

export function ApplicationsKanban({
  applications,
  updatingStatusId,
  onStatusChange,
  onInvalidTransition,
  onEdit,
  onDelete,
}: ApplicationsKanbanProps) {
  const [draggingApp, setDraggingApp] = useState<JobApplication | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<ApplicationStatus | null>(null)

  const handleDragStart = (e: DragEvent<HTMLDivElement>, app: JobApplication) => {
    setDraggingApp(app)
    e.dataTransfer.setData('text/plain', app.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggingApp(null)
    setDragOverColumn(null)
  }

  const handleDragOver = (e: DragEvent<HTMLElement>, columnStatus: ApplicationStatus) => {
    e.preventDefault()
    if (draggingApp) {
      e.dataTransfer.dropEffect = isValidStatusTransition(draggingApp.status, columnStatus)
        ? 'move'
        : 'none'
    }
    if (dragOverColumn !== columnStatus) {
      setDragOverColumn(columnStatus)
    }
  }

  const handleDrop = (e: DragEvent<HTMLElement>, targetStatus: ApplicationStatus) => {
    e.preventDefault()
    const droppedId = e.dataTransfer.getData('text/plain')
    const sourceApp = draggingApp ?? applications.find((a) => a.id === droppedId) ?? null
    setDraggingApp(null)
    setDragOverColumn(null)

    if (!sourceApp || sourceApp.status === targetStatus) return

    if (!isValidStatusTransition(sourceApp.status, targetStatus)) {
      onInvalidTransition(getTransitionBlockedReason(sourceApp.status, targetStatus))
      return
    }

    onStatusChange(sourceApp, targetStatus)
  }

  return (
    <div className="overflow-x-auto pb-4">
      <div className="inline-flex min-w-full gap-4 items-start">
        {APPLICATION_STATUSES.map((columnStatus) => {
          const columnItems = applications.filter((app) => app.status === columnStatus)
          const isValidTarget =
            draggingApp !== null && isValidStatusTransition(draggingApp.status, columnStatus)
          const isBlockedTarget =
            draggingApp !== null &&
            draggingApp.status !== columnStatus &&
            !isValidTarget
          const isDragOver = dragOverColumn === columnStatus

          return (
            <section
              key={columnStatus}
              onDragOver={(e) => handleDragOver(e, columnStatus)}
              onDragLeave={() => {
                if (dragOverColumn === columnStatus) setDragOverColumn(null)
              }}
              onDrop={(e) => handleDrop(e, columnStatus)}
              aria-label={`${columnStatus} column`}
              className={cn(
                'flex w-[280px] shrink-0 flex-col rounded-[var(--radius-card)] border bg-secondary/45 p-3 transition-[border-color,background-color,opacity] duration-150',
                isDragOver && isValidTarget
                  ? 'border-primary bg-accent/60'
                  : isDragOver && isBlockedTarget
                    ? 'border-destructive/60 bg-destructive/5'
                    : isBlockedTarget
                      ? 'border-border opacity-55'
                      : 'border-border'
              )}
            >
              <header className="mb-3 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_CHART_COLORS[columnStatus] }}
                    aria-hidden="true"
                  />
                  <h3 className="text-xs font-semibold text-foreground truncate">{columnStatus}</h3>
                </div>
                <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
                  {columnItems.length}
                </span>
              </header>

              <div className="space-y-2.5 min-h-[120px]">
                {columnItems.length === 0 ? (
                  <div className="flex h-[108px] items-center justify-center rounded-[var(--radius-control)] border border-dashed border-border/80 px-3 text-center text-xs text-muted-foreground">
                    {isValidTarget ? 'Drop here to move' : 'No applications'}
                  </div>
                ) : (
                  columnItems.map((app) => {
                    const nextStatuses = getValidNextStatuses(app.status)
                    const isUpdating = updatingStatusId === app.id

                    return (
                      <div
                        key={app.id}
                        draggable={!isUpdating}
                        onDragStart={(e) => handleDragStart(e, app)}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          'rounded-[var(--radius-control)] border border-border bg-card p-3 shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)] space-y-2.5 cursor-grab active:cursor-grabbing',
                          draggingApp?.id === app.id && 'opacity-50'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              to={`/applications/${app.id}`}
                              className="text-sm font-semibold text-foreground hover:text-primary hover:underline block truncate"
                            >
                              {app.jobTitle}
                            </Link>
                            <p className="text-xs font-medium text-[var(--text-secondary)] truncate">
                              {app.companyName}
                            </p>
                          </div>
                          <GripVertical
                            className="h-4 w-4 shrink-0 text-muted-foreground/60 mt-0.5"
                            strokeWidth={1.65}
                            aria-hidden="true"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              'inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium',
                              PRIORITY_BADGE_STYLES[app.priority]
                            )}
                          >
                            {app.priority}
                          </span>
                          <span>{app.workMode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{app.employmentType}</span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono tabular-nums">
                          <span>{formatShortDate(app.applicationDate)}</span>
                          {app.salaryOrStipend && (
                            <span className="truncate max-w-[120px]">{app.salaryOrStipend}</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1.5 border-t border-border/70 pt-2">
                          <Select
                            value={app.status}
                            onValueChange={(next) =>
                              onStatusChange(app, next as ApplicationStatus)
                            }
                            disabled={isUpdating}
                          >
                            <SelectTrigger
                              className="h-7 flex-1 text-[11px] px-2 shadow-none"
                              aria-label={`Move ${app.jobTitle} status`}
                            >
                              <SelectValue placeholder="Move stage" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={app.status} disabled className="text-xs">
                                {app.status} (current)
                              </SelectItem>
                              {nextStatuses.map((s) => (
                                <SelectItem key={s} value={s} className="text-xs">
                                  Move to {s}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button asChild variant="ghost" size="icon" className="h-7 w-7">
                              <Link
                                to={`/applications/${app.id}`}
                                aria-label={`View ${app.jobTitle}`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => onEdit(app)}
                              aria-label={`Edit ${app.jobTitle}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => onDelete(app)}
                              aria-label={`Delete ${app.jobTitle}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
