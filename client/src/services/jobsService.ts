import { supabase } from '@/lib/supabase'
import { applicationsService } from '@/services/applicationsService'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type { ApplicationStatus, EmploymentType, JobApplication } from '@/types'
import {
  toApplicationWorkMode,
  type DiscoveredJob,
  type DiscoveredWorkMode,
  type JobSourceKey,
  type JobSourceStatus,
  type ManualJobImportInput,
  type ManualJobUpdateInput,
} from '@/types/jobs'
import {
  canonicalizeJobUrl,
  normalizeToken,
  validateManualJobInput,
} from '@/utils/jobDiscoveryEngine'
import { parseSalaryOrStipend } from '@/utils/schemaAdapters'

interface DbDiscoveredJobRow {
  id: string
  user_id: string
  source_key: JobSourceKey
  source_label: string
  external_job_id: string | null
  canonical_url: string | null
  job_url: string | null
  company_name: string
  job_title: string
  description: string | null
  requirements: string | null
  required_skills: string[] | null
  preferred_skills: string[] | null
  location: string | null
  work_mode: DiscoveredWorkMode
  employment_type: EmploymentType
  experience_level: string | null
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
  salary_display: string | null
  posted_at: string | null
  application_deadline: string | null
  is_saved: boolean
  is_viewed: boolean
  viewed_at: string | null
  imported_application_id: string | null
  duplicate_of_job_id: string | null
  created_at: string
  updated_at: string
}

const DISCOVERED_JOB_SELECT =
  'id, user_id, source_key, source_label, external_job_id, canonical_url, job_url, company_name, job_title, description, requirements, required_skills, preferred_skills, location, work_mode, employment_type, experience_level, salary_min, salary_max, salary_currency, salary_display, posted_at, application_deadline, is_saved, is_viewed, viewed_at, imported_application_id, duplicate_of_job_id, created_at, updated_at'

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  const msg = (err.message ?? '').toLowerCase()
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    msg.includes('discovered_jobs') && msg.includes('schema cache')
  )
}

