import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { CompanyRecord, JobApplication, NoteRecord, RecruiterContact } from '@/types'
import {
  fromDbApplicationRow,
  fromDbCompanyRow,
  fromDbContactRow,
  fromDbNoteRow,
  type DbCompanyRow,
  type DbContactRow,
  type DbJobApplicationRow,
  type DbNoteRow,
} from '@/utils/schemaAdapters'
import { ACTIVE_PIPELINE_STATUSES, INTERVIEW_STAGE_STATUSES } from '@/utils/statusStyles'

const COMPANY_SELECT =
  'id, user_id, name, website, industry, location, linkedin_url, logo_url, description, created_at, updated_at'

export interface CompanyFormInput {
  name: string
  website?: string
  industry?: string
  location?: string
  linkedinUrl?: string
  description?: string
}

export interface CompanyWithStats {
  company: CompanyRecord
  applicationsCount: number
  activeCount: number
  interviewsCount: number
  offersCount: number
}

export interface CompanyStatsSummary {
  total: number
  active: number
  interviews: number
  offers: number
  rejected: number
}

export interface CompanyDetailData {
  company: CompanyRecord
  applications: JobApplication[]
  contacts: RecruiterContact[]
  notes: NoteRecord[]
  stats: CompanyStatsSummary
}

function mapCompanyError(message: string, fallback: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('unique_company_per_user') || lower.includes('duplicate key')) {
    return 'A company with this name already exists in your directory.'
  }
  return message || fallback
}

