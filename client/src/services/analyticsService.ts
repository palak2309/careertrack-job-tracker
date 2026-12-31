import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { ApplicationStatus } from '@/types'
import type { AnalyticsRawDataset, AnalyticsStatusHistoryEntry } from '@/utils/analyticsEngine'
import {
  fromDbApplicationRow,
  fromDbInterviewRow,
  fromDbReminderRow,
  type DbInterviewRow,
  type DbJobApplicationRow,
  type DbReminderRow,
} from '@/utils/schemaAdapters'

interface DbHistoryAnalyticsRow {
  id: string
  application_id: string
  previous_status: ApplicationStatus | null
  new_status: ApplicationStatus
  changed_at: string
}

export const analyticsService = {
  async getDataset(userId: string): Promise<AnalyticsRawDataset> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const [appsRes, historyRes, interviewsRes, remindersRes, companiesCountRes, contactsCountRes] =
      await Promise.all([
        supabase
          .from('job_applications')
          .select(
            'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at, company:companies(name), contact:contacts(name), resume:resumes(title, version)'
          )
          .eq('user_id', verifiedUserId)
          .order('application_date', { ascending: false, nullsFirst: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('application_status_history')
          .select('id, application_id, previous_status, new_status, changed_at')
          .eq('user_id', verifiedUserId)
          .order('changed_at', { ascending: true }),
        supabase
          .from('interviews')
          .select(
            'id, user_id, application_id, round_name, interview_type, scheduled_at, duration_minutes, meeting_link, location, interviewer_name, interviewer_email, preparation_notes, feedback, result, created_at, updated_at, application:job_applications(company_name, job_title)'
          )
          .eq('user_id', verifiedUserId)
          .order('scheduled_at', { ascending: true }),
        supabase
          .from('reminders')
          .select(
            'id, user_id, application_id, interview_id, contact_id, title, description, reminder_type, due_at, priority, status, completed_at, created_at, updated_at, application:job_applications(company_name, job_title), contact:contacts(name)'
          )
          .eq('user_id', verifiedUserId),
        supabase
          .from('companies')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', verifiedUserId),
        supabase
          .from('contacts')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', verifiedUserId),
      ])

    if (appsRes.error) {
      throw new Error(`Failed to load applications for analytics: ${appsRes.error.message}`)
    }
    if (historyRes.error) {
      throw new Error(`Failed to load status history for analytics: ${historyRes.error.message}`)
    }
    if (interviewsRes.error) {
      throw new Error(`Failed to load interviews for analytics: ${interviewsRes.error.message}`)
    }
    if (remindersRes.error) {
      throw new Error(`Failed to load reminders for analytics: ${remindersRes.error.message}`)
    }
    if (companiesCountRes.error) {
      throw new Error(`Failed to count companies: ${companiesCountRes.error.message}`)
    }
    if (contactsCountRes.error) {
      throw new Error(`Failed to count contacts: ${contactsCountRes.error.message}`)
    }

    const applications = ((appsRes.data ?? []) as DbJobApplicationRow[]).map(fromDbApplicationRow)
    const statusHistory: AnalyticsStatusHistoryEntry[] = (
      (historyRes.data ?? []) as DbHistoryAnalyticsRow[]
    ).map((row) => ({
      id: row.id,
      applicationId: row.application_id,
      previousStatus: row.previous_status,
      newStatus: row.new_status,
      changedAt: row.changed_at,
    }))
    const interviews = ((interviewsRes.data ?? []) as DbInterviewRow[]).map(fromDbInterviewRow)
    const reminders = ((remindersRes.data ?? []) as DbReminderRow[]).map(fromDbReminderRow)

    return {
      applications,
      statusHistory,
      interviews,
      reminders,
      companiesCount: companiesCountRes.count ?? 0,
      contactsCount: contactsCountRes.count ?? 0,
    }
  },
}
