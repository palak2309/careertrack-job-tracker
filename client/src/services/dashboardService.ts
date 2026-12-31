import type {
  ActivityLog,
  ApplicationPriority,
  ApplicationStatus,
  DashboardSummary,
  EmploymentType,
  InterviewRound,
  JobApplication,
  MonthlyActivityPoint,
  Reminder,
  StatusDistributionPoint,
  WorkMode,
} from '@/types'
import { supabase } from '@/lib/supabase'
import { ACTIVE_PIPELINE_STATUSES } from '@/utils/statusStyles'
import {
  fromDbApplicationRow,
  fromDbInterviewRow,
  fromDbReminderRow,
  fromDbStatusHistoryRow,
  toDbApplicationPayload,
  type DbInterviewRow,
  type DbJobApplicationRow,
  type DbReminderRow,
  type DbStatusHistoryRow,
} from '@/utils/schemaAdapters'

const LEGACY_LOCAL_STORAGE_KEYS = [
  'careertrack.phase1.applications',
  'careertrack.phase1.interviews',
  'careertrack.phase1.reminders',
  'careertrack.phase1.activity',
] as const

export interface CreateQuickApplicationInput {
  companyName: string
  jobTitle: string
  jobLocation?: string
  workMode: WorkMode
  employmentType: EmploymentType
  salaryOrStipend?: string
  applicationDate: string
  applicationDeadline?: string
  status: ApplicationStatus
  priority: ApplicationPriority
  jobPostingUrl?: string
  personalNotes?: string
}

/**
 * Inspects whether legacy Phase 1 browser-only drafts exist in `localStorage`.
 * Does NOT import or upload them into Supabase.
 */
export function getLegacyLocalDraftCount(): number {
  try {
    const raw = window.localStorage.getItem('careertrack.phase1.applications')
    if (!raw) return 0
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.length : 0
  } catch {
    return 0
  }
}

export function clearLegacyLocalDrafts(): void {
  try {
    for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors
  }
}

function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  if (!year || !month) return yearMonth
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(
    new Date(year, month - 1, 1)
  )
}

/**
 * Groups actual database records by YYYY-MM in ascending chronological order.
 * Does not fabricate data points for months without database records.
 */
function computeMonthlyActivity(
  applications: JobApplication[],
  interviews: InterviewRound[]
): MonthlyActivityPoint[] {
  const map = new Map<string, { applications: number; interviews: number }>()

  for (const app of applications) {
    const monthKey = (app.applicationDate || app.createdAt).slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue
    const entry = map.get(monthKey) ?? { applications: 0, interviews: 0 }
    entry.applications += 1
    map.set(monthKey, entry)
  }

  for (const round of interviews) {
    const monthKey = round.interviewDate.slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue
    const entry = map.get(monthKey) ?? { applications: 0, interviews: 0 }
    entry.interviews += 1
    map.set(monthKey, entry)
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, counts]) => ({
      month: formatMonthLabel(monthKey),
      applications: counts.applications,
      interviews: counts.interviews,
    }))
}

