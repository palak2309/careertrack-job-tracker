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
import { API_BASE_URL, apiRequest } from '@/services/apiClient'
import { ACTIVE_PIPELINE_STATUSES, INTERVIEW_STAGE_STATUSES } from '@/utils/statusStyles'

const STORAGE_KEYS = {
  applications: 'careertrack.phase1.applications',
  interviews: 'careertrack.phase1.interviews',
  reminders: 'careertrack.phase1.reminders',
  activity: 'careertrack.phase1.activity',
}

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

function readLocalList<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  window.localStorage.setItem(key, JSON.stringify(items))
}

function computeMonthlyActivity(applications: JobApplication[]): MonthlyActivityPoint[] {
  const now = new Date()
  const buckets: { key: string; label: string; applications: number; interviews: number }[] = []

  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d)
    buckets.push({ key, label, applications: 0, interviews: 0 })
  }

  for (const app of applications) {
    const monthKey = app.applicationDate?.slice(0, 7)
    const bucket = buckets.find((b) => b.key === monthKey)
    if (bucket) {
      bucket.applications += 1
      if (INTERVIEW_STAGE_STATUSES.includes(app.status)) {
        bucket.interviews += 1
      }
    }
  }

  return buckets.map(({ label, applications: appsCount, interviews }) => ({
    month: label,
    applications: appsCount,
    interviews,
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
  interviews: InterviewRound[],
  reminders: Reminder[],
  activity: ActivityLog[]
): DashboardSummary {
  const pendingReminders = reminders.filter((r) => r.status === 'Pending')
  const upcomingInterviews = interviews.filter((i) => i.result === 'Pending' || !i.result)

  const stats = {
    totalApplications: applications.length,
    inProgress: applications.filter((a) => ACTIVE_PIPELINE_STATUSES.includes(a.status)).length,
    interviewsScheduled:
      upcomingInterviews.length > 0
        ? upcomingInterviews.length
        : applications.filter((a) => INTERVIEW_STAGE_STATUSES.includes(a.status)).length,
    offersReceived: applications.filter((a) => a.status === 'Offer Received').length,
    rejectedApplications: applications.filter((a) => a.status === 'Rejected').length,
    pendingFollowUps: pendingReminders.length,
  }

  const recentApplications = [...applications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  const recentActivity = [...activity]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  return {
    stats,
    monthlyActivity: computeMonthlyActivity(applications),
    statusDistribution: computeStatusDistribution(applications),
    recentApplications,
    upcomingInterviews: upcomingInterviews.slice(0, 5),
    pendingReminders: pendingReminders.slice(0, 5),
    recentActivity,
  }
}

export const dashboardService = {
  isBackendConfigured(): boolean {
    return Boolean(API_BASE_URL)
  },

  async getSummary(): Promise<DashboardSummary> {
    if (API_BASE_URL) {
      return apiRequest<DashboardSummary>('/api/dashboard/summary')
    }

    const applications = readLocalList<JobApplication>(STORAGE_KEYS.applications)
    const interviews = readLocalList<InterviewRound>(STORAGE_KEYS.interviews)
    const reminders = readLocalList<Reminder>(STORAGE_KEYS.reminders)
    const activity = readLocalList<ActivityLog>(STORAGE_KEYS.activity)

    return buildDashboardSummary(applications, interviews, reminders, activity)
  },

  async createQuickApplication(input: CreateQuickApplicationInput): Promise<JobApplication> {
    if (API_BASE_URL) {
      return apiRequest<JobApplication>('/api/applications', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    }

    const now = new Date().toISOString()
    const newApp: JobApplication = {
      id: crypto.randomUUID(),
      companyName: input.companyName,
      jobTitle: input.jobTitle,
      jobLocation: input.jobLocation || undefined,
      workMode: input.workMode,
      employmentType: input.employmentType,
      salaryOrStipend: input.salaryOrStipend || undefined,
      applicationDate: input.applicationDate,
      applicationDeadline: input.applicationDeadline || undefined,
      status: input.status,
      priority: input.priority,
      jobPostingUrl: input.jobPostingUrl || undefined,
      personalNotes: input.personalNotes || undefined,
      createdAt: now,
      updatedAt: now,
    }

    const existingApps = readLocalList<JobApplication>(STORAGE_KEYS.applications)
    writeLocalList(STORAGE_KEYS.applications, [newApp, ...existingApps])

    const log: ActivityLog = {
      id: crypto.randomUUID(),
      entityType: 'application',
      entityId: newApp.id,
      title: `Added ${newApp.jobTitle}`,
      description: `${newApp.companyName} · ${newApp.status}`,
      createdAt: now,
    }
    const existingActivity = readLocalList<ActivityLog>(STORAGE_KEYS.activity)
    writeLocalList(STORAGE_KEYS.activity, [log, ...existingActivity])

    return newApp
  },
}
