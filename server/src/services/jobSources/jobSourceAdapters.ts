import { env } from '../../config/env.js'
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

function stripHtmlTags(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function extractXmlTag(block: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i')
  const match = block.match(regex)
  if (!match?.[1]) return null
  return stripHtmlTags(match[1]) || null
}

function extractAtomLink(block: string): string | null {
  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i)
  if (hrefMatch?.[1]) return hrefMatch[1].trim()
  return extractXmlTag(block, 'link')
}

function parseRssOrAtomFeed(xmlText: string): Array<Record<string, unknown>> {
  const itemMatches = [
    ...xmlText.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi),
    ...xmlText.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi),
  ]

  return itemMatches.map((match) => {
    const block = match[1] ?? ''
    const title = extractXmlTag(block, 'title') ?? ''
    const link = extractAtomLink(block)
    const description =
      extractXmlTag(block, 'description') ??
      extractXmlTag(block, 'summary') ??
      extractXmlTag(block, 'content')
    const company =
      extractXmlTag(block, 'company') ??
      extractXmlTag(block, 'dc:creator') ??
      extractXmlTag(block, 'author') ??
      'Public Feed Employer'
    const location = extractXmlTag(block, 'location')
    const pubDate = extractXmlTag(block, 'pubDate') ?? extractXmlTag(block, 'updated')
    const id = extractXmlTag(block, 'guid') ?? extractXmlTag(block, 'id') ?? link

    return {
      id,
      title,
      company,
      url: link,
      description,
      location,
      postedAt: pubDate,
    }
  })
}

function extractJsonFeedItems(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
  }
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    for (const key of ['jobs', 'data', 'results', 'items', 'postings']) {
      const candidate = record[key]
      if (Array.isArray(candidate)) {
        return candidate.filter(
          (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')
        )
      }
    }
  }
  return []
}

function deduplicateListings(listings: NormalizedJobListing[]): NormalizedJobListing[] {
  const seen = new Set<string>()
  const result: NormalizedJobListing[] = []

  for (const item of listings) {
    if (!item.jobTitle.trim() || !item.companyName.trim()) continue
    const dedupKey =
      item.canonicalUrl?.toLowerCase() ||
      (item.externalJobId ? `id:${item.externalJobId.toLowerCase()}` : null) ||
      `${item.companyName.toLowerCase()}::${item.jobTitle.toLowerCase()}`

    if (seen.has(dedupKey)) continue
    seen.add(dedupKey)
    result.push(item)
  }

  return result
}

function matchesQuery(listing: NormalizedJobListing, query: JobProviderSearchQuery): boolean {
  if (query.keywords?.trim()) {
    const kw = query.keywords.trim().toLowerCase()
    const haystack = [
      listing.jobTitle,
      listing.companyName,
      listing.description ?? '',
      ...listing.requiredSkills,
      ...listing.preferredSkills,
    ]
      .join(' ')
      .toLowerCase()
    if (!haystack.includes(kw)) return false
  }

  if (query.location?.trim()) {
    const loc = query.location.trim().toLowerCase()
    if (!(listing.location ?? '').toLowerCase().includes(loc)) return false
  }

  if (query.workMode && listing.workMode !== query.workMode) {
    return false
  }

  if (query.employmentType && listing.employmentType !== query.employmentType) {
    return false
  }

  return true
}

export class PublicFeedJobProvider implements JobSourceProvider {
  readonly key: JobSourceKey = 'public_api'
  readonly name = 'Official Public Job Feeds'
  private lastSyncedAt: string | null = null
  private lastError: string | null = null

  private getFeedUrl(): string {
    return env.PUBLIC_JOB_FEED_URL.trim()
  }

  isConfigured(): boolean {
    return Boolean(this.getFeedUrl())
  }

  getStatus(): JobSourceStatus {
    const configured = this.isConfigured()
    return {
      key: this.key,
      name: this.name,
      providerType: 'Permitted Feed Adapter',
      configured,
      connectionState: this.lastError ? 'error' : configured ? 'connected' : 'not_connected',
      supportedFeatures: ['Permitted JSON/RSS feeds', 'Normalized ingestion', 'Deduplication & pagination'],
      lastSyncedAt: this.lastSyncedAt,
      lastError: this.lastError,
      setupHint: configured
        ? 'Permitted public JSON/RSS feed endpoint configured.'
        : 'Configure PUBLIC_JOB_FEED_URL with an explicit permitted public feed endpoint (JSON or RSS/Atom).',
    }
  }

