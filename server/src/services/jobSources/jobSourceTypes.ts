export type JobSourceKey =
  | 'manual'
  | 'linkedin'
  | 'wellfound'
  | 'internshala'
  | 'public_api'

export type JobWorkMode = 'Remote' | 'Hybrid' | 'Onsite'
export type JobEmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Internship'
  | 'Contract'
  | 'Freelance'

export interface NormalizedJobListing {
  sourceKey: JobSourceKey
  sourceLabel: string
  externalJobId: string | null
  canonicalUrl: string | null
  jobUrl: string | null
  companyName: string
  jobTitle: string
  description: string | null
  requirements: string | null
  requiredSkills: string[]
  preferredSkills: string[]
  location: string | null
  workMode: JobWorkMode
  employmentType: JobEmploymentType
  experienceLevel: string | null
  salaryMin: number | null
  salaryMax: number | null
  salaryCurrency: string
  salaryDisplay: string | null
  postedAt: string | null
  applicationDeadline: string | null
  rawMetadata: Record<string, unknown>
}

export interface JobProviderSearchQuery {
  keywords?: string
  location?: string
  workMode?: JobWorkMode
  employmentType?: JobEmploymentType
  page?: number
  pageSize?: number
}

export interface JobProviderSearchResult {
  jobs: NormalizedJobListing[]
  totalCount: number
  page: number
  pageSize: number
  hasMore: boolean
  rateLimit: {
    remaining: number | null
    resetAt: string | null
  }
}

export interface JobSourceStatus {
  key: JobSourceKey
  name: string
  providerType: 'User-Submitted' | 'Official API Adapter' | 'Permitted Feed Adapter'
  configured: boolean
  connectionState: 'ready_manual' | 'connected' | 'not_connected' | 'error'
  supportedFeatures: string[]
  lastSyncedAt: string | null
  lastError: string | null
  setupHint: string
}

export interface JobSourceProvider {
  readonly key: JobSourceKey
  readonly name: string
  getStatus(): JobSourceStatus
  search(query: JobProviderSearchQuery): Promise<JobProviderSearchResult>
  fetchJobDetails(externalJobId: string): Promise<NormalizedJobListing | null>
  normalize(raw: unknown): NormalizedJobListing
}
