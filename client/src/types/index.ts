export type WorkMode = 'Remote' | 'Hybrid' | 'On-site'

export type EmploymentType = 'Internship' | 'Full-time' | 'Part-time' | 'Contract'

export type ApplicationPriority = 'High' | 'Medium' | 'Low'

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Assessment'
  | 'Screening'
  | 'Interview'
  | 'Technical Round'
  | 'HR Round'
  | 'Offer Received'
  | 'Rejected'
  | 'Withdrawn'

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Assessment',
  'Screening',
  'Interview',
  'Technical Round',
  'HR Round',
  'Offer Received',
  'Rejected',
  'Withdrawn',
]

export type ReminderType =
  | 'Application follow-up'
  | 'Interview reminder'
  | 'Assessment deadline'
  | 'Application deadline'
  | 'Recruiter follow-up'
  | 'Custom reminder'

export type ReminderPriority = 'High' | 'Medium' | 'Low'

export interface JobApplication {
  id: string
  userId?: string
  companyId?: string
  companyName: string
  jobTitle: string
  jobDescription?: string
  jobPostingUrl?: string
  jobLocation?: string
  workMode: WorkMode
  employmentType: EmploymentType
  salaryOrStipend?: string
  applicationDate: string // ISO date string YYYY-MM-DD
  applicationDeadline?: string
  status: ApplicationStatus
  resumeVersion?: string
  recruiterId?: string
  recruiterName?: string
  priority: ApplicationPriority
  personalNotes?: string
  createdAt: string
  updatedAt: string
}

export interface InterviewRound {
  id: string
  applicationId: string
  companyName: string
  jobTitle: string
  roundName: string
  interviewType: string
  interviewDate: string
  interviewTime: string
  meetingLink?: string
  interviewerName?: string
  interviewerContact?: string
  interviewNotes?: string
  feedback?: string
  result?: 'Pending' | 'Passed' | 'Failed' | 'Rescheduled'
}

export interface Reminder {
  id: string
  applicationId?: string
  title: string
  type: ReminderType
  dueAt: string // ISO datetime
  priority: ReminderPriority
  status: 'Pending' | 'Completed'
  notes?: string
}

export interface ActivityLog {
  id: string
  entityType: 'application' | 'interview' | 'reminder' | 'company' | 'recruiter' | 'resume'
  entityId: string
  title: string
  description: string
  createdAt: string
}

export interface DashboardStats {
  totalApplications: number
  inProgress: number
  interviewsScheduled: number
  offersReceived: number
  rejectedApplications: number
  pendingFollowUps: number
}

export interface MonthlyActivityPoint {
  month: string
  applications: number
  interviews: number
}

export interface StatusDistributionPoint {
  status: ApplicationStatus
  count: number
}

export interface DashboardSummary {
  stats: DashboardStats
  monthlyActivity: MonthlyActivityPoint[]
  statusDistribution: StatusDistributionPoint[]
  recentApplications: JobApplication[]
  upcomingInterviews: InterviewRound[]
  pendingReminders: Reminder[]
  recentActivity: ActivityLog[]
}
