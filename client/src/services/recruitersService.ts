import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { JobApplication, NoteRecord, RecruiterContact } from '@/types'
import {
  fromDbApplicationRow,
  fromDbContactRow,
  fromDbNoteRow,
  type DbContactRow,
  type DbJobApplicationRow,
  type DbNoteRow,
} from '@/utils/schemaAdapters'

const CONTACT_SELECT =
  'id, user_id, company_id, name, designation, email, phone, linkedin_url, notes, last_contacted_at, created_at, updated_at, company:companies(name)'

export interface RecruiterFormInput {
  name: string
  companyId?: string | null
  designation?: string
  email?: string
  phone?: string
  linkedinUrl?: string
  lastContactedAt?: string
  notes?: string
}

export interface RecruiterWithCount {
  contact: RecruiterContact
  applicationsCount: number
}

export interface RecruiterDetailData {
  contact: RecruiterContact
  applications: JobApplication[]
  notes: NoteRecord[]
}

export const recruitersService = {
  async list(userId: string): Promise<RecruiterWithCount[]> {
    if (!userId) throw new Error('Authentication is required.')

    const [contactsRes, appsRes] = await Promise.all([
      supabase
        .from('contacts')
        .select(CONTACT_SELECT)
        .eq('user_id', userId)
        .order('name', { ascending: true }),
      supabase
        .from('job_applications')
        .select('id, contact_id')
        .eq('user_id', userId)
        .not('contact_id', 'is', null),
    ])

    if (contactsRes.error) {
      throw new Error(`Failed to load contacts: ${contactsRes.error.message}`)
    }
    if (appsRes.error) {
      throw new Error(`Failed to load linked applications: ${appsRes.error.message}`)
    }

    const appCounts = new Map<string, number>()
    for (const row of appsRes.data ?? []) {
      const contactId = row.contact_id as string | null
      if (!contactId) continue
      appCounts.set(contactId, (appCounts.get(contactId) ?? 0) + 1)
    }

    return ((contactsRes.data ?? []) as DbContactRow[]).map((row) => {
      const contact = fromDbContactRow(row)
      return {
        contact,
        applicationsCount: appCounts.get(contact.id) ?? 0,
      }
    })
  },

  async listSimple(userId: string): Promise<RecruiterContact[]> {
    if (!userId) return []
    const { data, error } = await supabase
      .from('contacts')
      .select(CONTACT_SELECT)
      .eq('user_id', userId)
      .order('name', { ascending: true })

    if (error) throw new Error(`Failed to load contacts: ${error.message}`)
    return ((data ?? []) as DbContactRow[]).map(fromDbContactRow)
  },

  async getDetail(userId: string, contactId: string): Promise<RecruiterDetailData | null> {
    if (!userId) throw new Error('Authentication is required.')

    const [contactRes, appsRes, notesRes] = await Promise.all([
      supabase
        .from('contacts')
        .select(CONTACT_SELECT)
        .eq('id', contactId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('job_applications')
        .select(
          'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at'
        )
        .eq('user_id', userId)
        .eq('contact_id', contactId)
        .order('application_date', { ascending: false, nullsFirst: false }),
      supabase
        .from('notes')
        .select(
          'id, user_id, application_id, company_id, contact_id, interview_id, title, content, is_pinned, created_at, updated_at, contact:contacts(name)'
        )
        .eq('user_id', userId)
        .eq('contact_id', contactId)
        .order('is_pinned', { ascending: false })
        .order('updated_at', { ascending: false }),
    ])

    if (contactRes.error) {
      throw new Error(`Failed to load recruiter contact: ${contactRes.error.message}`)
    }
    if (!contactRes.data) return null
    if (appsRes.error) throw new Error(`Failed to load linked applications: ${appsRes.error.message}`)
    if (notesRes.error) throw new Error(`Failed to load notes: ${notesRes.error.message}`)

    return {
      contact: fromDbContactRow(contactRes.data as DbContactRow),
      applications: ((appsRes.data ?? []) as DbJobApplicationRow[]).map(fromDbApplicationRow),
      notes: ((notesRes.data ?? []) as DbNoteRow[]).map(fromDbNoteRow),
    }
  },

  async create(userId: string, input: RecruiterFormInput): Promise<RecruiterContact> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('contacts')
      .insert({
        user_id: verifiedUserId,
        company_id: input.companyId || null,
        name: input.name.trim(),
        designation: input.designation?.trim() || null,
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        linkedin_url: input.linkedinUrl?.trim() || null,
        last_contacted_at: input.lastContactedAt?.trim()
          ? new Date(input.lastContactedAt).toISOString()
          : null,
        notes: input.notes?.trim() || null,
      })
      .select(CONTACT_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to create recruiter contact.')
    }

    return fromDbContactRow(data as DbContactRow)
  },

  async update(
    userId: string,
    contactId: string,
    input: RecruiterFormInput
  ): Promise<RecruiterContact> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('contacts')
      .update({
        company_id: input.companyId || null,
        name: input.name.trim(),
        designation: input.designation?.trim() || null,
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        linkedin_url: input.linkedinUrl?.trim() || null,
        last_contacted_at: input.lastContactedAt?.trim()
          ? new Date(input.lastContactedAt).toISOString()
          : null,
        notes: input.notes?.trim() || null,
      })
      .eq('id', contactId)
      .eq('user_id', verifiedUserId)
      .select(CONTACT_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update recruiter contact.')
    }

    return fromDbContactRow(data as DbContactRow)
  },

  async linkApplication(
    userId: string,
    contactId: string | null,
    applicationId: string
  ): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('job_applications')
      .update({ contact_id: contactId })
      .eq('id', applicationId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to update recruiter link: ${error.message}`)
    }
  },

  async remove(userId: string, contactId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', contactId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete recruiter contact: ${error.message}`)
    }
  },
}
