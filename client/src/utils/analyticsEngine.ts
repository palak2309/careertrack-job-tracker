import {
  APPLICATION_STATUSES,
  type ApplicationPriority,
  type ApplicationStatus,
  type EmploymentType,
  type InterviewRound,
  type JobApplication,
  type Reminder,
  type WorkMode,
} from '@/types'

export type AnalyticsDatePreset = '30d' | '90d' | '6m' | '12m' | 'all' | 'custom'
export type AnalyticsGranularity = 'monthly' | 'weekly'

export interface AnalyticsFilters {
  datePreset: AnalyticsDatePreset
  customStart?: string
  customEnd?: string
  statuses: ApplicationStatus[]
  workModes: WorkMode[]
  employmentTypes: EmploymentType[]
}

export interface AnalyticsStatusHistoryEntry {
  id: string
  applicationId: string
  previousStatus: ApplicationStatus | null
  newStatus: ApplicationStatus
  changedAt: string
}

export interface AnalyticsRawDataset {
  applications: JobApplication[]
  statusHistory: AnalyticsStatusHistoryEntry[]
  interviews: InterviewRound[]
  reminders: Reminder[]
  companiesCount: number
  contactsCount: number
}

export interface RateMetric {
  numerator: number
  denominator: number
  percentage: number | null
  formulaLabel: string
}

export interface AnalyticsOverview {
  totalApplications: number
  submittedApplications: number
  savedApplications: number
  responseRate: RateMetric
  interviewConversionRate: RateMetric
  offerConversionRate: RateMetric
  rejectionRate: RateMetric
  avgDaysToFirstResponse: {
    days: number | null
    sampleSize: number
    reasonIfUnavailable?: string
  }
  totalInterviews: number
  upcomingInterviews: number
  pendingReminders: number
  completedReminders: number
}

export interface TimeSeriesPoint {
  key: string
  label: string
  applications: number
  interviews: number
  offers: number
  rejections: number
  statusTransitions: number
}

export interface PipelineStageMetric {
  stage: string
  currentCount: number
  historicalReachedCount: number
  conversionFromPreviousPct: number | null
  dropOffCount: number
}

export interface BreakdownItem {
  label: string
  count: number
  sharePct: number
  interviewCount: number
  offerCount: number
}

export interface CompanyBreakdownItem {
  companyName: string
  applicationsCount: number
  activeCount: number
  interviewReachedCount: number
  offerCount: number
  rejectedCount: number
}

export interface CareerInsight {
  id: string
  category: 'activity' | 'progression' | 'dropoff' | 'trend' | 'reminders'
  title: string
  detail: string
  metricValue?: string
}

export interface ComputedAnalytics {
  filters: AnalyticsFilters
  effectiveRange: {
    startDate: string | null
    endDate: string | null
  }
  filteredApplications: JobApplication[]
  filteredInterviews: InterviewRound[]
  overview: AnalyticsOverview
  monthlySeries: TimeSeriesPoint[]
  weeklySeries: TimeSeriesPoint[]
  pipelineStages: PipelineStageMetric[]
  currentStatusBreakdown: BreakdownItem[]
  workModeBreakdown: BreakdownItem[]
  employmentTypeBreakdown: BreakdownItem[]
  priorityBreakdown: BreakdownItem[]
  companyBreakdown: CompanyBreakdownItem[]
  insights: CareerInsight[]
  missingDataHints: string[]
}

const RESPONSE_STATUSES = new Set<ApplicationStatus>([
  'Assessment',
  'Screening',
  'Interview',
  'Technical Round',
  'HR Round',
  'Offer Received',
  'Rejected',
])

const INTERVIEW_STAGE_STATUSES = new Set<ApplicationStatus>([
  'Interview',
  'Technical Round',
  'HR Round',
  'Offer Received',
])

const ASSESSMENT_OR_LATER_STATUSES = new Set<ApplicationStatus>([
  'Assessment',
  'Screening',
  'Interview',
  'Technical Round',
  'HR Round',
  'Offer Received',
])