function computeStatusDistribution(applications: JobApplication[]): StatusDistributionPoint[] {
  const counts = new Map<ApplicationStatus, number>()
  for (const app of applications) {
    counts.set(app.status, (counts.get(app.status) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([status, count]) => ({ status, count }))
}

export function buildDashboardSummary(
  applications: JobApplication[],
  upcomingInterviews: InterviewRound[],
  pendingReminders: Reminder[],
  recentActivity: ActivityLog[],
  allInterviewsForChart: InterviewRound[] = upcomingInterviews
): DashboardSummary {
  const stats = {
    totalApplications: applications.length,
    inProgress: applications.filter((a) => ACTIVE_PIPELINE_STATUSES.includes(a.status)).length,
    interviewsScheduled: upcomingInterviews.length,
    offersReceived: applications.filter((a) => a.status === 'Offer Received').length,
    rejectedApplications: applications.filter((a) => a.status === 'Rejected').length,
    pendingFollowUps: pendingReminders.length,
  }

  return {
    stats,
    monthlyActivity: computeMonthlyActivity(applications, allInterviewsForChart),
    statusDistribution: computeStatusDistribution(applications),
    recentApplications: applications.slice(0, 6),
    upcomingInterviews: upcomingInterviews.slice(0, 5),
    pendingReminders: pendingReminders.slice(0, 5),
    recentActivity: recentActivity.slice(0, 8),
  }
}

export const dashboardService = {
  async getSummary(userId: string): Promise<DashboardSummary> {
    if (!userId) {
      throw new Error('Authentication is required to load dashboard data.')
    }

    const nowIso = new Date().toISOString()

    const [appsRes, interviewsRes, remindersRes, historyRes] = await Promise.all([
      supabase
        .from('job_applications')
        .select(
          'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at, company:companies(name)'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('interviews')
        .select(
          'id, user_id, application_id, round_name, interview_type, scheduled_at, duration_minutes, meeting_link, location, interviewer_name, interviewer_email, preparation_notes, feedback, result, created_at, updated_at, application:job_applications(company_name, job_title)'
        )
        .eq('user_id', userId)
        .order('scheduled_at', { ascending: true }),
      supabase
        .from('reminders')
        .select(
          'id, user_id, application_id, interview_id, contact_id, title, description, reminder_type, due_at, priority, status, completed_at, created_at, updated_at, application:job_applications(company_name, job_title), contact:contacts(name)'
        )
        .eq('user_id', userId)
        .order('due_at', { ascending: true }),
      supabase
        .from('application_status_history')
        .select(
          'id, user_id, application_id, previous_status, new_status, changed_at, notes, application:job_applications(company_name, job_title)'
        )
        .eq('user_id', userId)
        .order('changed_at', { ascending: false })
        .limit(12),
    ])

    if (appsRes.error) {
      throw new Error(`Failed to load applications: ${appsRes.error.message}`)
    }
    if (interviewsRes.error) {
      throw new Error(`Failed to load interviews: ${interviewsRes.error.message}`)
    }
    if (remindersRes.error) {
      throw new Error(`Failed to load reminders: ${remindersRes.error.message}`)
    }
    if (historyRes.error) {
      throw new Error(`Failed to load status history: ${historyRes.error.message}`)
    }

    const applications = ((appsRes.data ?? []) as DbJobApplicationRow[]).map(fromDbApplicationRow)
    const rawInterviews = (interviewsRes.data ?? []) as DbInterviewRow[]
    const allInterviews = rawInterviews.map(fromDbInterviewRow)
    const upcomingInterviews = rawInterviews
      .filter(
        (row) =>
          row.scheduled_at >= nowIso && (row.result === 'Pending' || row.result === 'Rescheduled' || !row.result)
      )
      .map(fromDbInterviewRow)

    const allReminders = ((remindersRes.data ?? []) as DbReminderRow[]).map(fromDbReminderRow)
    const pendingReminders = allReminders.filter((rem) => rem.status === 'Pending')

    const statusActivity = ((historyRes.data ?? []) as DbStatusHistoryRow[]).map(
      fromDbStatusHistoryRow
    )
    const interviewActivity: ActivityLog[] = rawInterviews
      .map((row, index) => ({ row, mapped: allInterviews[index] }))
      .sort(
        (a, b) =>
          Date.parse(b.row.updated_at || b.row.created_at) -
          Date.parse(a.row.updated_at || a.row.created_at)
      )
      .slice(0, 8)
      .map(({ row, mapped }) => {
        const resultLabel =
          row.result && row.result !== 'Pending' ? ` · ${row.result}` : ''
        return {
          id: `interview-${row.id}`,
          entityType: 'interview',
          entityId: row.id,
          title: `Interview: ${row.round_name}${resultLabel}`,
          description: `${mapped?.companyName ?? 'Interview'} — ${mapped?.jobTitle ?? 'Application'}`,
          createdAt: row.updated_at || row.created_at,
        }
      })
    const reminderActivity: ActivityLog[] = allReminders
      .slice()
      .sort(
        (a, b) =>
          Date.parse(b.completedAt || b.updatedAt || b.createdAt || b.dueAt) -
          Date.parse(a.completedAt || a.updatedAt || a.createdAt || a.dueAt)
      )
      .slice(0, 8)
      .map((rem) => {
        const prefix =
          rem.status === 'Completed'
            ? 'Reminder completed'
            : rem.status === 'Dismissed'
              ? 'Reminder dismissed'
              : 'Reminder scheduled'
        return {
          id: `reminder-${rem.id}`,
          entityType: 'reminder',
          entityId: rem.id,
          title: `${prefix}: ${rem.title}`,
          description: `${rem.dbType}${rem.companyName ? ` · ${rem.companyName}` : ''}`,
          createdAt: rem.completedAt || rem.updatedAt || rem.createdAt || rem.dueAt,
        }
      })

    const recentActivity = [...statusActivity, ...interviewActivity, ...reminderActivity].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    )

    return buildDashboardSummary(
      applications,
      upcomingInterviews,
      pendingReminders,
      recentActivity,
      allInterviews
    )
  },

  async createQuickApplication(
    userId: string,
    input: CreateQuickApplicationInput
  ): Promise<JobApplication> {
    if (!userId) {
      throw new Error('Authentication is required to save an application.')
    }

    // Double-check verified active user before inserting
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user || userData.user.id !== userId) {
      throw new Error('Your session could not be verified. Please sign in again.')
    }

    const payload = toDbApplicationPayload({
      companyName: input.companyName,
      jobTitle: input.jobTitle,
      jobLocation: input.jobLocation,
      workMode: input.workMode,
      employmentType: input.employmentType,
      salaryOrStipend: input.salaryOrStipend,
      applicationDate: input.applicationDate,
      applicationDeadline: input.applicationDeadline,
      status: input.status,
      priority: input.priority,
      jobPostingUrl: input.jobPostingUrl,
      personalNotes: input.personalNotes,
    })

    const { data, error } = await supabase
      .from('job_applications')
      .insert({
        ...payload,
        user_id: userData.user.id,
      })
      .select(
        'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at, company:companies(name)'
      )
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to save application to database.')
    }

    return fromDbApplicationRow(data as DbJobApplicationRow)
  },
}