export const companiesService = {
  async listWithStats(userId: string): Promise<CompanyWithStats[]> {
    if (!userId) throw new Error('Authentication is required.')

    const [companiesRes, appsRes] = await Promise.all([
      supabase
        .from('companies')
        .select(COMPANY_SELECT)
        .eq('user_id', userId)
        .order('name', { ascending: true }),
      supabase
        .from('job_applications')
        .select('id, company_id, status')
        .eq('user_id', userId)
        .not('company_id', 'is', null),
    ])

    if (companiesRes.error) {
      throw new Error(`Failed to load companies: ${companiesRes.error.message}`)
    }
    if (appsRes.error) {
      throw new Error(`Failed to load company statistics: ${appsRes.error.message}`)
    }

    const appsByCompany = new Map<
      string,
      { applicationsCount: number; activeCount: number; interviewsCount: number; offersCount: number }
    >()

    for (const row of appsRes.data ?? []) {
      const cid = row.company_id as string | null
      if (!cid) continue
      const current = appsByCompany.get(cid) ?? {
        applicationsCount: 0,
        activeCount: 0,
        interviewsCount: 0,
        offersCount: 0,
      }
      current.applicationsCount += 1
      if (ACTIVE_PIPELINE_STATUSES.includes(row.status)) current.activeCount += 1
      if (INTERVIEW_STAGE_STATUSES.includes(row.status)) current.interviewsCount += 1
      if (row.status === 'Offer Received') current.offersCount += 1
      appsByCompany.set(cid, current)
    }

    return ((companiesRes.data ?? []) as DbCompanyRow[]).map((row) => {
      const company = fromDbCompanyRow(row)
      const counts = appsByCompany.get(company.id) ?? {
        applicationsCount: 0,
        activeCount: 0,
        interviewsCount: 0,
        offersCount: 0,
      }
      return { company, ...counts }
    })
  },

  async listSimple(userId: string): Promise<CompanyRecord[]> {
    if (!userId) return []
    const { data, error } = await supabase
      .from('companies')
      .select(COMPANY_SELECT)
      .eq('user_id', userId)
      .order('name', { ascending: true })

    if (error) throw new Error(`Failed to load companies: ${error.message}`)
    return ((data ?? []) as DbCompanyRow[]).map(fromDbCompanyRow)
  },

  async getDetail(userId: string, companyId: string): Promise<CompanyDetailData | null> {
    if (!userId) throw new Error('Authentication is required.')

    const [companyRes, appsRes, contactsRes, notesRes] = await Promise.all([
      supabase
        .from('companies')
        .select(COMPANY_SELECT)
        .eq('id', companyId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('job_applications')
        .select(
          'id, user_id, company_id, contact_id, resume_id, company_name, job_title, job_description, job_url, location, work_mode, employment_type, salary_min, salary_max, salary_currency, status, priority, application_date, deadline, notes, created_at, updated_at'
        )
        .eq('user_id', userId)
        .eq('company_id', companyId)
        .order('application_date', { ascending: false, nullsFirst: false }),
      supabase
        .from('contacts')
        .select(
          'id, user_id, company_id, name, designation, email, phone, linkedin_url, notes, last_contacted_at, created_at, updated_at, company:companies(name)'
        )
        .eq('user_id', userId)
        .eq('company_id', companyId)
        .order('name', { ascending: true }),
      supabase
        .from('notes')
        .select(
          'id, user_id, application_id, company_id, contact_id, interview_id, title, content, is_pinned, created_at, updated_at, company:companies(name)'
        )
        .eq('user_id', userId)
        .eq('company_id', companyId)
        .order('is_pinned', { ascending: false })
        .order('updated_at', { ascending: false }),
    ])

    if (companyRes.error) {
      throw new Error(`Failed to load company: ${companyRes.error.message}`)
    }
    if (!companyRes.data) return null
    if (appsRes.error) throw new Error(`Failed to load linked applications: ${appsRes.error.message}`)
    if (contactsRes.error) throw new Error(`Failed to load contacts: ${contactsRes.error.message}`)
    if (notesRes.error) throw new Error(`Failed to load notes: ${notesRes.error.message}`)

    const applications = ((appsRes.data ?? []) as DbJobApplicationRow[]).map(fromDbApplicationRow)

    return {
      company: fromDbCompanyRow(companyRes.data as DbCompanyRow),
      applications,
      contacts: ((contactsRes.data ?? []) as DbContactRow[]).map(fromDbContactRow),
      notes: ((notesRes.data ?? []) as DbNoteRow[]).map(fromDbNoteRow),
      stats: {
        total: applications.length,
        active: applications.filter((a) => ACTIVE_PIPELINE_STATUSES.includes(a.status)).length,
        interviews: applications.filter((a) => INTERVIEW_STAGE_STATUSES.includes(a.status)).length,
        offers: applications.filter((a) => a.status === 'Offer Received').length,
        rejected: applications.filter((a) => a.status === 'Rejected').length,
      },
    }
  },

  async create(userId: string, input: CompanyFormInput): Promise<CompanyRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('companies')
      .insert({
        user_id: verifiedUserId,
        name: input.name.trim(),
        website: input.website?.trim() || null,
        industry: input.industry?.trim() || null,
        location: input.location?.trim() || null,
        linkedin_url: input.linkedinUrl?.trim() || null,
        description: input.description?.trim() || null,
      })
      .select(COMPANY_SELECT)
      .single()

    if (error || !data) {
      throw new Error(mapCompanyError(error?.message ?? '', 'Unable to create company.'))
    }

    return fromDbCompanyRow(data as DbCompanyRow)
  },

  async update(
    userId: string,
    companyId: string,
    input: CompanyFormInput
  ): Promise<CompanyRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('companies')
      .update({
        name: input.name.trim(),
        website: input.website?.trim() || null,
        industry: input.industry?.trim() || null,
        location: input.location?.trim() || null,
        linkedin_url: input.linkedinUrl?.trim() || null,
        description: input.description?.trim() || null,
      })
      .eq('id', companyId)
      .eq('user_id', verifiedUserId)
      .select(COMPANY_SELECT)
      .single()

    if (error || !data) {
      throw new Error(mapCompanyError(error?.message ?? '', 'Unable to update company.'))
    }

    return fromDbCompanyRow(data as DbCompanyRow)
  },

  async linkApplication(
    userId: string,
    companyId: string | null,
    applicationId: string
  ): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('job_applications')
      .update({ company_id: companyId })
      .eq('id', applicationId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to update company link: ${error.message}`)
    }
  },

  async remove(userId: string, companyId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', companyId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Unable to delete company: ${error.message}`)
    }
  },
}
