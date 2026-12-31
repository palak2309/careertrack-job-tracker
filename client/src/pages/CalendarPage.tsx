import { useMemo, useState } from 'react'
import {
  AlertCircle,
  BellRing,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useApplicationsList } from '@/hooks/useApplications'
import { useInterviewsList } from '@/hooks/useInterviews'
import { useRemindersList } from '@/hooks/useReminders'
import { cn } from '@/utils/cn'
import { formatDateTime, formatShortDate } from '@/utils/formatters'

type CalendarEventKind = 'interview' | 'reminder' | 'deadline'

interface CalendarEvent {
  id: string
  kind: CalendarEventKind
  dateKey: string // YYYY-MM-DD in local time
  title: string
  subtitle: string
  meta: string
  notes?: string
  targetPath: string
  statusLabel: string
}

const KIND_STYLES: Record<CalendarEventKind, { label: string; badge: string; dot: string }> = {
  interview: {
    label: 'Interviews',
    badge:
      'border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/12 text-[var(--brand-teal)]',
    dot: 'bg-[var(--brand-teal)]',
  },
  reminder: {
    label: 'Reminders',
    badge:
      'border-[var(--brand-rose)]/35 bg-[var(--brand-rose-soft)] text-[var(--brand-rose)]',
    dot: 'bg-[var(--brand-rose)]',
  },
  deadline: {
    label: 'Deadlines',
    badge:
      'border-[var(--brand-primary)]/35 bg-accent text-accent-foreground',
    dot: 'bg-primary',
  },
}

function toLocalDateKey(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getMonthGridDays(anchor: Date): Date[] {
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const startDayOfWeek = firstOfMonth.getDay() // 0 Sun..6 Sat
  const gridStart = new Date(
    firstOfMonth.getFullYear(),
    firstOfMonth.getMonth(),
    1 - startDayOfWeek
  )
  return Array.from({ length: 42 }, (_, idx) => {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + idx)
    return d
  })
}

