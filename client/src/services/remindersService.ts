import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type {
  DbReminderTypeValue,
  Reminder,
  ReminderPriority,
  ReminderStatusValue,
} from '@/types'
import { fromDbReminderRow, type DbReminderRow } from '@/utils/schemaAdapters'

const REMINDER_SELECT =
  'id, user_id, application_id, interview_id, contact_id, title, description, reminder_type, due_at, priority, status, completed_at, created_at, updated_at, application:job_applications(company_name, job_title), contact:contacts(name)'

export const DB_REMINDER_TYPES: readonly DbReminderTypeValue[] = [
  'Follow-up',
  'Interview Preparation',
  'Application Deadline',
  'Assessment',
  'Recruiter Contact',
  'Other',
]

export interface ReminderFormInput {
  title: string
  reminderType: DbReminderTypeValue
  dueAt: string
  priority: ReminderPriority
  status: ReminderStatusValue
  applicationId?: string | null
  contactId?: string | null
  description?: string
}

export const remindersService = {
  async list(userId: string): Promise<Reminder[]> {
    if (!userId) throw new Error('Authentication is required.')

    const { data, error } = await supabase
      .from('reminders')
      .select(REMINDER_SELECT)
      .eq('user_id', userId)
      .order('due_at', { ascending: true })

    if (error) {
      throw new Error(`Failed to load reminders: ${error.message}`)
    }

    return ((data ?? []) as DbReminderRow[]).map(fromDbReminderRow)
  },

  async create(userId: string, input: ReminderFormInput): Promise<Reminder> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id: verifiedUserId,
        application_id: input.applicationId || null,
        contact_id: input.contactId || null,
        title: input.title.trim(),
        reminder_type: input.reminderType,
        due_at: new Date(input.dueAt).toISOString(),
        priority: input.priority,
        status: input.status,
        completed_at: input.status === 'Completed' ? new Date().toISOString() : null,
        description: input.description?.trim() || null,
      })
      .select(REMINDER_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to create reminder.')
    }

    return fromDbReminderRow(data as DbReminderRow)
  },

  async update(
    userId: string,
    reminderId: string,
    input: ReminderFormInput
  ): Promise<Reminder> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('reminders')
      .update({
        application_id: input.applicationId || null,
        contact_id: input.contactId || null,
        title: input.title.trim(),
        reminder_type: input.reminderType,
        due_at: new Date(input.dueAt).toISOString(),
        priority: input.priority,
        status: input.status,
        completed_at: input.status === 'Completed' ? new Date().toISOString() : null,
        description: input.description?.trim() || null,
      })
      .eq('id', reminderId)
      .eq('user_id', verifiedUserId)
      .select(REMINDER_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update reminder.')
    }

    return fromDbReminderRow(data as DbReminderRow)
  },

  async setStatus(
    userId: string,
    reminderId: string,
    status: ReminderStatusValue
  ): Promise<Reminder> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('reminders')
      .update({
        status,
        completed_at: status === 'Completed' ? new Date().toISOString() : null,
      })
      .eq('id', reminderId)
      .eq('user_id', verifiedUserId)
      .select(REMINDER_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update reminder status.')
    }

    return fromDbReminderRow(data as DbReminderRow)
  },

  async remove(userId: string, reminderId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('reminders')
      .delete()
      .eq('id', reminderId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete reminder: ${error.message}`)
    }
  },
}
