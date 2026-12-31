import { supabase } from '@/lib/supabase'
import type {
  ApplicationPriority,
  ApplicationStatus,
  EmploymentType,
  InterviewRound,
  JobApplication,
  Reminder,
  WorkMode,
} from '@/types'
import {
  getTransitionBlockedReason,
  isKnownApplicationStatus,
  isValidStatusTransition,
} from '@/utils/applicationTransitions'
import {
  fromDbApplicationRow,
  fromDbInterviewRow,
  fromDbReminderRow,
  toDbApplicationPayload,
  type DbInterviewRow,
  type DbJobApplicationRow,
  type DbReminderRow,
  type DbStatusHistoryRow,
} from '@/utils/schemaAdapters'

const APPLICATION_SELECT =
  'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at, company:companies(name), contact:contacts(name), resume:resumes(title, version)'

export interface ApplicationFormInput {
  companyName: string
  jobTitle: string
  jobDescription?: string
  jobPostingUrl?: string
  jobLocation?: string
  workMode: WorkMode
  employmentType: EmploymentType
  salaryOrStipend?: string
  applicationDate: string
  applicationDeadline?: string
  status: ApplicationStatus
  priority: ApplicationPriority
  resumeId?: string
  personalNotes?: string
}

export interface ApplicationStatusHistoryEntry {
  id: string
  applicationId: string
  previousStatus: ApplicationStatus | null
  newStatus: ApplicationStatus
  changedAt: string
  notes: string | null
}

export interface ApplicationDetailData {
  application: JobApplication
  statusHistory: ApplicationStatusHistoryEntry[]
  interviews: InterviewRound[]
  reminders: Reminder[]
}

async function requireVerifiedUserId(expectedUserId: string): Promise<string> {
  if (!expectedUserId) {
    throw new Error('Authentication is required.')
  }
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user || data.user.id !== expectedUserId) {
    throw new Error('Your session could not be verified. Please sign in again.')
  }
  return data.user.id
}

function mapHistoryRow(row: DbStatusHistoryRow): ApplicationStatusHistoryEntry {
  return {
    id: row.id,
    applicationId: row.application_id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changedAt: row.changed_at,
    notes: row.notes,
  }
}

