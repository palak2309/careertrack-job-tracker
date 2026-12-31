import type {
  ActivityLog,
  ApplicationPriority,
  ApplicationStatus,
  CompanyRecord,
  EmploymentType,
  InterviewRound,
  JobApplication,
  NoteParentType,
  NoteRecord,
  RecruiterContact,
  Reminder,
  ReminderPriority,
  ReminderType,
  ResumeRecord,
  WorkMode,
} from '@/types'

/**
 * Exact PostgreSQL schema enums / CHECK constraint value unions
 * derived from `public.job_applications` and `public.reminders`.
 */
export type DbWorkMode = 'Remote' | 'Hybrid' | 'Onsite'
export type DbEmploymentType = 'Full-time' | 'Part-time' | 'Internship' | 'Contract' | 'Freelance'
export type DbReminderType =
  | 'Follow-up'
  | 'Interview Preparation'
  | 'Application Deadline'
  | 'Assessment'
  | 'Recruiter Contact'
  | 'Other'
export type DbReminderStatus = 'Pending' | 'Completed' | 'Dismissed'

export interface DbJobApplicationRow {
  id: string
  user_id: string
  company_id: string | null
  contact_id: string | null
  resume_id: string | null
  company_name: string
  job_title: string
  job_description: string | null
  job_url: string | null
  location: string | null
  work_mode: DbWorkMode | null
  employment_type: DbEmploymentType | null
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
  status: ApplicationStatus
  priority: ApplicationPriority
  application_date: string | null
  deadline: string | null
  notes: string | null
  created_at: string
  updated_at: string
  company?: { name: string } | { name: string }[] | null
  contact?: { name: string } | { name: string }[] | null
  resume?: { title: string; version: number } | { title: string; version: number }[] | null
}

export type DbInterviewType = 'Online' | 'Phone' | 'In-person'
export type DbInterviewResult = 'Pending' | 'Passed' | 'Failed' | 'Rescheduled' | 'Cancelled'

export interface DbInterviewRow {
  id: string
  user_id: string
  application_id: string
  round_name: string
  interview_type: DbInterviewType | null
  scheduled_at: string
  duration_minutes: number | null
  meeting_link: string | null
  location: string | null
  interviewer_name: string | null
  interviewer_email: string | null
  preparation_notes: string | null
  feedback: string | null
  result: DbInterviewResult | null
  created_at: string
  updated_at: string
  application?:
    | { company_name: string; job_title: string }
    | { company_name: string; job_title: string }[]
    | null
}

export interface DbStatusHistoryRow {
  id: string
  user_id: string
  application_id: string
  previous_status: ApplicationStatus | null
  new_status: ApplicationStatus
  changed_at: string
  notes: string | null
  application?:
    | { company_name: string; job_title: string }
    | { company_name: string; job_title: string }[]
    | null
}

export interface DbJobApplicationInsert {
  company_id?: string | null
  contact_id?: string | null
  resume_id?: string | null
  company_name: string
  job_title: string
  job_description?: string | null
  job_url?: string | null
  location?: string | null
  work_mode: DbWorkMode
  employment_type: DbEmploymentType
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
  status: ApplicationStatus
  priority: ApplicationPriority
  application_date: string
  deadline?: string | null
  notes?: string | null
}

export interface DbReminderRow {
  id: string
  user_id: string
  application_id: string | null
  interview_id: string | null
  contact_id: string | null
  title: string
  description: string | null
  reminder_type: DbReminderType
  due_at: string
  priority: ReminderPriority
  status: DbReminderStatus
  completed_at: string | null
  created_at: string
  updated_at: string
  application?:
    | { company_name: string; job_title: string }
    | { company_name: string; job_title: string }[]
    | null
  contact?: { name: string } | { name: string }[] | null
}

export interface DbCompanyRow {
  id: string
  user_id: string
  name: string
  website: string | null
  industry: string | null
  location: string | null
  linkedin_url: string | null
  logo_url: string | null
  description: string | null
  created_at: string
  updated_at: string
}

export interface DbContactRow {
  id: string
  user_id: string
  company_id: string | null
  name: string
  designation: string | null
  email: string | null
  phone: string | null
  linkedin_url: string | null
  notes: string | null
  last_contacted_at: string | null
  created_at: string
  updated_at: string
  company?: { name: string } | { name: string }[] | null
}

