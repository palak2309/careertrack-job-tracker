import { AppError } from '../../middleware/errorHandler.js'
import { normalizeRawListing } from './jobNormalization.js'
import type {
  JobProviderSearchQuery,
  JobProviderSearchResult,
  JobSourceKey,
  JobSourceProvider,
  JobSourceStatus,
  NormalizedJobListing,
} from './jobSourceTypes.js'

class ManualImportJobProvider implements JobSourceProvider {
  readonly key: JobSourceKey = 'manual'
  readonly name = 'Manual Import & Reference URLs'

  getStatus(): JobSourceStatus {
    return {
      key: this.key,
      name: this.name,
      providerType: 'User-Submitted',
      configured: true,
      connectionState: 'ready_manual',
      supportedFeatures: [
        'Manual job entry',
        'Reference URL storage',
        'Duplicate detection',
        'Import to Applications',
      ],
      lastSyncedAt: null,
      lastError: null,
      setupHint: 'Always active — add job listings manually or store reference URLs without external credentials.',
    }
  }

  async search(_query: JobProviderSearchQuery): Promise<JobProviderSearchResult> {
    return {
      jobs: [],
      totalCount: 0,
      page: _query.page ?? 1,
      pageSize: _query.pageSize ?? 20,
      hasMore: false,
      rateLimit: { remaining: null, resetAt: null },
    }
  }

  async fetchJobDetails(_externalJobId: string): Promise<NormalizedJobListing | null> {
    return null
  }

  normalize(raw: unknown): NormalizedJobListing {
    const obj = (raw ?? {}) as Record<string, unknown>
    return normalizeRawListing({
      sourceKey: 'manual',
      sourceLabel: String(obj.sourceLabel || 'Manual Import'),
      jobUrl: typeof obj.jobUrl === 'string' ? obj.jobUrl : null,
      companyName: String(obj.companyName || ''),
      jobTitle: String(obj.jobTitle || ''),
      description: typeof obj.description === 'string' ? obj.description : null,
      requirements: typeof obj.requirements === 'string' ? obj.requirements : null,
      requiredSkills: Array.isArray(obj.requiredSkills) ? obj.requiredSkills.map(String) : [],
      preferredSkills: Array.isArray(obj.preferredSkills) ? obj.preferredSkills.map(String) : [],
      location: typeof obj.location === 'string' ? obj.location : null,
      workMode: typeof obj.workMode === 'string' ? obj.workMode : null,
      employmentType: typeof obj.employmentType === 'string' ? obj.employmentType : null,
      experienceLevel: typeof obj.experienceLevel === 'string' ? obj.experienceLevel : null,
      salaryDisplay: typeof obj.salaryDisplay === 'string' ? obj.salaryDisplay : null,
      applicationDeadline:
        typeof obj.applicationDeadline === 'string' ? obj.applicationDeadline : null,
    })
  }
}

class UnconfiguredExternalJobProvider implements JobSourceProvider {
  readonly key: JobSourceKey
  readonly name: string
  private readonly providerType: JobSourceStatus['providerType']
  private readonly setupHint: string
  private readonly supportedFeatures: string[]

  constructor(params: {
    key: JobSourceKey
    name: string
    providerType: JobSourceStatus['providerType']
    setupHint: string
    supportedFeatures: string[]
  }) {
    this.key = params.key
    this.name = params.name
    this.providerType = params.providerType
    this.setupHint = params.setupHint
    this.supportedFeatures = params.supportedFeatures
  }

  getStatus(): JobSourceStatus {
    return {
      key: this.key,
      name: this.name,
      providerType: this.providerType,
      configured: false,
      connectionState: 'not_connected',
      supportedFeatures: this.supportedFeatures,
      lastSyncedAt: null,
      lastError: null,
      setupHint: this.setupHint,
    }
  }

  async search(_query: JobProviderSearchQuery): Promise<JobProviderSearchResult> {
    throw new AppError(
      `${this.name} is not connected. Configure permitted API credentials before running live searches.`,
      503
    )
  }

  async fetchJobDetails(_externalJobId: string): Promise<NormalizedJobListing | null> {
    throw new AppError(
      `${this.name} is not connected. Configure permitted API credentials before fetching job details.`,
      503
    )
  }

  normalize(raw: unknown): NormalizedJobListing {
    const obj = (raw ?? {}) as Record<string, unknown>
    return normalizeRawListing({
      sourceKey: this.key,
      sourceLabel: this.name,
      externalJobId: typeof obj.id === 'string' ? obj.id : null,
      jobUrl: typeof obj.url === 'string' ? obj.url : null,
      companyName: String(obj.company || obj.companyName || ''),
      jobTitle: String(obj.title || obj.jobTitle || ''),
      description: typeof obj.description === 'string' ? obj.description : null,
      location: typeof obj.location === 'string' ? obj.location : null,
      workMode: typeof obj.workMode === 'string' ? obj.workMode : null,
      employmentType: typeof obj.employmentType === 'string' ? obj.employmentType : null,
      postedAt: typeof obj.postedAt === 'string' ? obj.postedAt : null,
    })
  }
}

const JOB_SOURCE_PROVIDERS: JobSourceProvider[] = [
  new ManualImportJobProvider(),
  new UnconfiguredExternalJobProvider({
    key: 'linkedin',
    name: 'LinkedIn Jobs',
    providerType: 'Official API Adapter',
    supportedFeatures: ['Official partner job search', 'Job details', 'Compensation metadata'],
    setupHint:
      'Requires approved LinkedIn Jobs partner API credentials. Scraping is prohibited.',
  }),
  new UnconfiguredExternalJobProvider({
    key: 'wellfound',
    name: 'Wellfound',
    providerType: 'Official API Adapter',
    supportedFeatures: ['Startup role search', 'Equity & salary ranges', 'Work mode filters'],
    setupHint: 'Requires permitted Wellfound API access credentials.',
  }),
  new UnconfiguredExternalJobProvider({
    key: 'internshala',
    name: 'Internshala',
    providerType: 'Official API Adapter',
    supportedFeatures: ['Internship listings', 'Stipend filters', 'Application deadlines'],
    setupHint: 'Requires permitted Internshala partner integration credentials.',
  }),
  new UnconfiguredExternalJobProvider({
    key: 'public_api',
    name: 'Official Public Job Feeds',
    providerType: 'Permitted Feed Adapter',
    supportedFeatures: ['Permitted JSON/RSS feeds', 'Normalized ingestion', 'Scheduled sync'],
    setupHint: 'Configure an explicit permitted public feed endpoint (e.g., Greenhouse/Lever public board API).',
  }),
]

export function listJobSourceStatuses(): JobSourceStatus[] {
  return JOB_SOURCE_PROVIDERS.map((p) => p.getStatus())
}

export function getJobSourceProvider(key: string): JobSourceProvider | null {
  return JOB_SOURCE_PROVIDERS.find((p) => p.key === key) ?? null
}
