export type WorkMode = 'Remote' | 'Hybrid' | 'On-site'

export type EmploymentType = 'Internship' | 'Full-time' | 'Part-time' | 'Contract' | 'Freelance'

export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  timezone: string
  created_at: string
  updated_at: string
}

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
  resumeId?: string
  resumeVersion?: string
  recruiterId?: string
  recruiterName?: string
  priority: ApplicationPriority
  personalNotes?: string
  createdAt: string
  updatedAt: string
}

export type InterviewType = 'Online' | 'Phone' | 'In-person'
export type InterviewResult = 'Pending' | 'Passed' | 'Failed' | 'Rescheduled' | 'Cancelled'

export interface InterviewRound {
  id: string
  applicationId: string
  companyName: string
  jobTitle: string
  roundName: string
  interviewType: InterviewType | string
  scheduledAt: string
  interviewDate: string
  interviewTime: string
  durationMinutes?: number
  location?: string
  meetingLink?: string
  interviewerName?: string
  interviewerContact?: string
  interviewNotes?: string
  feedback?: string
  result?: InterviewResult
  createdAt?: string
  updatedAt?: string
}

export type DbReminderTypeValue =
  | 'Follow-up'
  | 'Interview Preparation'
  | 'Application Deadline'
  | 'Assessment'
  | 'Recruiter Contact'
  | 'Other'

export type ReminderStatusValue = 'Pending' | 'Completed' | 'Dismissed'

export interface Reminder {
  id: string
  applicationId?: string
  interviewId?: string
  contactId?: string
  applicationTitle?: string
  companyName?: string
  contactName?: string
  title: string
  type: ReminderType
  dbType: DbReminderTypeValue
  dueAt: string // ISO datetime
  priority: ReminderPriority
  status: ReminderStatusValue
  completedAt?: string
  notes?: string
  createdAt?: string
  updatedAt?: string
}

export interface CompanyRecord {
  id: string
  userId: string
  name: string
  website?: string
  industry?: string
  location?: string
  linkedinUrl?: string
  logoUrl?: string
  description?: string
  createdAt: string
  updatedAt: string
}

export interface RecruiterContact {
  id: string
  userId: string
  companyId?: string
  companyName?: string
  name: string
  designation?: string
  email?: string
  phone?: string
  linkedinUrl?: string
  notes?: string
  lastContactedAt?: string
  createdAt: string
  updatedAt: string
}

export type NoteParentType = 'application' | 'company' | 'contact' | 'interview'

export interface NoteRecord {
  id: string
  userId: string
  applicationId?: string
  companyId?: string
  contactId?: string
  interviewId?: string
  parentType: NoteParentType
  parentLabel?: string
  title: string
  content: string
  isPinned: boolean
  createdAt: string
  updatedAt: string
}

export type ResumeFormat = 'PDF' | 'DOCX'

export interface ResumeLinkedApplication {
  id: string
  companyName: string
  jobTitle: string
  status: ApplicationStatus
}

export interface ResumeRecord {
  id: string
  userId: string
  title: string
  fileName: string
  storagePath: string
  fileSize: number
  mimeType: string
  format: ResumeFormat
  description?: string
  version: number
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface ResumeWithApplications {
  resume: ResumeRecord
  linkedApplications: ResumeLinkedApplication[]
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