  async search(query: JobProviderSearchQuery): Promise<JobProviderSearchResult> {
    const feedUrl = this.getFeedUrl()
    if (!feedUrl) {
      throw new AppError(
        `${this.name} is not connected. Set PUBLIC_JOB_FEED_URL to a permitted JSON or RSS/Atom feed endpoint.`,
        503
      )
    }

    try {
      const response = await fetch(feedUrl, {
        headers: {
          Accept: 'application/json, application/rss+xml, application/xml, text/xml',
          'User-Agent': 'CareerTrack-JobFeedClient/1.0',
        },
        signal: AbortSignal.timeout(env.PUBLIC_JOB_FEED_TIMEOUT_MS),
      })

      if (!response.ok) {
        throw new AppError(`Public job feed returned HTTP ${response.status}.`, 502)
      }

      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      const rawText = await response.text()

      let rawItems: Array<Record<string, unknown>>
      if (contentType.includes('json') || rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
        let parsedJson: unknown
        try {
          parsedJson = JSON.parse(rawText)
        } catch {
          throw new AppError('Public job feed returned invalid JSON.', 502)
        }
        rawItems = extractJsonFeedItems(parsedJson)
      } else {
        rawItems = parseRssOrAtomFeed(rawText)
      }

      const normalized = deduplicateListings(rawItems.map((item) => this.normalize(item)))
      const filtered = normalized.filter((item) => matchesQuery(item, query))

      const page = Math.max(1, query.page ?? 1)
      const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 20))
      const start = (page - 1) * pageSize
      const pagedJobs = filtered.slice(start, start + pageSize)

      this.lastSyncedAt = new Date().toISOString()
      this.lastError = null

      return {
        jobs: pagedJobs,
        totalCount: filtered.length,
        page,
        pageSize,
        hasMore: start + pageSize < filtered.length,
        rateLimit: { remaining: null, resetAt: null },
      }
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Feed fetch failed.'
      if (err instanceof AppError) throw err
      throw new AppError('Unable to fetch or parse the configured public job feed.', 502)
    }
  }

  async fetchJobDetails(externalJobId: string): Promise<NormalizedJobListing | null> {
    if (!this.isConfigured()) return null
    const result = await this.search({ page: 1, pageSize: 50 })
    return result.jobs.find((job) => job.externalJobId === externalJobId) ?? null
  }

  normalize(raw: unknown): NormalizedJobListing {
    const obj = (raw ?? {}) as Record<string, unknown>
    const companyObj =
      obj.company && typeof obj.company === 'object' ? (obj.company as Record<string, unknown>) : null
    const locationObj =
      obj.location && typeof obj.location === 'object'
        ? (obj.location as Record<string, unknown>)
        : null
    const categories = obj.categories && typeof obj.categories === 'object'
      ? (obj.categories as Record<string, unknown>)
      : null

    const companyName = String(
      companyObj?.name || obj.company_name || obj.companyName || obj.company || 'Public Feed Employer'
    )
    const jobTitle =
      typeof obj.title === 'string'
        ? obj.title
        : typeof obj.jobTitle === 'string'
          ? obj.jobTitle
          : typeof obj.text === 'string'
            ? obj.text
            : ''
    const rawDescription =
      typeof obj.description === 'string'
        ? stripHtmlTags(obj.description)
        : typeof obj.content === 'string'
          ? stripHtmlTags(obj.content)
          : null

    return normalizeRawListing({
      sourceKey: this.key,
      sourceLabel: this.name,
      externalJobId: obj.id != null ? String(obj.id) : typeof obj.guid === 'string' ? obj.guid : null,
      jobUrl:
        typeof obj.absolute_url === 'string'
          ? obj.absolute_url
          : typeof obj.hostedUrl === 'string'
            ? obj.hostedUrl
            : typeof obj.url === 'string'
              ? obj.url
              : null,
      companyName,
      jobTitle,
      description: rawDescription,
      location:
        typeof locationObj?.name === 'string'
          ? locationObj.name
          : typeof categories?.location === 'string'
            ? categories.location
            : typeof obj.candidate_required_location === 'string'
              ? obj.candidate_required_location
              : typeof obj.location === 'string'
                ? obj.location
                : null,
      workMode:
        typeof obj.workMode === 'string'
          ? obj.workMode
          : typeof obj.workplaceType === 'string'
            ? obj.workplaceType
            : null,
      employmentType:
        typeof obj.employmentType === 'string'
          ? obj.employmentType
          : typeof obj.job_type === 'string'
            ? obj.job_type
            : typeof categories?.commitment === 'string'
              ? categories.commitment
              : null,
      salaryDisplay: typeof obj.salary === 'string' ? obj.salary : null,
      postedAt:
        typeof obj.updated_at === 'string'
          ? obj.updated_at
          : typeof obj.publication_date === 'string'
            ? obj.publication_date
            : typeof obj.postedAt === 'string'
              ? obj.postedAt
              : null,
      requiredSkills: Array.isArray(obj.tags) ? obj.tags.map(String) : [],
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
  new PublicFeedJobProvider(),
]

export function listJobSourceStatuses(): JobSourceStatus[] {
  return JOB_SOURCE_PROVIDERS.map((p) => p.getStatus())
}

export function getJobSourceProvider(key: string): JobSourceProvider | null {
  return JOB_SOURCE_PROVIDERS.find((p) => p.key === key) ?? null
}
