import type { EmploymentType } from '@/types'
import type { CareerProfileRecord } from '@/types/careerProfile'
import type {
  DiscoveredJob,
  DiscoveredWorkMode,
  JobDiscoveryFilters,
  JobSourceKey,
  ManualJobUpdateInput,
} from '@/types/jobs'

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'ref',
  'refid',
  'trk',
  'fbclid',
  'gclid',
])

export function canonicalizeJobUrl(rawUrl?: string | null): string | undefined {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return undefined
  try {
    const u = new URL(trimmed)
    u.hostname = u.hostname.toLowerCase()
    u.hash = ''
    for (const k of Array.from(u.searchParams.keys())) {
      if (TRACKING_PARAMS.has(k.toLowerCase())) u.searchParams.delete(k)
    }
    u.searchParams.sort()
    u.pathname = u.pathname.replace(/\/+$/, '') || '/'
    return u.toString()
  } catch {
    return trimmed
  }
}

export function normalizeToken(value?: string | null): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const VALID_WORK_MODES: ReadonlySet<DiscoveredWorkMode> = new Set(['Remote', 'Hybrid', 'Onsite'])
const VALID_EMPLOYMENT_TYPES: ReadonlySet<EmploymentType> = new Set([
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
  'Freelance',
])

export function validateManualJobInput(input: ManualJobUpdateInput): string | null {
  const title = input.jobTitle.trim()
  const company = input.companyName.trim()
  if (!title) return 'Job title is required.'
  if (title.length > 200) return 'Job title must be 200 characters or fewer.'
  if (!company) return 'Company name is required.'
  if (company.length > 160) return 'Company name must be 160 characters or fewer.'

  if (!VALID_WORK_MODES.has(input.workMode)) {
    return 'Please select a valid work mode.'
  }
  if (!VALID_EMPLOYMENT_TYPES.has(input.employmentType)) {
    return 'Please select a valid employment type.'
  }

  const rawUrl = input.jobUrl?.trim()
  if (rawUrl) {
    if (!/^https?:\/\/.+/.test(rawUrl)) {
      return 'Job URL must start with http:// or https://.'
    }
    try {
      new URL(rawUrl)
    } catch {
      return 'Please enter a valid Job URL.'
    }
  }

  if (input.location && input.location.trim().length > 160) {
    return 'Location must be 160 characters or fewer.'
  }
  if (input.salaryDisplay && input.salaryDisplay.trim().length > 120) {
    return 'Salary must be 120 characters or fewer.'
  }
  if (input.description && input.description.trim().length > 15000) {
    return 'Description must be 15,000 characters or fewer.'
  }

  return null
}

export interface DuplicateMatch {
  isDuplicate: boolean
  reason: 'external_id' | 'canonical_url' | 'company_title_location' | null
  matchedJob: DiscoveredJob | null
}

export function detectDuplicateDiscoveredJob(
  candidate: {
    sourceKey: JobSourceKey
    externalJobId?: string
    jobUrl?: string
    companyName: string
    jobTitle: string
    location?: string
  },
  existing: DiscoveredJob[]
): DuplicateMatch {
  const candidateUrl = canonicalizeJobUrl(candidate.jobUrl)
  const candidateExt = candidate.externalJobId?.trim()
  const cComp = normalizeToken(candidate.companyName)
  const cTitle = normalizeToken(candidate.jobTitle)
  const cLoc = normalizeToken(candidate.location)

  for (const job of existing) {
    if (
      candidateExt &&
      job.externalJobId &&
      job.sourceKey === candidate.sourceKey &&
      job.externalJobId.trim() === candidateExt
    ) {
      return { isDuplicate: true, reason: 'external_id', matchedJob: job }
    }

    const existingUrl = canonicalizeJobUrl(job.canonicalUrl ?? job.jobUrl)
    if (candidateUrl && existingUrl && candidateUrl === existingUrl) {
      return { isDuplicate: true, reason: 'canonical_url', matchedJob: job }
    }

    if (
      cComp &&
      cTitle &&
      cComp === normalizeToken(job.companyName) &&
      cTitle === normalizeToken(job.jobTitle) &&
      cLoc === normalizeToken(job.location)
    ) {
      return { isDuplicate: true, reason: 'company_title_location', matchedJob: job }
    }
  }

  return { isDuplicate: false, reason: null, matchedJob: null }
}

export function createDefaultJobFilters(): JobDiscoveryFilters {
  return {
    query: '',
    company: '',
    location: '',
    workMode: 'all',
    employmentType: 'all',
    sourceKey: 'all',
    savedFilter: 'all',
    experienceLevel: '',
    requiredSkill: '',
    minSalary: '',
    maxSalary: '',
    postedWithinDays: 'all',
    deadlineBefore: '',
    sortBy: 'recent',
  }
}

export function buildFiltersFromCareerProfile(
  profile: CareerProfileRecord
): Partial<JobDiscoveryFilters> {
  const firstMode = profile.preferredWorkModes[0]
  const workMode: 'all' | DiscoveredWorkMode = firstMode
    ? firstMode === 'On-site'
      ? 'Onsite'
      : firstMode
    : 'all'

  return {
    query: profile.targetRoles[0] ?? '',
    location: profile.targetLocations[0] ?? '',
    workMode,
    requiredSkill:
      profile.skills.find((s) => s.category !== 'Interest')?.name ?? '',
    sortBy: 'relevance',
  }
}

