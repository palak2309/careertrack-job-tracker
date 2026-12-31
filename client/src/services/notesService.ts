import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { NoteParentType, NoteRecord } from '@/types'
import { fromDbNoteRow, type DbNoteRow } from '@/utils/schemaAdapters'

const NOTE_SELECT =
  'id, user_id, application_id, company_id, contact_id, interview_id, title, content, is_pinned, created_at, updated_at, application:job_applications(company_name, job_title), company:companies(name), contact:contacts(name), interview:interviews(round_name)'

export interface NoteFormInput {
  parentType: NoteParentType
  parentId: string
  title: string
  content: string
  isPinned?: boolean
}

function mapParentColumns(parentType: NoteParentType, parentId: string) {
  if (!parentId) {
    throw new Error('Every note must be linked to an application, company, contact, or interview.')
  }
  return {
    application_id: parentType === 'application' ? parentId : null,
    company_id: parentType === 'company' ? parentId : null,
    contact_id: parentType === 'contact' ? parentId : null,
    interview_id: parentType === 'interview' ? parentId : null,
  }
}

export const notesService = {
  async listByParent(
    userId: string,
    parentType: NoteParentType,
    parentId: string
  ): Promise<NoteRecord[]> {
    if (!userId) throw new Error('Authentication is required.')

    const col =
      parentType === 'application'
        ? 'application_id'
        : parentType === 'company'
          ? 'company_id'
          : parentType === 'contact'
            ? 'contact_id'
            : 'interview_id'

    const { data, error } = await supabase
      .from('notes')
      .select(NOTE_SELECT)
      .eq('user_id', userId)
      .eq(col, parentId)
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to load notes: ${error.message}`)
    }

    return ((data ?? []) as DbNoteRow[]).map(fromDbNoteRow)
  },

  async create(userId: string, input: NoteFormInput): Promise<NoteRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const parentCols = mapParentColumns(input.parentType, input.parentId)

    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: verifiedUserId,
        ...parentCols,
        title: input.title.trim(),
        content: input.content.trim(),
        is_pinned: Boolean(input.isPinned),
      })
      .select(NOTE_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to create note.')
    }

    return fromDbNoteRow(data as DbNoteRow)
  },

  async update(
    userId: string,
    noteId: string,
    updates: { title: string; content: string; isPinned?: boolean }
  ): Promise<NoteRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('notes')
      .update({
        title: updates.title.trim(),
        content: updates.content.trim(),
        ...(updates.isPinned !== undefined ? { is_pinned: updates.isPinned } : {}),
      })
      .eq('id', noteId)
      .eq('user_id', verifiedUserId)
      .select(NOTE_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update note.')
    }

    return fromDbNoteRow(data as DbNoteRow)
  },

  async remove(userId: string, noteId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', noteId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete note: ${error.message}`)
    }
  },
}