const CLOSED_STATUSES = new Set<ApplicationStatus>(['Offer Received', 'Rejected', 'Withdrawn'])

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function addDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00.000Z`)
  dt.setUTCDate(dt.getUTCDate() + days)
  return toIsoDate(dt)
}

function addMonths(isoDate: string, months: number): string {
  const dt = new Date(`${isoDate}T00:00:00.000Z`)
  dt.setUTCMonth(dt.getUTCMonth() + months)
  return toIsoDate(dt)
}

export function resolveDateRange(
  filters: AnalyticsFilters,
  referenceDate: Date
): { startDate: string | null; endDate: string | null } {
  const todayIso = toIsoDate(referenceDate)

  switch (filters.datePreset) {
    case '30d':
      return { startDate: addDays(todayIso, -29), endDate: todayIso }
    case '90d':
      return { startDate: addDays(todayIso, -89), endDate: todayIso }
    case '6m':
      return { startDate: addMonths(todayIso, -6), endDate: todayIso }
    case '12m':
      return { startDate: addMonths(todayIso, -12), endDate: todayIso }
    case 'custom': {
      const start = filters.customStart?.trim() || null
      const end = filters.customEnd?.trim() || null
      if (start && end && start > end) {
        return { startDate: end, endDate: start }
      }
      return { startDate: start, endDate: end }
    }
    case 'all':
    default:
      return { startDate: null, endDate: null }
  }
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function buildRate(numerator: number, denominator: number, formulaLabel: string): RateMetric {
  if (denominator <= 0) {
    return {
      numerator,
      denominator,
      percentage: null,
      formulaLabel,
    }
  }
  return {
    numerator,
    denominator,
    percentage: roundOneDecimal((numerator / denominator) * 100),
    formulaLabel,
  }
}

function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7) // YYYY-MM
}

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  if (!year || !month) return monthKey
  const dt = new Date(Date.UTC(year, month - 1, 1))
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(dt)
}

function getWeekStartKey(isoDate: string): string {
  const dt = new Date(`${isoDate.slice(0, 10)}T00:00:00.000Z`)
  if (Number.isNaN(dt.getTime())) return isoDate.slice(0, 10)
  const day = dt.getUTCDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  dt.setUTCDate(dt.getUTCDate() + diffToMonday)
  return toIsoDate(dt)
}

function formatWeekLabel(weekStartKey: string): string {
  const dt = new Date(`${weekStartKey}T00:00:00.000Z`)
  if (Number.isNaN(dt.getTime())) return weekStartKey
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt)
}

function buildTimeSeries(
  granularity: AnalyticsGranularity,
  applications: JobApplication[],
  interviews: InterviewRound[],
  history: AnalyticsStatusHistoryEntry[]
): TimeSeriesPoint[] {
  const buckets = new Map<string, TimeSeriesPoint>()

  const getOrCreate = (rawDate: string): TimeSeriesPoint | null => {
    const clean = rawDate.slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null
    const key = granularity === 'monthly' ? getMonthKey(clean) : getWeekStartKey(clean)
    const existing = buckets.get(key)
    if (existing) return existing
    const created: TimeSeriesPoint = {
      key,
      label: granularity === 'monthly' ? formatMonthLabel(key) : formatWeekLabel(key),
      applications: 0,
      interviews: 0,
      offers: 0,
      rejections: 0,
      statusTransitions: 0,
    }
    buckets.set(key, created)
    return created
  }

  for (const app of applications) {
    if (app.status === 'Saved') continue
    const bucket = getOrCreate(app.applicationDate || app.createdAt)
    if (bucket) bucket.applications += 1
  }

  for (const interview of interviews) {
    const bucket = getOrCreate(interview.scheduledAt || interview.interviewDate)
    if (bucket) bucket.interviews += 1
  }

  const offerAppBucketed = new Set<string>()
  const rejectedAppBucketed = new Set<string>()

  for (const entry of history) {
    const bucket = getOrCreate(entry.changedAt)
    if (!bucket) continue
    if (entry.previousStatus !== null) {
      bucket.statusTransitions += 1
    }
    if (entry.newStatus === 'Offer Received') {
      bucket.offers += 1
      offerAppBucketed.add(entry.applicationId)
    }
    if (entry.newStatus === 'Rejected') {
      bucket.rejections += 1
      rejectedAppBucketed.add(entry.applicationId)
    }
  }

  // Fallback for direct Offer/Rejected records lacking a history row
  for (const app of applications) {
    if (app.status === 'Offer Received' && !offerAppBucketed.has(app.id)) {
      const bucket = getOrCreate(app.updatedAt || app.applicationDate)
      if (bucket) bucket.offers += 1
    }
    if (app.status === 'Rejected' && !rejectedAppBucketed.has(app.id)) {
      const bucket = getOrCreate(app.updatedAt || app.applicationDate)
      if (bucket) bucket.rejections += 1
    }
  }

  return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key))
}

function computeBreakdowns(
  labels: readonly string[],
  apps: JobApplication[],
  interviewsByApp: Map<string, number>,
  extractor: (app: JobApplication) => string
): BreakdownItem[] {
  const total = apps.length
  return labels.map((label) => {
    const matching = apps.filter((a) => extractor(a) === label)
    const count = matching.length
    const interviewCount = matching.reduce(
      (sum, app) => sum + (interviewsByApp.get(app.id) ?? 0),
      0
    )
    const offerCount = matching.filter((a) => a.status === 'Offer Received').length
    return {
      label,
      count,
      sharePct: total > 0 ? roundOneDecimal((count / total) * 100) : 0,
      interviewCount,
      offerCount,
    }
  })
}

export function computeCareerAnalytics(
  dataset: AnalyticsRawDataset,
  filters: AnalyticsFilters,
  referenceDate: Date = new Date()
): ComputedAnalytics {
  const effectiveRange = resolveDateRange(filters, referenceDate)
  const statusSet = new Set(filters.statuses)
  const workModeSet = new Set(filters.workModes)
  const employmentTypeSet = new Set(filters.employmentTypes)

  const filteredApplications = dataset.applications.filter((app) => {
    const appDate = (app.applicationDate || app.createdAt).slice(0, 10)
    if (effectiveRange.startDate && appDate < effectiveRange.startDate) return false
    if (effectiveRange.endDate && appDate > effectiveRange.endDate) return false
    if (statusSet.size > 0 && !statusSet.has(app.status)) return false
    if (workModeSet.size > 0 && !workModeSet.has(app.workMode)) return false
    if (employmentTypeSet.size > 0 && !employmentTypeSet.has(app.employmentType)) return false
    return true
  })

  const filteredAppIds = new Set(filteredApplications.map((a) => a.id))
  const filteredHistory = dataset.statusHistory.filter((h) => filteredAppIds.has(h.applicationId))
  const filteredInterviews = dataset.interviews.filter((i) => filteredAppIds.has(i.applicationId))
  const filteredReminders = dataset.reminders.filter(
    (r) => !r.applicationId || filteredAppIds.has(r.applicationId)
  )

  const historyByApp = new Map<string, AnalyticsStatusHistoryEntry[]>()
  for (const entry of filteredHistory) {
    const arr = historyByApp.get(entry.applicationId) ?? []
    arr.push(entry)
    historyByApp.set(entry.applicationId, arr)
  }

  const interviewsByApp = new Map<string, number>()
  for (const iv of filteredInterviews) {
    interviewsByApp.set(iv.applicationId, (interviewsByApp.get(iv.applicationId) ?? 0) + 1)
  }

  const submittedApps = filteredApplications.filter((a) => a.status !== 'Saved')
  const savedCount = filteredApplications.length - submittedApps.length

  const hasReachedAny = (app: JobApplication, set: Set<ApplicationStatus>): boolean => {
    if (set.has(app.status)) return true
    const entries = historyByApp.get(app.id) ?? []
    return entries.some((e) => set.has(e.newStatus))
  }

  const respondedCount = submittedApps.filter(
    (app) => hasReachedAny(app, RESPONSE_STATUSES) || (interviewsByApp.get(app.id) ?? 0) > 0
  ).length

  const interviewReachedCount = submittedApps.filter(
    (app) => hasReachedAny(app, INTERVIEW_STAGE_STATUSES) || (interviewsByApp.get(app.id) ?? 0) > 0
  ).length

  const offerReachedCount = submittedApps.filter((app) =>
    hasReachedAny(app, new Set<ApplicationStatus>(['Offer Received']))
  ).length

  const rejectedCount = submittedApps.filter((app) => app.status === 'Rejected').length

  // Average time to first recorded employer response (days)
  const responseDeltas: number[] = []
  for (const app of submittedApps) {
    const entries = (historyByApp.get(app.id) ?? [])
      .filter((e) => RESPONSE_STATUSES.has(e.newStatus) && e.previousStatus !== null)
      .sort((a, b) => a.changedAt.localeCompare(b.changedAt))
    if (entries.length === 0) continue

    const startMs = Date.parse(`${(app.applicationDate || app.createdAt).slice(0, 10)}T00:00:00.000Z`)
    const firstResponseMs = Date.parse(entries[0].changedAt)
    if (!Number.isFinite(startMs) || !Number.isFinite(firstResponseMs)) continue
    const diffDays = Math.max(0, (firstResponseMs - startMs) / (1000 * 60 * 60 * 24))
    responseDeltas.push(diffDays)
  }

  const avgDaysToFirstResponse =
    responseDeltas.length > 0
      ? {
          days: roundOneDecimal(
            responseDeltas.reduce((sum, d) => sum + d, 0) / responseDeltas.length
          ),
          sampleSize: responseDeltas.length,
        }
      : {
          days: null,
          sampleSize: 0,
          reasonIfUnavailable:
            'Requires at least 1 status transition from Applied to a response stage.',
        }

  const nowIso = referenceDate.toISOString()
  const upcomingInterviews = filteredInterviews.filter(
    (i) =>
      i.scheduledAt >= nowIso &&
      (i.result === 'Pending' || i.result === 'Rescheduled' || !i.result)
  ).length

  const pendingReminders = filteredReminders.filter((r) => r.status === 'Pending').length
  const completedReminders = filteredReminders.filter((r) => r.status === 'Completed').length

  const overview: AnalyticsOverview = {
    totalApplications: filteredApplications.length,
    submittedApplications: submittedApps.length,
    savedApplications: savedCount,
    responseRate: buildRate(respondedCount, submittedApps.length, 'Responded / Submitted'),
    interviewConversionRate: buildRate(
      interviewReachedCount,
      submittedApps.length,
      'Interviewed / Submitted'
    ),
    offerConversionRate: buildRate(offerReachedCount, submittedApps.length, 'Offers / Submitted'),
    rejectionRate: buildRate(rejectedCount, submittedApps.length, 'Rejected / Submitted'),
    avgDaysToFirstResponse,
    totalInterviews: filteredInterviews.length,
    upcomingInterviews,
    pendingReminders,
    completedReminders,
  }

  const monthlySeries = buildTimeSeries('monthly', filteredApplications, filteredInterviews, filteredHistory)
  const weeklySeries = buildTimeSeries('weekly', filteredApplications, filteredInterviews, filteredHistory)

  // Pipeline progression funnel (clearly separates current count vs historical reach)
  const totalCount = filteredApplications.length
  const submittedHistorical = submittedApps.length
  const assessmentOrLaterCount = submittedApps.filter(
    (app) =>
      hasReachedAny(app, ASSESSMENT_OR_LATER_STATUSES) || (interviewsByApp.get(app.id) ?? 0) > 0
  ).length

  const currentCountByStatus = new Map<ApplicationStatus, number>()
  for (const s of APPLICATION_STATUSES) currentCountByStatus.set(s, 0)
  for (const app of filteredApplications) {
    currentCountByStatus.set(app.status, (currentCountByStatus.get(app.status) ?? 0) + 1)
  }

  const countDropOffAtStage = (stageStatuses: ApplicationStatus[]): number => {
    const stageSet = new Set(stageStatuses)
    return filteredApplications.filter((app) => {
      if (app.status !== 'Rejected' && app.status !== 'Withdrawn') return false
      const entries = (historyByApp.get(app.id) ?? []).sort((a, b) =>
        b.changedAt.localeCompare(a.changedAt)
      )
      const closingEntry = entries.find((e) => e.newStatus === app.status)
      return Boolean(closingEntry?.previousStatus && stageSet.has(closingEntry.previousStatus))
    }).length
  }

  const pipelineStages: PipelineStageMetric[] = [
    {
      stage: 'Tracked (All)',
      currentCount: currentCountByStatus.get('Saved') ?? 0,
      historicalReachedCount: totalCount,
      conversionFromPreviousPct: null,
      dropOffCount: countDropOffAtStage(['Saved']),
    },
    {
      stage: 'Submitted (Applied)',
      currentCount: currentCountByStatus.get('Applied') ?? 0,
      historicalReachedCount: submittedHistorical,
      conversionFromPreviousPct:
        totalCount > 0 ? roundOneDecimal((submittedHistorical / totalCount) * 100) : null,
      dropOffCount: countDropOffAtStage(['Applied']),
    },
    {
      stage: 'Screening & Assessment',
      currentCount:
        (currentCountByStatus.get('Assessment') ?? 0) +
        (currentCountByStatus.get('Screening') ?? 0),
      historicalReachedCount: assessmentOrLaterCount,
      conversionFromPreviousPct:
        submittedHistorical > 0
          ? roundOneDecimal((assessmentOrLaterCount / submittedHistorical) * 100)
          : null,
      dropOffCount: countDropOffAtStage(['Assessment', 'Screening']),
    },
    {
      stage: 'Interview Stages',
      currentCount:
        (currentCountByStatus.get('Interview') ?? 0) +
        (currentCountByStatus.get('Technical Round') ?? 0) +
        (currentCountByStatus.get('HR Round') ?? 0),
      historicalReachedCount: interviewReachedCount,
      conversionFromPreviousPct:
        assessmentOrLaterCount > 0
          ? roundOneDecimal((interviewReachedCount / assessmentOrLaterCount) * 100)
          : null,
      dropOffCount: countDropOffAtStage(['Interview', 'Technical Round', 'HR Round']),
    },
    {
      stage: 'Offer Received',
      currentCount: currentCountByStatus.get('Offer Received') ?? 0,
      historicalReachedCount: offerReachedCount,
      conversionFromPreviousPct:
        interviewReachedCount > 0
          ? roundOneDecimal((offerReachedCount / interviewReachedCount) * 100)
          : null,
      dropOffCount: 0,
    },
  ]

  const currentStatusBreakdown = computeBreakdowns(
    APPLICATION_STATUSES,
    filteredApplications,
    interviewsByApp,
    (a) => a.status
  )
  const workModeBreakdown = computeBreakdowns(
    ['Remote', 'Hybrid', 'On-site'] as const,
    filteredApplications,
    interviewsByApp,
    (a) => a.workMode
  )
  const employmentTypeBreakdown = computeBreakdowns(
    ['Full-time', 'Internship', 'Part-time', 'Contract', 'Freelance'] as const,
    filteredApplications,
    interviewsByApp,
    (a) => a.employmentType
  )
  const priorityBreakdown = computeBreakdowns(
    ['High', 'Medium', 'Low'] as const satisfies readonly ApplicationPriority[],
    filteredApplications,
    interviewsByApp,
    (a) => a.priority
  )

  const companyMap = new Map<string, CompanyBreakdownItem>()
  for (const app of filteredApplications) {
    const key = app.companyName.trim() || 'Unspecified Company'
    const existing = companyMap.get(key) ?? {
      companyName: key,
      applicationsCount: 0,
      activeCount: 0,
      interviewReachedCount: 0,
      offerCount: 0,
      rejectedCount: 0,
    }
    existing.applicationsCount += 1
    if (!CLOSED_STATUSES.has(app.status) && app.status !== 'Saved') {
      existing.activeCount += 1
    }
    if (hasReachedAny(app, INTERVIEW_STAGE_STATUSES) || (interviewsByApp.get(app.id) ?? 0) > 0) {
      existing.interviewReachedCount += 1
    }
    if (app.status === 'Offer Received') existing.offerCount += 1
    if (app.status === 'Rejected') existing.rejectedCount += 1
    companyMap.set(key, existing)
  }

  const companyBreakdown = Array.from(companyMap.values()).sort(
    (a, b) =>
      b.applicationsCount - a.applicationsCount ||
      b.interviewReachedCount - a.interviewReachedCount ||
      a.companyName.localeCompare(b.companyName)
  )

  // Data-backed career insights + transparent missing-data hints
  const insights: CareerInsight[] = []
  const missingDataHints: string[] = []

  const nonZeroMonths = monthlySeries.filter((m) => m.applications > 0)
  if (nonZeroMonths.length >= 2) {
    const peak = [...nonZeroMonths].sort((a, b) => b.applications - a.applications)[0]
    insights.push({
      id: 'peak-period',
      category: 'activity',
      title: 'Most Active Application Month',
      detail: `${peak.label} recorded your highest submission volume with ${peak.applications} application(s).`,
      metricValue: `${peak.applications} apps`,
    })

    const latest = nonZeroMonths[nonZeroMonths.length - 1]
    const prev = nonZeroMonths[nonZeroMonths.length - 2]
    const delta = latest.applications - prev.applications
    const trendWord = delta > 0 ? `up by ${delta}` : delta < 0 ? `down by ${Math.abs(delta)}` : 'unchanged'
    insights.push({
      id: 'volume-trend',
      category: 'trend',
      title: 'Recent Submission Volume Trend',
      detail: `Submissions in ${latest.label} (${latest.applications}) are ${trendWord} compared to ${prev.label} (${prev.applications}).`,
      metricValue: delta >= 0 ? `+${delta}` : `${delta}`,
    })
  } else {
    missingDataHints.push(
      'Log applications across at least 2 different months to unlock monthly volume trends and peak-period comparisons.'
    )
  }

  const companiesWithInterviews = companyBreakdown.filter((c) => c.interviewReachedCount > 0)
  if (companiesWithInterviews.length > 0) {
    const topNames = companiesWithInterviews
      .slice(0, 3)
      .map((c) => c.companyName)
      .join(', ')
    insights.push({
      id: 'interview-companies',
      category: 'progression',
      title: 'Companies With Interview Progression',
      detail: `${companiesWithInterviews.length} company/companies reached interview stages (${topNames}).`,
      metricValue: `${companiesWithInterviews.length} co.`,
    })
  } else {
    missingDataHints.push(
      'Advance an application to Interview/Technical/HR Round or log a round in Interviews to unlock company interview progression insights.'
    )
  }

  const stageDropOffs = pipelineStages
    .filter((s) => s.dropOffCount > 0)
    .sort((a, b) => b.dropOffCount - a.dropOffCount)
  if (stageDropOffs.length > 0) {
    const topDrop = stageDropOffs[0]
    insights.push({
      id: 'top-dropoff',
      category: 'dropoff',
      title: 'Primary Pipeline Stop Stage',
      detail: `Most recorded rejections or withdrawals (${topDrop.dropOffCount}) occurred directly after ${topDrop.stage}.`,
      metricValue: `${topDrop.dropOffCount} closed`,
    })
  } else {
    missingDataHints.push(
      'Stage drop-off insights appear automatically once applications move from active stages to Rejected or Withdrawn.'
    )
  }

  if (responseDeltas.length === 0) {
    missingDataHints.push(
      'Average time to first response requires at least 1 status transition from Applied to Assessment, Screening, Interview, Offer, or Rejected.'
    )
  }

  if (filteredReminders.length > 0) {
    insights.push({
      id: 'reminder-hygiene',
      category: 'reminders',
      title: 'Follow-up & Reminder Discipline',
      detail: `${completedReminders} reminder(s) completed and ${pendingReminders} currently pending across your filtered applications.`,
      metricValue: `${pendingReminders} open`,
    })
  }

  return {
    filters,
    effectiveRange,
    filteredApplications,
    filteredInterviews,
    overview,
    monthlySeries,
    weeklySeries,
    pipelineStages,
    currentStatusBreakdown,
    workModeBreakdown,
    employmentTypeBreakdown,
    priorityBreakdown,
    companyBreakdown,
    insights,
    missingDataHints,
  }
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = value == null ? '' : String(value)
  // Guard against CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function buildAnalyticsCsv(
  applications: JobApplication[],
  interviews: InterviewRound[]
): string {
  const interviewsCountByApp = new Map<string, number>()
  for (const iv of interviews) {
    interviewsCountByApp.set(iv.applicationId, (interviewsCountByApp.get(iv.applicationId) ?? 0) + 1)
  }

  const headers = [
    'Company',
    'Job Title',
    'Status',
    'Priority',
    'Work Mode',
    'Employment Type',
    'Location',
    'Salary / Stipend',
    'Application Date',
    'Deadline',
    'Interviews Logged',
    'Job URL',
  ]

  const rows = applications.map((app) =>
    [
      app.companyName,
      app.jobTitle,
      app.status,
      app.priority,
      app.workMode,
      app.employmentType,
      app.jobLocation ?? '',
      app.salaryOrStipend ?? '',
      app.applicationDate,
      app.applicationDeadline ?? '',
      interviewsCountByApp.get(app.id) ?? 0,
      app.jobPostingUrl ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  )

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')
}