function fromDbDiscoveredJobRow(row: DbDiscoveredJobRow): DiscoveredJob {
  return {
    id: row.id,
    userId: row.user_id,
    sourceKey: row.source_key,
    sourceLabel: row.source_label,
    externalJobId: row.external_job_id ?? undefined,
    canonicalUrl: row.canonical_url ?? undefined,
    jobUrl: row.job_url ?? undefined,
    companyName: row.company_name,
    jobTitle: row.job_title,
    description: row.description ?? undefined,
    requirements: row.requirements ?? undefined,
    requiredSkills: Array.isArray(row.required_skills) ? row.required_skills : [],
    preferredSkills: Array.isArray(row.preferred_skills) ? row.preferred_skills : [],
    location: row.location ?? undefined,
    workMode: row.work_mode,
    employmentType: row.employment_type,
    experienceLevel: row.experience_level ?? undefined,
    salaryMin: row.salary_min != null ? Number(row.salary_min) : undefined,
    salaryMax: row.salary_max != null ? Number(row.salary_max) : undefined,
    salaryCurrency: row.salary_currency,
    salaryDisplay: row.salary_display ?? undefined,
    postedAt: row.posted_at ?? undefined,
    applicationDeadline: row.application_deadline ?? undefined,
    isSaved: row.is_saved,
    isViewed: row.is_viewed,
    viewedAt: row.viewed_at ?? undefined,
    importedApplicationId: row.imported_application_id ?? undefined,
    duplicateOfJobId: row.duplicate_of_job_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined
  return (configured?.trim() || 'http://localhost:5000').replace(/\/$/, '')
}

export interface JobsListResult {
  jobs: DiscoveredJob[]
  migrationPending: boolean
}

export const jobsService = {
  async list(userId: string): Promise<JobsListResult> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data, error } = await supabase
      .from('discovered_jobs')
      .select(DISCOVERED_JOB_SELECT)
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false })

    if (error) {
      if (isMissingTableError(error)) {
        return { jobs: [], migrationPending: true }
      }
      throw new Error(`Failed to load discovered jobs: ${error.message}`)
    }

    return {
      jobs: ((data ?? []) as DbDiscoveredJobRow[]).map(fromDbDiscoveredJobRow),
      migrationPending: false,
    }
  },

  async getById(userId: string, jobId: string): Promise<DiscoveredJob | null> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { data, error } = await supabase
      .from('discovered_jobs')
      .select(DISCOVERED_JOB_SELECT)
      .eq('id', jobId)
      .eq('user_id', verifiedUserId)
      .maybeSingle()

    if (error) {
      if (isMissingTableError(error)) return null
      throw new Error(`Failed to load job details: ${error.message}`)
    }

    return data ? fromDbDiscoveredJobRow(data as DbDiscoveredJobRow) : null
  },

  async createManualImport(userId: string, input: ManualJobImportInput): Promise<DiscoveredJob> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const parsedSalary = parseSalaryOrStipend(input.salaryDisplay)
    const canonicalUrl = canonicalizeJobUrl(input.jobUrl) ?? null

    const { data, error } = await supabase
      .from('discovered_jobs')
      .insert({
        user_id: verifiedUserId,
        source_key: 'manual',
        source_label: input.sourceLabel.trim() || 'Manual Import',
        job_url: input.jobUrl?.trim() || null,
        canonical_url: canonicalUrl,
        company_name: input.companyName.trim(),
        job_title: input.jobTitle.trim(),
        description: input.description?.trim() || null,
        requirements: input.requirements?.trim() || null,
        required_skills: input.requiredSkills,
        preferred_skills: input.preferredSkills,
        location: input.location?.trim() || null,
        work_mode: input.workMode,
        employment_type: input.employmentType,
        experience_level: input.experienceLevel?.trim() || null,
        salary_min: parsedSalary.salary_min,
        salary_max: parsedSalary.salary_max,
        salary_currency: parsedSalary.salary_currency,
        salary_display: input.salaryDisplay?.trim() || null,
        posted_at: input.postedAt ? new Date(input.postedAt).toISOString() : new Date().toISOString(),
        application_deadline: input.applicationDeadline?.trim() || null,
        is_saved: Boolean(input.isSaved),
        is_viewed: false,
      })
      .select(DISCOVERED_JOB_SELECT)
      .single()

    if (error || !data) {
      if (isMissingTableError(error)) {
        throw new Error(
          'Pending migration: apply supabase/migrations/20261228164553_unified_job_discovery.sql to save discovered jobs.'
        )
      }
      throw new Error(error?.message || 'Unable to save discovered job.')
    }

    return fromDbDiscoveredJobRow(data as DbDiscoveredJobRow)
  },

  async updateManualJob(
    userId: string,
    jobId: string,
    input: ManualJobUpdateInput
  ): Promise<DiscoveredJob> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const validationError = validateManualJobInput(input)
    if (validationError) {
      throw new Error(validationError)
    }

    const parsedSalary = parseSalaryOrStipend(input.salaryDisplay)
    if (
      parsedSalary.salary_min != null &&
      parsedSalary.salary_max != null &&
      parsedSalary.salary_max < parsedSalary.salary_min
    ) {
      throw new Error('Maximum salary cannot be less than minimum salary.')
    }

    const canonicalUrl = canonicalizeJobUrl(input.jobUrl) ?? null

    // Update only editable fields; preserve is_saved, is_viewed, viewed_at, and imported_application_id.
    const { data, error } = await supabase
      .from('discovered_jobs')
      .update({
        job_title: input.jobTitle.trim(),
        company_name: input.companyName.trim(),
        description: input.description?.trim() || null,
        location: input.location?.trim() || null,
        work_mode: input.workMode,
        employment_type: input.employmentType,
        salary_min: parsedSalary.salary_min,
        salary_max: parsedSalary.salary_max,
        salary_currency: parsedSalary.salary_currency,
        salary_display: input.salaryDisplay?.trim() || null,
        job_url: input.jobUrl?.trim() || null,
        canonical_url: canonicalUrl,
      })
      .eq('id', jobId)
      .eq('user_id', verifiedUserId)
      .eq('source_key', 'manual')
      .select(DISCOVERED_JOB_SELECT)
      .maybeSingle()

    if (error) {
      throw new Error(error.message || 'Unable to update discovered job.')
    }
    if (!data) {
      throw new Error(
        'Job listing not found, does not belong to your account, or cannot be edited.'
      )
    }

    return fromDbDiscoveredJobRow(data as DbDiscoveredJobRow)
  },

  async setSaved(userId: string, jobId: string, isSaved: boolean): Promise<DiscoveredJob> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { data, error } = await supabase
      .from('discovered_jobs')
      .update({ is_saved: isSaved })
      .eq('id', jobId)
      .eq('user_id', verifiedUserId)
      .select(DISCOVERED_JOB_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update saved status.')
    }
    return fromDbDiscoveredJobRow(data as DbDiscoveredJobRow)
  },

  async markViewed(userId: string, jobId: string): Promise<DiscoveredJob> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { data, error } = await supabase
      .from('discovered_jobs')
      .update({ is_viewed: true, viewed_at: new Date().toISOString() })
      .eq('id', jobId)
      .eq('user_id', verifiedUserId)
      .select(DISCOVERED_JOB_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to mark job as viewed.')
    }
    return fromDbDiscoveredJobRow(data as DbDiscoveredJobRow)
  },

  async remove(userId: string, jobId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { error } = await supabase
      .from('discovered_jobs')
      .delete()
      .eq('id', jobId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Failed to remove job listing: ${error.message}`)
    }
  },

  async importToApplication(
    userId: string,
    job: DiscoveredJob,
    status: ApplicationStatus
  ): Promise<JobApplication> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    if (job.importedApplicationId) {
      throw new Error('This opportunity has already been imported into Applications.')
    }

    // Duplicate application prevention against existing public.job_applications
    const existingApps = await applicationsService.list(verifiedUserId)
    const candidateUrl = canonicalizeJobUrl(job.canonicalUrl ?? job.jobUrl)
    const cCompany = normalizeToken(job.companyName)
    const cTitle = normalizeToken(job.jobTitle)

    const duplicateApp = existingApps.find((app) => {
      const appUrl = canonicalizeJobUrl(app.jobPostingUrl)
      if (candidateUrl && appUrl && candidateUrl === appUrl) return true
      return (
        cCompany === normalizeToken(app.companyName) &&
        cTitle === normalizeToken(app.jobTitle)
      )
    })

    if (duplicateApp) {
      throw new Error(
        `A matching application for "${duplicateApp.jobTitle}" at ${duplicateApp.companyName} already exists in Applications.`
      )
    }

    const created = await applicationsService.create(verifiedUserId, {
      companyName: job.companyName,
      jobTitle: job.jobTitle,
      jobDescription: [job.description, job.requirements].filter(Boolean).join('\n\n') || undefined,
      jobPostingUrl: job.jobUrl,
      jobLocation: job.location,
      workMode: toApplicationWorkMode(job.workMode),
      employmentType: job.employmentType,
      salaryOrStipend: job.salaryDisplay,
      applicationDate: new Date().toISOString().slice(0, 10),
      applicationDeadline: job.applicationDeadline,
      status,
      priority: 'Medium',
      personalNotes: `Imported from Job Discovery (${job.sourceLabel}).`,
    })

    // Link imported_application_id back on discovered_jobs when table exists
    await supabase
      .from('discovered_jobs')
      .update({ imported_application_id: created.id })
      .eq('id', job.id)
      .eq('user_id', verifiedUserId)

    return created
  },

  async getSourceStatuses(): Promise<JobSourceStatus[]> {
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session?.access_token) {
      throw new Error('Active session required.')
    }
    const res = await fetch(`${getApiBaseUrl()}/api/jobs/sources`, {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    })
    if (!res.ok) {
      throw new Error(`Unable to load job source statuses (HTTP ${res.status}).`)
    }
    const json = (await res.json()) as { sources?: JobSourceStatus[] }
    return json.sources ?? []
  },
}