export const applicationsService = {
  async list(userId: string): Promise<JobApplication[]> {
    if (!userId) {
      throw new Error('Authentication is required to load applications.')
    }

    const { data, error } = await supabase
      .from('job_applications')
      .select(APPLICATION_SELECT)
      .eq('user_id', userId)
      .order('application_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to load applications: ${error.message}`)
    }

    return ((data ?? []) as DbJobApplicationRow[]).map(fromDbApplicationRow)
  },

  async getDetail(userId: string, applicationId: string): Promise<ApplicationDetailData | null> {
    if (!userId) {
      throw new Error('Authentication is required to view application details.')
    }

    const [appRes, historyRes, interviewsRes, remindersRes] = await Promise.all([
      supabase
        .from('job_applications')
        .select(APPLICATION_SELECT)
        .eq('id', applicationId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('application_status_history')
        .select('id, user_id, application_id, previous_status, new_status, changed_at, notes')
        .eq('application_id', applicationId)
        .eq('user_id', userId)
        .order('changed_at', { ascending: false }),
      supabase
        .from('interviews')
        .select(
          'id, user_id, application_id, round_name, interview_type, scheduled_at, duration_minutes, meeting_link, location, interviewer_name, interviewer_email, preparation_notes, feedback, result, created_at, updated_at, application:job_applications(company_name, job_title)'
        )
        .eq('application_id', applicationId)
        .eq('user_id', userId)
        .order('scheduled_at', { ascending: true }),
      supabase
        .from('reminders')
        .select(
          'id, user_id, application_id, interview_id, contact_id, title, description, reminder_type, due_at, priority, status, completed_at, created_at, updated_at'
        )
        .eq('application_id', applicationId)
        .eq('user_id', userId)
        .order('due_at', { ascending: true }),
    ])

    if (appRes.error) {
      throw new Error(`Failed to load application details: ${appRes.error.message}`)
    }
    if (!appRes.data) {
      return null
    }
    if (historyRes.error) {
      throw new Error(`Failed to load status history: ${historyRes.error.message}`)
    }
    if (interviewsRes.error) {
      throw new Error(`Failed to load linked interviews: ${interviewsRes.error.message}`)
    }
    if (remindersRes.error) {
      throw new Error(`Failed to load linked reminders: ${remindersRes.error.message}`)
    }

    return {
      application: fromDbApplicationRow(appRes.data as DbJobApplicationRow),
      statusHistory: ((historyRes.data ?? []) as DbStatusHistoryRow[]).map(mapHistoryRow),
      interviews: ((interviewsRes.data ?? []) as DbInterviewRow[]).map(fromDbInterviewRow),
      reminders: ((remindersRes.data ?? []) as DbReminderRow[]).map(fromDbReminderRow),
    }
  },

  async create(userId: string, input: ApplicationFormInput): Promise<JobApplication> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    if (!isKnownApplicationStatus(input.status)) {
      throw new Error(`Unsupported application status "${input.status}".`)
    }

    const payload = toDbApplicationPayload({
      companyName: input.companyName,
      jobTitle: input.jobTitle,
      jobDescription: input.jobDescription,
      jobPostingUrl: input.jobPostingUrl,
      jobLocation: input.jobLocation,
      workMode: input.workMode,
      employmentType: input.employmentType,
      salaryOrStipend: input.salaryOrStipend,
      applicationDate: input.applicationDate,
      applicationDeadline: input.applicationDeadline,
      status: input.status,
      priority: input.priority,
      resumeId: input.resumeId,
      personalNotes: input.personalNotes,
    })

    const { data, error } = await supabase
      .from('job_applications')
      .insert({
        ...payload,
        user_id: verifiedUserId,
      })
      .select(APPLICATION_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to create application.')
    }

    return fromDbApplicationRow(data as DbJobApplicationRow)
  },

  async update(
    userId: string,
    applicationId: string,
    input: ApplicationFormInput,
    previousStatus?: ApplicationStatus
  ): Promise<JobApplication> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    if (!isKnownApplicationStatus(input.status)) {
      throw new Error(`Unsupported application status "${input.status}".`)
    }

    if (previousStatus && previousStatus !== input.status) {
      if (!isValidStatusTransition(previousStatus, input.status)) {
        throw new Error(getTransitionBlockedReason(previousStatus, input.status))
      }
    }

    const payload = toDbApplicationPayload({
      companyName: input.companyName,
      jobTitle: input.jobTitle,
      jobDescription: input.jobDescription,
      jobPostingUrl: input.jobPostingUrl,
      jobLocation: input.jobLocation,
      workMode: input.workMode,
      employmentType: input.employmentType,
      salaryOrStipend: input.salaryOrStipend,
      applicationDate: input.applicationDate,
      applicationDeadline: input.applicationDeadline,
      status: input.status,
      priority: input.priority,
      resumeId: input.resumeId,
      personalNotes: input.personalNotes,
    })

    const { data, error } = await supabase
      .from('job_applications')
      .update(payload)
      .eq('id', applicationId)
      .eq('user_id', verifiedUserId)
      .select(APPLICATION_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update application.')
    }

    return fromDbApplicationRow(data as DbJobApplicationRow)
  },

  async updateStatus(
    userId: string,
    applicationId: string,
    fromStatus: ApplicationStatus,
    toStatus: ApplicationStatus
  ): Promise<JobApplication> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    if (!isValidStatusTransition(fromStatus, toStatus)) {
      throw new Error(getTransitionBlockedReason(fromStatus, toStatus))
    }

    const { data, error } = await supabase
      .from('job_applications')
      .update({ status: toStatus })
      .eq('id', applicationId)
      .eq('user_id', verifiedUserId)
      .select(APPLICATION_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update application status.')
    }

    return fromDbApplicationRow(data as DbJobApplicationRow)
  },

  async remove(userId: string, applicationId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('job_applications')
      .delete()
      .eq('id', applicationId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete application: ${error.message}`)
    }
  },
}