export interface DbNoteRow {
  id: string
  user_id: string
  application_id: string | null
  company_id: string | null
  contact_id: string | null
  interview_id: string | null
  title: string
  content: string
  is_pinned: boolean
  created_at: string
  updated_at: string
  application?:
    | { company_name: string; job_title: string }
    | { company_name: string; job_title: string }[]
    | null
  company?: { name: string } | { name: string }[] | null
  contact?: { name: string } | { name: string }[] | null
  interview?: { round_name: string } | { round_name: string }[] | null
}

const WORK_MODE_TO_DB: Record<WorkMode, DbWorkMode> = {
  Remote: 'Remote',
  Hybrid: 'Hybrid',
  'On-site': 'Onsite',
}

const DB_TO_WORK_MODE: Record<DbWorkMode, WorkMode> = {
  Remote: 'Remote',
  Hybrid: 'Hybrid',
  Onsite: 'On-site',
}

export function toDbWorkMode(mode: WorkMode): DbWorkMode {
  return WORK_MODE_TO_DB[mode]
}

export function fromDbWorkMode(mode: DbWorkMode | null | undefined): WorkMode {
  if (!mode) return 'Remote'
  return DB_TO_WORK_MODE[mode] ?? 'Remote'
}

const VALID_DB_EMPLOYMENT_TYPES: readonly DbEmploymentType[] = [
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
  'Freelance',
]

export function toDbEmploymentType(type: EmploymentType): DbEmploymentType {
  return VALID_DB_EMPLOYMENT_TYPES.includes(type) ? type : 'Full-time'
}

export function fromDbEmploymentType(type: DbEmploymentType | null | undefined): EmploymentType {
  if (!type) return 'Full-time'
  return VALID_DB_EMPLOYMENT_TYPES.includes(type) ? type : 'Full-time'
}

const REMINDER_TYPE_TO_DB: Record<ReminderType, DbReminderType> = {
  'Application follow-up': 'Follow-up',
  'Interview reminder': 'Interview Preparation',
  'Assessment deadline': 'Assessment',
  'Application deadline': 'Application Deadline',
  'Recruiter follow-up': 'Recruiter Contact',
  'Custom reminder': 'Other',
}

const DB_TO_REMINDER_TYPE: Record<DbReminderType, ReminderType> = {
  'Follow-up': 'Application follow-up',
  'Interview Preparation': 'Interview reminder',
  Assessment: 'Assessment deadline',
  'Application Deadline': 'Application deadline',
  'Recruiter Contact': 'Recruiter follow-up',
  Other: 'Custom reminder',
}

export function toDbReminderType(label: ReminderType): DbReminderType {
  return REMINDER_TYPE_TO_DB[label]
}

export function fromDbReminderType(dbType: DbReminderType): ReminderType {
  return DB_TO_REMINDER_TYPE[dbType] ?? 'Custom reminder'
}

export interface ParsedSalaryFields {
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
}

/**
 * Parses a display compensation string (e.g. "$120,000 - $145,000", "INR 50,000", "18 LPA")
 * into Postgres numeric `salary_min`, `salary_max`, and `salary_currency`.
 */
export function parseSalaryOrStipend(raw?: string | null): ParsedSalaryFields {
  const input = raw?.trim()
  if (!input) {
    return { salary_min: null, salary_max: null, salary_currency: 'INR' }
  }

  let salary_currency = 'INR'
  if (/\$|USD/i.test(input)) salary_currency = 'USD'
  else if (/€|EUR/i.test(input)) salary_currency = 'EUR'
  else if (/£|GBP/i.test(input)) salary_currency = 'GBP'
  else if (/₹|INR|LPA/i.test(input)) salary_currency = 'INR'

  const multiplier = /LPA/i.test(input) ? 100_000 : /\d\s*k\b/i.test(input) ? 1_000 : 1
  const numericMatches = input.match(/\d+(?:,\d+)*(?:\.\d+)?/g)

  if (!numericMatches || numericMatches.length === 0) {
    return { salary_min: null, salary_max: null, salary_currency }
  }

  const parsedValues = numericMatches
    .map((token) => Number(token.replace(/,/g, '')) * multiplier)
    .filter((n) => Number.isFinite(n) && n >= 0)

  if (parsedValues.length === 0) {
    return { salary_min: null, salary_max: null, salary_currency }
  }

  const first = parsedValues[0]
  const second = parsedValues[1] ?? first
  return {
    salary_min: Math.min(first, second),
    salary_max: Math.max(first, second),
    salary_currency,
  }
}