function computeProfileRelevanceScore(
  job: DiscoveredJob,
  query: string,
  profile?: CareerProfileRecord | null
): number {
  let score = 0
  const q = query.trim().toLowerCase()
  if (q) {
    if (job.jobTitle.toLowerCase().includes(q)) score += 5
    if (job.companyName.toLowerCase().includes(q)) score += 3
    if (job.requiredSkills.some((s) => s.toLowerCase().includes(q))) score += 4
  }
  if (!profile) return score

  const roleTokens = profile.targetRoles.map((r) => r.toLowerCase())
  if (roleTokens.some((r) => r && job.jobTitle.toLowerCase().includes(r))) score += 6

  const skillSet = new Set(
    profile.skills.filter((s) => s.category !== 'Interest').map((s) => s.name.toLowerCase())
  )
  for (const reqSkill of job.requiredSkills) {
    if (skillSet.has(reqSkill.toLowerCase())) score += 2
  }

  const jobModeLabel = job.workMode === 'Onsite' ? 'On-site' : job.workMode
  if (profile.preferredWorkModes.includes(jobModeLabel)) score += 2

  return score
}

export function filterAndSortJobs(
  jobs: DiscoveredJob[],
  filters: JobDiscoveryFilters,
  profile?: CareerProfileRecord | null,
  referenceDate: Date = new Date()
): DiscoveredJob[] {
  const q = filters.query.trim().toLowerCase()
  const compFilter = filters.company.trim().toLowerCase()
  const locFilter = filters.location.trim().toLowerCase()
  const expFilter = filters.experienceLevel.trim().toLowerCase()
  const skillFilter = filters.requiredSkill.trim().toLowerCase()
  const minSal = filters.minSalary.trim() ? Number(filters.minSalary) : null
  const maxSal = filters.maxSalary.trim() ? Number(filters.maxSalary) : null

  const cutoffIso =
    filters.postedWithinDays !== 'all'
      ? new Date(
          referenceDate.getTime() - Number(filters.postedWithinDays) * 24 * 60 * 60 * 1000
        )
          .toISOString()
          .slice(0, 10)
      : null

  const filtered = jobs.filter((job) => {
    if (q) {
      const matchesQuery =
        job.jobTitle.toLowerCase().includes(q) ||
        job.companyName.toLowerCase().includes(q) ||
        (job.description ?? '').toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        job.preferredSkills.some((s) => s.toLowerCase().includes(q))
      if (!matchesQuery) return false
    }
    if (compFilter && !job.companyName.toLowerCase().includes(compFilter)) return false
    if (locFilter && !(job.location ?? '').toLowerCase().includes(locFilter)) return false
    if (filters.workMode !== 'all' && job.workMode !== filters.workMode) return false
    if (filters.employmentType !== 'all' && job.employmentType !== filters.employmentType) {
      return false
    }
    if (filters.sourceKey !== 'all' && job.sourceKey !== filters.sourceKey) return false
    if (filters.savedFilter === 'saved' && !job.isSaved) return false
    if (filters.savedFilter === 'unsaved' && job.isSaved) return false
    if (expFilter && !(job.experienceLevel ?? '').toLowerCase().includes(expFilter)) return false
    if (
      skillFilter &&
      !job.requiredSkills.some((s) => s.toLowerCase().includes(skillFilter)) &&
      !job.preferredSkills.some((s) => s.toLowerCase().includes(skillFilter))
    ) {
      return false
    }
    if (minSal !== null && Number.isFinite(minSal)) {
      const top = job.salaryMax ?? job.salaryMin
      if (top == null || top < minSal) return false
    }
    if (maxSal !== null && Number.isFinite(maxSal)) {
      const low = job.salaryMin ?? job.salaryMax
      if (low == null || low > maxSal) return false
    }
    if (cutoffIso) {
      const posted = (job.postedAt || job.createdAt).slice(0, 10)
      if (posted < cutoffIso) return false
    }
    if (filters.deadlineBefore) {
      if (!job.applicationDeadline || job.applicationDeadline > filters.deadlineBefore) {
        return false
      }
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'relevance') {
      const diff =
        computeProfileRelevanceScore(b, filters.query, profile) -
        computeProfileRelevanceScore(a, filters.query, profile)
      if (diff !== 0) return diff
    }
    if (filters.sortBy === 'deadline') {
      if (!a.applicationDeadline && !b.applicationDeadline) return 0
      if (!a.applicationDeadline) return 1
      if (!b.applicationDeadline) return -1
      return a.applicationDeadline.localeCompare(b.applicationDeadline)
    }
    if (filters.sortBy === 'compensation') {
      const aVal = a.salaryMax ?? a.salaryMin ?? -1
      const bVal = b.salaryMax ?? b.salaryMin ?? -1
      if (aVal !== bVal) return bVal - aVal
    }
    return (b.postedAt || b.createdAt).localeCompare(a.postedAt || a.createdAt)
  })
}

export function paginateList<T>(items: T[], page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    safePage,
    totalPages,
  }
}
