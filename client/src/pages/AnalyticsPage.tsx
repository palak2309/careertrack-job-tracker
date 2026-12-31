import { useMemo, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Building2,
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  FilterX,
  GitBranch,
  Info,
  Lightbulb,
  PieChart as PieChartIcon,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCareerAnalyticsDataset } from '@/hooks/useAnalytics'
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type EmploymentType,
  type WorkMode,
} from '@/types'
import {
  buildAnalyticsCsv,
  computeCareerAnalytics,
  type AnalyticsDatePreset,
  type AnalyticsFilters,
  type AnalyticsGranularity,
  type BreakdownItem,
  type RateMetric,
} from '@/utils/analyticsEngine'
import { cn } from '@/utils/cn'
import { STATUS_CHART_COLORS } from '@/utils/statusStyles'

const DATE_PRESETS: Array<{ value: AnalyticsDatePreset; label: string }> = [
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
]

function formatRateDisplay(metric: RateMetric): string {
  if (metric.percentage === null) return '—'
  return `${metric.percentage}%`
}

function BreakdownCard({
  title,
  subtitle,
  items,
  total,
}: {
  title: string
  subtitle: string
  items: BreakdownItem[]
  total: number
}) {
  return (
    <Card className="h-full">
      <CardHeader className="border-b border-border/70 pb-3.5">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4 sm:pt-4">
        {total === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No matching applications in current filter window.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">{item.label}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {item.count} · {item.sharePct}%
                    {item.interviewCount > 0 ? ` · ${item.interviewCount} iv` : ''}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, item.sharePct))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export function AnalyticsPage() {
  const { data: rawDataset, isLoading, isFetching, isError, error, refetch } =
    useCareerAnalyticsDataset()

  const [referenceDate] = useState(() => new Date())
  const [granularity, setGranularity] = useState<AnalyticsGranularity>('monthly')
  const [datePreset, setDatePreset] = useState<AnalyticsDatePreset>('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all')
  const [workModeFilter, setWorkModeFilter] = useState<'all' | WorkMode>('all')
  const [employmentFilter, setEmploymentFilter] = useState<'all' | EmploymentType>('all')

  const filters: AnalyticsFilters = useMemo(
    () => ({
      datePreset,
      customStart: datePreset === 'custom' ? customStart : undefined,
      customEnd: datePreset === 'custom' ? customEnd : undefined,
      statuses: statusFilter === 'all' ? [] : [statusFilter],
      workModes: workModeFilter === 'all' ? [] : [workModeFilter],
      employmentTypes: employmentFilter === 'all' ? [] : [employmentFilter],
    }),
    [datePreset, customStart, customEnd, statusFilter, workModeFilter, employmentFilter]
  )

  const analytics = useMemo(() => {
    if (!rawDataset) return null
    return computeCareerAnalytics(rawDataset, filters, referenceDate)
  }, [rawDataset, filters, referenceDate])

  const hasActiveFilters = Boolean(
    datePreset !== 'all' ||
      statusFilter !== 'all' ||
      workModeFilter !== 'all' ||
      employmentFilter !== 'all'
  )

  const resetFilters = () => {
    setDatePreset('all')
    setCustomStart('')
    setCustomEnd('')
    setStatusFilter('all')
    setWorkModeFilter('all')
    setEmploymentFilter('all')
  }

  const handleExportCsv = () => {
    if (!analytics || analytics.filteredApplications.length === 0) return
    const csv = buildAnalyticsCsv(analytics.filteredApplications, analytics.filteredInterviews)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const dateStamp = referenceDate.toISOString().slice(0, 10)
    const link = document.createElement('a')
    link.href = url
    link.download = `careertrack-analytics-${dateStamp}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const activeTimeSeries = useMemo(() => {
    if (!analytics) return []
    return granularity === 'monthly' ? analytics.monthlySeries : analytics.weeklySeries
  }, [analytics, granularity])

  const hasCadenceData = activeTimeSeries.some(
    (p) => p.applications > 0 || p.interviews > 0 || p.statusTransitions > 0
  )
  const hasOutcomesData = activeTimeSeries.some((p) => p.offers > 0 || p.rejections > 0)
  const nonZeroStatuses = useMemo(
    () => (analytics ? analytics.currentStatusBreakdown.filter((s) => s.count > 0) : []),
    [analytics]
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Pipeline Intelligence
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
            Career Analytics
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Database-backed conversion metrics, historical pipeline progression, and activity trends
            computed directly from your tracked applications, status logs, and interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
          <Button
            type="button"
            size="sm"
            onClick={handleExportCsv}
            disabled={!analytics || analytics.filteredApplications.length === 0}
            className="h-9"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] space-y-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            <CalendarRange className="h-3.5 w-3.5" />
            Window
          </span>
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setDatePreset(preset.value)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                datePreset === preset.value
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                  : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <div className="space-y-1">
              <label htmlFor="analytics-start" className="text-[11px] text-muted-foreground">
                From date
              </label>
              <Input
                id="analytics-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="analytics-end" className="text-[11px] text-muted-foreground">
                To date
              </label>
              <Input
                id="analytics-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-border/60">
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as 'all' | ApplicationStatus)}
          >
            <SelectTrigger className="w-[175px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={workModeFilter}
            onValueChange={(v) => setWorkModeFilter(v as 'all' | WorkMode)}
          >
            <SelectTrigger className="w-[155px]" aria-label="Filter by work mode">
              <SelectValue placeholder="Work Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Work Modes</SelectItem>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
              <SelectItem value="On-site">On-site</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={employmentFilter}
            onValueChange={(v) => setEmploymentFilter(v as 'all' | EmploymentType)}
          >
            <SelectTrigger className="w-[170px]" aria-label="Filter by employment type">
              <SelectValue placeholder="Employment Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Employment Types</SelectItem>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Internship">Internship</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <FilterX className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </section>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-28 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse"
              />
            ))}
          </div>
          <div className="h-80 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
        </div>
      ) : isError ? (
        <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load analytics data
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : 'An unexpected error occurred.'}
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : analytics ? (
        <>
          {/* PART 1: 6 KPI Cards with Explicit Numerators & Denominators */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <p className="text-xs text-muted-foreground">Total Applications</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {analytics.overview.totalApplications}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {analytics.overview.submittedApplications} submitted ·{' '}
                {analytics.overview.savedApplications} saved
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <p className="text-xs text-muted-foreground">Employer Response Rate</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {formatRateDisplay(analytics.overview.responseRate)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {analytics.overview.responseRate.numerator}/{analytics.overview.responseRate.denominator}{' '}
                ({analytics.overview.responseRate.formulaLabel})
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <p className="text-xs text-muted-foreground">Interview Conversion</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-teal)]">
                {formatRateDisplay(analytics.overview.interviewConversionRate)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {analytics.overview.interviewConversionRate.numerator}/
                {analytics.overview.interviewConversionRate.denominator} (
                {analytics.overview.interviewConversionRate.formulaLabel})
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <p className="text-xs text-muted-foreground">Offer Conversion</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                {formatRateDisplay(analytics.overview.offerConversionRate)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {analytics.overview.offerConversionRate.numerator}/
                {analytics.overview.offerConversionRate.denominator} (
                {analytics.overview.offerConversionRate.formulaLabel})
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <p className="text-xs text-muted-foreground">Rejection Rate</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {formatRateDisplay(analytics.overview.rejectionRate)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {analytics.overview.rejectionRate.numerator}/
                {analytics.overview.rejectionRate.denominator} (
                {analytics.overview.rejectionRate.formulaLabel})
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Avg. Time to Response</p>
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {analytics.overview.avgDaysToFirstResponse.days !== null
                  ? `${analytics.overview.avgDaysToFirstResponse.days}d`
                  : '—'}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {analytics.overview.avgDaysToFirstResponse.days !== null
                  ? `Across ${analytics.overview.avgDaysToFirstResponse.sampleSize} transition(s)`
                  : 'Insufficient status history'}
              </p>
            </div>
          </section>

          {/* PART 2: Application Performance Charts */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Application Performance</h2>
                <p className="text-xs text-muted-foreground">
                  Submissions, scheduled interviews, status changes, and outcomes over time
                </p>
              </div>
              <div className="inline-flex rounded-md border border-border bg-card p-0.5">
                <button
                  type="button"
                  onClick={() => setGranularity('monthly')}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    granularity === 'monthly'
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setGranularity('weekly')}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    granularity === 'weekly'
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Weekly
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <Card className="xl:col-span-7">
                <CardHeader className="border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        Fig. 01 · {granularity === 'monthly' ? 'Monthly' : 'Weekly'} Cadence
                      </p>
                      <CardTitle className="mt-1">
                        Submissions, Interviews &amp; Stage Transitions
                      </CardTitle>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--brand-primary)]" />
                        Submitted
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--brand-teal)]" />
                        Interviews
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--brand-amber)]" />
                        Transitions
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-5 sm:pt-5">
                  {!hasCadenceData ? (
                    <EmptyState
                      icon={BarChart3}
                      title="No time-series activity in this window"
                      description="Submit applications or schedule interviews to plot monthly and weekly progression."
                    />
                  ) : (
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={activeTimeSeries}
                          margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 4"
                            stroke="var(--border-color)"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fontSize: 11,
                              fill: 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fontSize: 11,
                              fill: 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              borderRadius: '10px',
                              fontSize: '12px',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="applications"
                            name="Submitted"
                            stroke="var(--brand-primary)"
                            strokeWidth={2}
                            fill="var(--brand-primary)"
                            fillOpacity={0.14}
                          />
                          <Area
                            type="monotone"
                            dataKey="interviews"
                            name="Interviews"
                            stroke="var(--brand-teal)"
                            strokeWidth={2}
                            fill="var(--brand-teal)"
                            fillOpacity={0.12}
                          />
                          <Area
                            type="monotone"
                            dataKey="statusTransitions"
                            name="Transitions"
                            stroke="var(--brand-amber)"
                            strokeWidth={1.75}
                            fill="var(--brand-amber)"
                            fillOpacity={0.08}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="xl:col-span-5">
                <CardHeader className="border-b border-border/70 pb-4">
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Fig. 02 · Decision Velocity
                  </p>
                  <CardTitle className="mt-1">Offers vs. Rejections Over Time</CardTitle>
                  <CardDescription>
                    Recorded decision milestones from status history and outcomes
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5 sm:pt-5">
                  {!hasOutcomesData ? (
                    <EmptyState
                      icon={TrendingUp}
                      title="No offer or rejection decisions yet"
                      description="When applications receive Offer Received or Rejected outcomes, their timeline will render here."
                    />
                  ) : (
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={activeTimeSeries}
                          margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 4"
                            stroke="var(--border-color)"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fontSize: 11,
                              fill: 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fontSize: 11,
                              fill: 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              borderRadius: '10px',
                              fontSize: '12px',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <Bar
                            dataKey="offers"
                            name="Offers"
                            fill="var(--brand-teal)"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="rejections"
                            name="Rejections"
                            fill="var(--brand-rose)"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>

          {/* PART 3: Pipeline Analysis (Historical Reach Funnel vs Current Status Snapshot) */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <Card className="xl:col-span-7">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Fig. 03 · Historical Reach &amp; Drop-offs
                    </p>
                    <CardTitle className="mt-1">Pipeline Progression Funnel</CardTitle>
                    <CardDescription>
                      Cumulative stage reach from status history &amp; interviews, kept separate
                      from current status counts
                    </CardDescription>
                  </div>
                  <GitBranch className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="pt-5 sm:pt-5">
                {analytics.overview.totalApplications === 0 ? (
                  <EmptyState
                    icon={GitBranch}
                    title="No pipeline records to analyze"
                    description="Add job applications to see stage-by-stage reach, step conversion, and drop-offs."
                  />
                ) : (
                  <div className="space-y-4">
                    {analytics.pipelineStages.map((stage) => {
                      const pctOfTotal =
                        analytics.overview.totalApplications > 0
                          ? Math.round(
                              (stage.historicalReachedCount /
                                analytics.overview.totalApplications) *
                                100
                            )
                          : 0
                      return (
                        <div key={stage.stage} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-foreground">{stage.stage}</span>
                              <span className="rounded border border-border bg-secondary/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                Current: {stage.currentCount}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 font-mono tabular-nums text-muted-foreground">
                              <span>
                                Reached: <strong className="text-foreground">{stage.historicalReachedCount}</strong> ({pctOfTotal}%)
                              </span>
                              {stage.conversionFromPreviousPct !== null && (
                                <span className="text-[var(--brand-teal)]">
                                  Step: {stage.conversionFromPreviousPct}%
                                </span>
                              )}
                              {stage.dropOffCount > 0 && (
                                <span className="text-destructive">
                                  Drop-off: {stage.dropOffCount}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.max(0, pctOfTotal))}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="xl:col-span-5">
              <CardHeader className="border-b border-border/70 pb-4">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Fig. 04 · Current Snapshot
                </p>
                <CardTitle className="mt-1">Current Application Statuses</CardTitle>
                <CardDescription>
                  Exact count of applications currently resting in each status
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 sm:pt-5">
                {nonZeroStatuses.length === 0 ? (
                  <EmptyState
                    icon={PieChartIcon}
                    title="No active or closed statuses"
                    description="Adjust filters or log an application to view status distribution."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="relative h-[168px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={nonZeroStatuses}
                            dataKey="count"
                            nameKey="label"
                            innerRadius={48}
                            outerRadius={70}
                            paddingAngle={2.5}
                            strokeWidth={0}
                          >
                            {nonZeroStatuses.map((entry) => (
                              <Cell
                                key={entry.label}
                                fill={STATUS_CHART_COLORS[entry.label as ApplicationStatus]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              borderRadius: '10px',
                              fontSize: '12px',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-2xl font-medium tabular-nums text-foreground leading-none">
                          {analytics.overview.totalApplications}
                        </span>
                        <span className="mt-1 font-mono text-[10px] text-muted-foreground">
                          Snapshot
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                      {nonZeroStatuses.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center justify-between rounded-[var(--radius-control)] border border-border/70 bg-background/70 px-3 py-1.5 text-xs"
                        >
                          <span className="flex items-center gap-2 font-medium text-foreground">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  STATUS_CHART_COLORS[item.label as ApplicationStatus],
                              }}
                            />
                            {item.label}
                          </span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            {item.count} · {item.sharePct}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* PART 4: Breakdowns */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Dimension Breakdowns</h2>
              <p className="text-xs text-muted-foreground">
                Grouped by supported database fields (work mode, employment type, priority, and
                company)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <BreakdownCard
                title="By Work Mode"
                subtitle="Remote, Hybrid, and On-site distribution"
                items={analytics.workModeBreakdown}
                total={analytics.overview.totalApplications}
              />
              <BreakdownCard
                title="By Employment Type"
                subtitle="Role classification across applications"
                items={analytics.employmentTypeBreakdown}
                total={analytics.overview.totalApplications}
              />
              <BreakdownCard
                title="By Priority"
                subtitle="Application priority weighting"
                items={analytics.priorityBreakdown}
                total={analytics.overview.totalApplications}
              />
            </div>

            <Card>
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle>Company Breakdown</CardTitle>
                    <CardDescription>
                      Applications, active pipeline, interviews reached, and outcomes grouped by
                      company
                    </CardDescription>
                  </div>
                  <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4">
                {analytics.companyBreakdown.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No company records match your active filters.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-border text-[11px] font-mono uppercase tracking-[0.08em] text-muted-foreground">
                          <th className="py-2.5 pr-4 font-medium">Company</th>
                          <th className="py-2.5 px-3 text-right font-medium">Apps</th>
                          <th className="py-2.5 px-3 text-right font-medium">Active</th>
                          <th className="py-2.5 px-3 text-right font-medium">Interviewed</th>
                          <th className="py-2.5 px-3 text-right font-medium">Offers</th>
                          <th className="py-2.5 pl-3 text-right font-medium">Rejected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {analytics.companyBreakdown.slice(0, 15).map((row) => (
                          <tr key={row.companyName} className="hover:bg-secondary/20">
                            <td className="py-2.5 pr-4 font-medium text-foreground">
                              {row.companyName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {row.applicationsCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-muted-foreground">
                              {row.activeCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--brand-teal)]">
                              {row.interviewReachedCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--brand-primary)]">
                              {row.offerCount}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-muted-foreground">
                              {row.rejectedCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* PART 5 & 8: Data-Backed Career Insights & Empty/Sparse Data Guidance */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle>Data-Backed Career Insights</CardTitle>
                    <CardDescription>
                      Observations generated strictly from verified database records
                    </CardDescription>
                  </div>
                  <Lightbulb className="h-4 w-4 text-[var(--brand-amber)] shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4">
                {analytics.insights.length === 0 ? (
                  <EmptyState
                    icon={Lightbulb}
                    title="Insufficient history for trend insights"
                    description="Insights appear automatically as you log applications across multiple months, update stages, and schedule interviews."
                  />
                ) : (
                  <ul className="space-y-3">
                    {analytics.insights.map((insight) => (
                      <li
                        key={insight.id}
                        className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
                            <p className="text-sm font-semibold text-foreground">{insight.title}</p>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {insight.detail}
                          </p>
                        </div>
                        {insight.metricValue && (
                          <span className="shrink-0 rounded-md border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                            {insight.metricValue}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle>Data Coverage &amp; Readiness</CardTitle>
                    <CardDescription>
                      Records needed to unlock any remaining metrics
                    </CardDescription>
                  </div>
                  <Info className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4 space-y-3">
                {analytics.missingDataHints.length === 0 ? (
                  <div className="rounded-[var(--radius-control)] border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] p-3.5 text-xs text-foreground">
                    All core analytics signals have sufficient records in this filter window.
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {analytics.missingDataHints.map((hint) => (
                      <li
                        key={hint}
                        className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3 text-xs leading-relaxed text-muted-foreground"
                      >
                        {hint}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                  Note: Application source tracking is omitted because `job_applications` does not
                  store a source column in the current schema.
                </p>
              </CardContent>
            </Card>
          </section>
        </>
      ) : null}
    </div>
  )
}