function getWeekDays(anchor: Date): Date[] {
  const start = new Date(anchor)
  start.setDate(anchor.getDate() - anchor.getDay())
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(start)
    d.setDate(start.getDate() + idx)
    return d
  })
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarPage() {
  const interviewsQuery = useInterviewsList()
  const remindersQuery = useRemindersList()
  const appsQuery = useApplicationsList()

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [anchorDate, setAnchorDate] = useState(() => new Date())
  const [enabledKinds, setEnabledKinds] = useState<Record<CalendarEventKind, boolean>>({
    interview: true,
    reminder: true,
    deadline: true,
  })
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)

  const isLoading =
    interviewsQuery.isLoading || remindersQuery.isLoading || appsQuery.isLoading
  const isError = interviewsQuery.isError || remindersQuery.isError || appsQuery.isError
  const errorObj = interviewsQuery.error || remindersQuery.error || appsQuery.error

  const allEvents = useMemo<CalendarEvent[]>(() => {
    const events: CalendarEvent[] = []

    for (const round of interviewsQuery.data ?? []) {
      const parsed = new Date(round.scheduledAt)
      if (Number.isNaN(parsed.getTime())) continue
      events.push({
        id: `int-${round.id}`,
        kind: 'interview',
        dateKey: toLocalDateKey(parsed),
        title: `${round.roundName} · ${round.companyName}`,
        subtitle: round.jobTitle,
        meta: `${formatDateTime(round.scheduledAt)} · ${round.interviewType}`,
        notes: round.interviewNotes,
        targetPath: `/interviews/${round.id}`,
        statusLabel: round.result ?? 'Pending',
      })
    }

    for (const rem of remindersQuery.data ?? []) {
      const parsed = new Date(rem.dueAt)
      if (Number.isNaN(parsed.getTime())) continue
      events.push({
        id: `rem-${rem.id}`,
        kind: 'reminder',
        dateKey: toLocalDateKey(parsed),
        title: rem.title,
        subtitle: rem.companyName ? `${rem.dbType} · ${rem.companyName}` : rem.dbType,
        meta: `Due ${formatDateTime(rem.dueAt)} · ${rem.priority} priority`,
        notes: rem.notes,
        targetPath: rem.applicationId ? `/applications/${rem.applicationId}` : '/reminders',
        statusLabel: rem.status,
      })
    }

    for (const app of appsQuery.data ?? []) {
      if (!app.applicationDeadline) continue
      events.push({
        id: `app-${app.id}`,
        kind: 'deadline',
        dateKey: app.applicationDeadline,
        title: `Deadline: ${app.companyName}`,
        subtitle: app.jobTitle,
        meta: `Application deadline · ${formatShortDate(app.applicationDeadline)}`,
        notes: app.personalNotes,
        targetPath: `/applications/${app.id}`,
        statusLabel: app.status,
      })
    }

    return events
  }, [appsQuery.data, interviewsQuery.data, remindersQuery.data])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const ev of allEvents) {
      if (!enabledKinds[ev.kind]) continue
      const existing = map.get(ev.dateKey) ?? []
      existing.push(ev)
      map.set(ev.dateKey, existing)
    }
    return map
  }, [allEvents, enabledKinds])

  const visibleDays = useMemo(
    () => (viewMode === 'month' ? getMonthGridDays(anchorDate) : getWeekDays(anchorDate)),
    [anchorDate, viewMode]
  )

  const todayKey = toLocalDateKey(new Date())

  const periodHeading =
    viewMode === 'month'
      ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(anchorDate)
      : `Week of ${new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(visibleDays[0])}`

  const stepPeriod = (delta: number) => {
    const next = new Date(anchorDate)
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() + delta, 1)
    } else {
      next.setDate(next.getDate() + delta * 7)
    }
    setAnchorDate(next)
  }

  const toggleKind = (kind: CalendarEventKind) => {
    setEnabledKinds((prev) => ({ ...prev, [kind]: !prev[kind] }))
  }

  const visibleEventCount = useMemo(() => {
    const visibleKeys = new Set(visibleDays.map(toLocalDateKey))
    let count = 0
    for (const [key, list] of eventsByDate.entries()) {
      if (visibleKeys.has(key)) count += list.length
    }
    return count
  }, [eventsByDate, visibleDays])

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-[520px] rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load calendar</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {errorObj instanceof Error ? errorObj.message : 'Unexpected database error.'}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => {
            void interviewsQuery.refetch()
            void remindersQuery.refetch()
            void appsQuery.refetch()
          }}
        >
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
              {visibleEventCount} {visibleEventCount === 1 ? 'event' : 'events'} in current view
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Opportunity Calendar
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Live schedule combining interviews, reminders, and application deadlines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-secondary/60 p-1">
              {(['month', 'week'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    'rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                    viewMode === mode
                      ? 'bg-card text-foreground shadow-[var(--shadow-xs)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Navigation & Legend / Filter Bar */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => stepPeriod(-1)}
            aria-label={viewMode === 'month' ? 'Previous month' : 'Previous week'}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setAnchorDate(new Date())}
          >
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => stepPeriod(1)}
            aria-label={viewMode === 'month' ? 'Next month' : 'Next week'}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-2 font-display text-base sm:text-lg font-semibold text-foreground">
            {periodHeading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event filters">
          {(['interview', 'reminder', 'deadline'] as const).map((kind) => {
            const active = enabledKinds[kind]
            return (
              <button
                key={kind}
                type="button"
                onClick={() => toggleKind(kind)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 py-1 text-xs font-medium transition-opacity cursor-pointer',
                  active
                    ? KIND_STYLES[kind].badge
                    : 'border-border bg-secondary/40 text-muted-foreground opacity-55'
                )}
              >
                <span className={cn('h-2 w-2 rounded-full', KIND_STYLES[kind].dot)} />
                {KIND_STYLES[kind].label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Desktop/Tablet 7-Column Grid & Mobile Stacked Week/Month Agenda */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-xs)] overflow-hidden">
        <div className="hidden md:grid grid-cols-7 border-b border-border bg-secondary/45">
          {WEEKDAY_NAMES.map((day) => (
            <div key={day} className="px-3 py-2.5 text-xs font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>

        <div className="hidden md:grid grid-cols-7 divide-x divide-y divide-border/75">
          {visibleDays.map((day) => {
            const dateKey = toLocalDateKey(day)
            const isCurrentMonth =
              viewMode === 'week' || day.getMonth() === anchorDate.getMonth()
            const isToday = dateKey === todayKey
            const dayEvents = eventsByDate.get(dateKey) ?? []

            return (
              <div
                key={dateKey}
                className={cn(
                  'p-2 space-y-1.5',
                  viewMode === 'week' ? 'min-h-[260px]' : 'min-h-[112px]',
                  !isCurrentMonth && 'bg-secondary/25 text-muted-foreground'
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-xs tabular-nums',
                      isToday
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : isCurrentMonth
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                    )}
                  >
                    {day.getDate()}
                  </span>
                </div>

                <div className="space-y-1">
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className={cn(
                        'w-full truncate rounded border px-1.5 py-1 text-left text-[11px] font-medium transition-opacity hover:opacity-85 cursor-pointer block',
                        KIND_STYLES[ev.kind].badge
                      )}
                      title={ev.title}
                    >
                      {ev.title}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Mobile Agenda List */}
        <div className="divide-y divide-border md:hidden">
          {visibleDays
            .filter((day) => (eventsByDate.get(toLocalDateKey(day)) ?? []).length > 0)
            .map((day) => {
              const dateKey = toLocalDateKey(day)
              const dayEvents = eventsByDate.get(dateKey) ?? []
              return (
                <div key={dateKey} className="p-4 space-y-2">
                  <p className="font-mono text-xs font-medium text-muted-foreground">
                    {formatShortDate(dateKey)}
                  </p>
                  <div className="space-y-1.5">
                    {dayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={cn(
                          'w-full rounded-[var(--radius-control)] border px-3 py-2 text-left text-xs font-medium cursor-pointer block',
                          KIND_STYLES[ev.kind].badge
                        )}
                      >
                        <p className="truncate">{ev.title}</p>
                        <p className="text-[11px] opacity-80 truncate">{ev.meta}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}

          {visibleEventCount === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No scheduled interviews, reminders, or deadlines in this period.
            </div>
          )}
        </div>
      </section>

      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null)
        }}
      >
        <DialogContent className="max-w-md">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium',
                      KIND_STYLES[selectedEvent.kind].badge
                    )}
                  >
                    {selectedEvent.kind === 'interview' && <CalendarClock className="h-3.5 w-3.5" />}
                    {selectedEvent.kind === 'reminder' && <BellRing className="h-3.5 w-3.5" />}
                    {selectedEvent.kind === 'deadline' && <Briefcase className="h-3.5 w-3.5" />}
                    {KIND_STYLES[selectedEvent.kind].label.slice(0, -1)}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {selectedEvent.statusLabel}
                  </span>
                </div>
                <DialogTitle>{selectedEvent.title}</DialogTitle>
                <DialogDescription>{selectedEvent.subtitle}</DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-sm">
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  {selectedEvent.meta}
                </p>
                {selectedEvent.notes && (
                  <p className="rounded-[var(--radius-control)] border border-border bg-secondary/45 p-3 text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                    {selectedEvent.notes}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
                <Button asChild>
                  <Link to={selectedEvent.targetPath} onClick={() => setSelectedEvent(null)}>
                    Open Record
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