export function formatSalaryRange(
  salaryMin: number | null | undefined,
  salaryMax: number | null | undefined,
  currency = 'INR'
): string | undefined {
  if (salaryMin == null && salaryMax == null) return undefined

  const formatter = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  })
  const prefix = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `

  if (salaryMin != null && salaryMax != null && salaryMin !== salaryMax) {
    return `${prefix}${formatter.format(salaryMin)} - ${prefix}${formatter.format(salaryMax)}`
  }
  const value = salaryMin ?? salaryMax ?? 0
  return `${prefix}${formatter.format(value)}`
}

export function toDbApplicationPayload(
  app: Pick<
    JobApplication,
    | 'companyId'
    | 'recruiterId'
    | 'resumeId'
    | 'companyName'
    | 'jobTitle'
    | 'jobDescription'
    | 'jobPostingUrl'
    | 'jobLocation'
    | 'workMode'
    | 'employmentType'
    | 'salaryOrStipend'
    | 'applicationDate'
    | 'applicationDeadline'
    | 'status'
    | 'priority'
    | 'personalNotes'
  >
): DbJobApplicationInsert {
  const salary = parseSalaryOrStipend(app.salaryOrStipend)

  return {
    company_id: app.companyId ?? null,
    contact_id: app.recruiterId ?? null,
    resume_id: app.resumeId ?? null,
    company_name: app.companyName.trim(),
    job_title: app.jobTitle.trim(),
    job_description: app.jobDescription?.trim() || null,
    job_url: app.jobPostingUrl?.trim() || null,
    location: app.jobLocation?.trim() || null,
    work_mode: toDbWorkMode(app.workMode),
    employment_type: toDbEmploymentType(app.employmentType),
    salary_min: salary.salary_min,
    salary_max: salary.salary_max,
    salary_currency: salary.salary_currency,
    status: app.status,
    priority: app.priority,
    application_date: app.applicationDate,
    deadline: app.applicationDeadline?.trim() || null,
    notes: app.personalNotes?.trim() || null,
  }
}

function unwrapRelation<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null
  return Array.isArray(rel) ? (rel[0] ?? null) : rel
}

export function fromDbApplicationRow(row: DbJobApplicationRow): JobApplication {
  const linkedCompany = unwrapRelation(row.company)
  const linkedContact = unwrapRelation(row.contact)
  const linkedResume = unwrapRelation(row.resume)

  return {
    id: row.id,
    userId: row.user_id,
    companyId: row.company_id ?? undefined,
    recruiterId: row.contact_id ?? undefined,
    recruiterName: linkedContact?.name ?? undefined,
    resumeId: row.resume_id ?? undefined,
    resumeVersion: linkedResume ? `${linkedResume.title} (v${linkedResume.version})` : undefined,
    companyName: linkedCompany?.name || row.company_name,
    jobTitle: row.job_title,
    jobDescription: row.job_description ?? undefined,
    jobPostingUrl: row.job_url ?? undefined,
    jobLocation: row.location ?? undefined,
    workMode: fromDbWorkMode(row.work_mode),
    employmentType: fromDbEmploymentType(row.employment_type),
    salaryOrStipend: formatSalaryRange(row.salary_min, row.salary_max, row.salary_currency),
    applicationDate: row.application_date ?? row.created_at.slice(0, 10),
    applicationDeadline: row.deadline ?? undefined,
    status: row.status,
    priority: row.priority,
    personalNotes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function fromDbInterviewRow(row: DbInterviewRow): InterviewRound {
  const app = unwrapRelation(row.application)
  const scheduledDate = new Date(row.scheduled_at)
  const interviewTime = Number.isNaN(scheduledDate.getTime())
    ? 'TBD'
    : new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(scheduledDate)

  const normalizedResult: InterviewRound['result'] =
    row.result === 'Passed' ||
    row.result === 'Failed' ||
    row.result === 'Rescheduled' ||
    row.result === 'Cancelled' ||
    row.result === 'Pending'
      ? row.result
      : 'Pending'

  return {
    id: row.id,
    applicationId: row.application_id,
    companyName: app?.company_name || 'Company',
    jobTitle: app?.job_title || 'Role',
    roundName: row.round_name,
    interviewType: row.interview_type ?? 'Online',
    scheduledAt: row.scheduled_at,
    interviewDate: row.scheduled_at.slice(0, 10),
    interviewTime,
    durationMinutes: row.duration_minutes ?? undefined,
    location: row.location ?? undefined,
    meetingLink: row.meeting_link ?? undefined,
    interviewerName: row.interviewer_name ?? undefined,
    interviewerContact: row.interviewer_email ?? undefined,
    interviewNotes: row.preparation_notes ?? undefined,
    feedback: row.feedback ?? undefined,
    result: normalizedResult,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function fromDbStatusHistoryRow(row: DbStatusHistoryRow): ActivityLog {
  const app = unwrapRelation(row.application)
  const roleLabel = app ? `${app.job_title} · ${app.company_name}` : 'Application status'
  const stageText = row.previous_status
    ? `${row.previous_status} → ${row.new_status}`
    : row.new_status
  const detailText = row.notes ? `${stageText} · ${row.notes}` : stageText

  return {
    id: row.id,
    entityType: 'application',
    entityId: row.application_id,
    title: roleLabel,
    description: detailText,
    createdAt: row.changed_at,
  }
}

export function fromDbReminderRow(row: DbReminderRow): Reminder {
  const app = unwrapRelation(row.application)
  const contact = unwrapRelation(row.contact)

  return {
    id: row.id,
    applicationId: row.application_id ?? undefined,
    interviewId: row.interview_id ?? undefined,
    contactId: row.contact_id ?? undefined,
    applicationTitle: app?.job_title,
    companyName: app?.company_name,
    contactName: contact?.name,
    title: row.title,
    type: fromDbReminderType(row.reminder_type),
    dbType: row.reminder_type,
    dueAt: row.due_at,
    priority: row.priority,
    status: row.status,
    completedAt: row.completed_at ?? undefined,
    notes: row.description ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function fromDbCompanyRow(row: DbCompanyRow): CompanyRecord {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    website: row.website ?? undefined,
    industry: row.industry ?? undefined,
    location: row.location ?? undefined,
    linkedinUrl: row.linkedin_url ?? undefined,
    logoUrl: row.logo_url ?? undefined,
    description: row.description ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function fromDbContactRow(row: DbContactRow): RecruiterContact {
  const company = unwrapRelation(row.company)

  return {
    id: row.id,
    userId: row.user_id,
    companyId: row.company_id ?? undefined,
    companyName: company?.name ?? undefined,
    name: row.name,
    designation: row.designation ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    linkedinUrl: row.linkedin_url ?? undefined,
    notes: row.notes ?? undefined,
    lastContactedAt: row.last_contacted_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function fromDbNoteRow(row: DbNoteRow): NoteRecord {
  const app = unwrapRelation(row.application)
  const company = unwrapRelation(row.company)
  const contact = unwrapRelation(row.contact)
  const interview = unwrapRelation(row.interview)

  let parentType: NoteParentType = 'application'
  let parentLabel: string | undefined
  if (row.application_id) {
    parentType = 'application'
    parentLabel = app ? `${app.job_title} · ${app.company_name}` : 'Application'
  } else if (row.company_id) {
    parentType = 'company'
    parentLabel = company?.name ?? 'Company'
  } else if (row.contact_id) {
    parentType = 'contact'
    parentLabel = contact?.name ?? 'Recruiter'
  } else if (row.interview_id) {
    parentType = 'interview'
    parentLabel = interview?.round_name ?? 'Interview'
  }

  return {
    id: row.id,
    userId: row.user_id,
    applicationId: row.application_id ?? undefined,
    companyId: row.company_id ?? undefined,
    contactId: row.contact_id ?? undefined,
    interviewId: row.interview_id ?? undefined,
    parentType,
    parentLabel,
    title: row.title,
    content: row.content,
    isPinned: row.is_pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export interface DbResumeRow {
  id: string
  user_id: string
  title: string
  file_name: string
  storage_path: string
  file_size: number
  mime_type: string
  description: string | null
  version: number
  is_default: boolean
  created_at: string
  updated_at: string
}

export function fromDbResumeRow(row: DbResumeRow): ResumeRecord {
  const format = row.mime_type === 'application/pdf' ? 'PDF' : 'DOCX'

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    fileName: row.file_name,
    storagePath: row.storage_path,
    fileSize: Number(row.file_size),
    mimeType: row.mime_type,
    format,
    description: row.description ?? undefined,
    version: row.version,
    isDefault: row.is_default,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
