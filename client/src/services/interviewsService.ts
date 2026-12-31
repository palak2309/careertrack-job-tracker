import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { InterviewResult, InterviewRound, InterviewType, NoteRecord } from '@/types'
import {
  fromDbInterviewRow,
  fromDbNoteRow,
  type DbInterviewRow,
  type DbNoteRow,
} from '@/utils/schemaAdapters'

const INTERVIEW_SELECT =
  'id, user_id, application_id, round_name, interview_type, scheduled_at, duration_minutes, meeting_link, location, interviewer_name, interviewer_email, preparation_notes, feedback, result, created_at, updated_at, application:job_applications(company_name, job_title)'

export interface InterviewFormInput {
  applicationId: string
  roundName: string
  interviewType: InterviewType
  scheduledAt: string
  durationMinutes?: number | null
  meetingLink?: string
  location?: string
  interviewerName?: string
  interviewerEmail?: string
  preparationNotes?: string
  feedback?: string
  result: InterviewResult
}

export interface InterviewDetailData {
  interview: InterviewRound
  notes: NoteRecord[]
}

export const interviewsService = {
  async list(userId: string): Promise<InterviewRound[]> {
    if (!userId) throw new Error('Authentication is required.')

    const { data, error } = await supabase
      .from('interviews')
      .select(INTERVIEW_SELECT)
      .eq('user_id', userId)
      .order('scheduled_at', { ascending: true })

    if (error) {
      throw new Error(`Failed to load interviews: ${error.message}`)
    }

    return ((data ?? []) as DbInterviewRow[]).map(fromDbInterviewRow)
  },

  async getDetail(userId: string, interviewId: string): Promise<InterviewDetailData | null> {
    if (!userId) throw new Error('Authentication is required.')

    const [interviewRes, notesRes] = await Promise.all([
      supabase
        .from('interviews')
        .select(INTERVIEW_SELECT)
        .eq('id', interviewId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('notes')
        .select(
          'id, user_id, application_id, company_id, contact_id, interview_id, title, content, is_pinned, created_at, updated_at, interview:interviews(round_name)'
        )
        .eq('user_id', userId)
        .eq('interview_id', interviewId)
        .order('is_pinned', { ascending: false })
        .order('updated_at', { ascending: false }),
    ])

    if (interviewRes.error) {
      throw new Error(`Failed to load interview details: ${interviewRes.error.message}`)
    }
    if (!interviewRes.data) return null
    if (notesRes.error) {
      throw new Error(`Failed to load interview notes: ${notesRes.error.message}`)
    }

    return {
      interview: fromDbInterviewRow(interviewRes.data as DbInterviewRow),
      notes: ((notesRes.data ?? []) as DbNoteRow[]).map(fromDbNoteRow),
    }
  },

  async create(userId: string, input: InterviewFormInput): Promise<InterviewRound> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('interviews')
      .insert({
        user_id: verifiedUserId,
        application_id: input.applicationId,
        round_name: input.roundName.trim(),
        interview_type: input.interviewType,
        scheduled_at: new Date(input.scheduledAt).toISOString(),
        duration_minutes: input.durationMinutes ?? null,
        meeting_link: input.meetingLink?.trim() || null,
        location: input.location?.trim() || null,
        interviewer_name: input.interviewerName?.trim() || null,
        interviewer_email: input.interviewerEmail?.trim() || null,
        preparation_notes: input.preparationNotes?.trim() || null,
        feedback: input.feedback?.trim() || null,
        result: input.result,
      })
      .select(INTERVIEW_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to schedule interview.')
    }

    return fromDbInterviewRow(data as DbInterviewRow)
  },

  async update(
    userId: string,
    interviewId: string,
    input: InterviewFormInput
  ): Promise<InterviewRound> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('interviews')
      .update({
        application_id: input.applicationId,
        round_name: input.roundName.trim(),
        interview_type: input.interviewType,
        scheduled_at: new Date(input.scheduledAt).toISOString(),
        duration_minutes: input.durationMinutes ?? null,
        meeting_link: input.meetingLink?.trim() || null,
        location: input.location?.trim() || null,
        interviewer_name: input.interviewerName?.trim() || null,
        interviewer_email: input.interviewerEmail?.trim() || null,
        preparation_notes: input.preparationNotes?.trim() || null,
        feedback: input.feedback?.trim() || null,
        result: input.result,
      })
      .eq('id', interviewId)
      .eq('user_id', verifiedUserId)
      .select(INTERVIEW_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update interview.')
    }

    return fromDbInterviewRow(data as DbInterviewRow)
  },

  async remove(userId: string, interviewId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('interviews')
      .delete()
      .eq('id', interviewId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete interview: ${error.message}`)
    }
  },
}
