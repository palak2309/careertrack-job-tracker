import type {
  JobEmploymentType,
  JobSourceKey,
  JobWorkMode,
  NormalizedJobListing,
} from './jobSourceTypes.js'

const TRACKING_QUERY_PARAMS = new Set([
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
  'mc_cid',
  'mc_eid',
])

export function canonicalizeJobUrl(rawUrl?: string | null): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    parsed.hostname = parsed.hostname.toLowerCase()
    parsed.hash = ''
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key)
      }
    }
    parsed.searchParams.sort()
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/'
    parsed.pathname = pathname
    return parsed.toString()
  } catch {
    return trimmed
  }
}

export function normalizeJobTextToken(value?: string | null): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeWorkMode(raw?: string | null): JobWorkMode {
  const v = (raw ?? '').trim().toLowerCase()
  if (v === 'hybrid') return 'Hybrid'
  if (v === 'on-site' || v === 'onsite' || v === 'on site') return 'Onsite'
  return 'Remote'
}

export function normalizeEmploymentType(raw?: string | null): JobEmploymentType {
  const v = (raw ?? '').trim().toLowerCase()
  if (v.includes('intern')) return 'Internship'
  if (v.includes('part')) return 'Part-time'
  if (v.includes('contract')) return 'Contract'
  if (v.includes('freelance')) return 'Freelance'
  return 'Full-time'
}

export interface DuplicateCandidateInput {
  sourceKey: JobSourceKey
  externalJobId?: string | null
  canonicalUrl?: string | null
  companyName: string
  jobTitle: string
  location?: string | null
}

export interface DuplicateCheckResult {
  isDuplicate: boolean
  matchReason: 'exact_external_id' | 'exact_canonical_url' | 'company_title_location' | null
  matchedJobId: string | null
}

export function detectDuplicateJob(
  candidate: DuplicateCandidateInput,
  existingJobs: Array<DuplicateCandidateInput & { id: string }>
): DuplicateCheckResult {
  const candidateCanonicalUrl = canonicalizeJobUrl(candidate.canonicalUrl)
  const candidateExtId = candidate.externalJobId?.trim() || null
  const candidateCompany = normalizeJobTextToken(candidate.companyName)
  const candidateTitle = normalizeJobTextToken(candidate.jobTitle)
  const candidateLocation = normalizeJobTextToken(candidate.location)

  for (const existing of existingJobs) {
    if (
      candidateExtId &&
      existing.externalJobId &&
      existing.sourceKey === candidate.sourceKey &&
      existing.externalJobId.trim() === candidateExtId
    ) {
      return {
        isDuplicate: true,
        matchReason: 'exact_external_id',
        matchedJobId: existing.id,
      }
    }

    const existingUrl = canonicalizeJobUrl(existing.canonicalUrl)
    if (candidateCanonicalUrl && existingUrl && candidateCanonicalUrl === existingUrl) {
      return {
        isDuplicate: true,
        matchReason: 'exact_canonical_url',
        matchedJobId: existing.id,
      }
    }

    const existingCompany = normalizeJobTextToken(existing.companyName)
    const existingTitle = normalizeJobTextToken(existing.jobTitle)
    const existingLocation = normalizeJobTextToken(existing.location)

    // Only treat as duplicate when company + title match AND location matches (or both blank)
    if (
      candidateCompany &&
      candidateTitle &&
      candidateCompany === existingCompany &&
      candidateTitle === existingTitle &&
      candidateLocation === existingLocation
    ) {
      return {
        isDuplicate: true,
        matchReason: 'company_title_location',
        matchedJobId: existing.id,
      }
    }
  }

  return {
    isDuplicate: false,
    matchReason: null,
    matchedJobId: null,
  }
}

export function normalizeRawListing(input: {
  sourceKey: JobSourceKey
  sourceLabel: string
  externalJobId?: string | null
  jobUrl?: string | null
  companyName: string
  jobTitle: string
  description?: string | null
  requirements?: string | null
  requiredSkills?: string[]
  preferredSkills?: string[]
  location?: string | null
  workMode?: string | null
  employmentType?: string | null
  experienceLevel?: string | null
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string | null
  salaryDisplay?: string | null
  postedAt?: string | null
  applicationDeadline?: string | null
  rawMetadata?: Record<string, unknown>
}): NormalizedJobListing {
  return {
    sourceKey: input.sourceKey,
    sourceLabel: input.sourceLabel,
    externalJobId: input.externalJobId?.trim() || null,
    canonicalUrl: canonicalizeJobUrl(input.jobUrl),
    jobUrl: input.jobUrl?.trim() || null,
    companyName: input.companyName.trim(),
    jobTitle: input.jobTitle.trim(),
    description: input.description?.trim() || null,
    requirements: input.requirements?.trim() || null,
    requiredSkills: (input.requiredSkills ?? []).map((s) => s.trim()).filter(Boolean),
    preferredSkills: (input.preferredSkills ?? []).map((s) => s.trim()).filter(Boolean),
    location: input.location?.trim() || null,
    workMode: normalizeWorkMode(input.workMode),
    employmentType: normalizeEmploymentType(input.employmentType),
    experienceLevel: input.experienceLevel?.trim() || null,
    salaryMin: input.salaryMin ?? null,
    salaryMax: input.salaryMax ?? null,
    salaryCurrency: (input.salaryCurrency ?? 'INR').trim() || 'INR',
    salaryDisplay: input.salaryDisplay?.trim() || null,
    postedAt: input.postedAt ?? null,
    applicationDeadline: input.applicationDeadline ?? null,
    rawMetadata: input.rawMetadata ?? {},
  }
}
