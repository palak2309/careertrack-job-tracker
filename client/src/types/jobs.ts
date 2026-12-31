import type { EmploymentType, WorkMode } from '@/types'

export type JobSourceKey =
  | 'manual'
  | 'linkedin'
  | 'wellfound'
  | 'internshala'
  | 'public_api'

export type DiscoveredWorkMode = 'Remote' | 'Hybrid' | 'Onsite'
export type JobSortOption = 'relevance' | 'recent' | 'deadline' | 'compensation'

export interface DiscoveredJob {
  id: string
  userId: string
  sourceKey: JobSourceKey
  sourceLabel: string
  externalJobId?: string
  canonicalUrl?: string
  jobUrl?: string
  companyName: string
  jobTitle: string
  description?: string
  requirements?: string
  requiredSkills: string[]
  preferredSkills: string[]
  location?: string
  workMode: DiscoveredWorkMode
  employmentType: EmploymentType
  experienceLevel?: string
  salaryMin?: number
  salaryMax?: number
  salaryCurrency: string
  salaryDisplay?: string
  postedAt?: string
  applicationDeadline?: string
  isSaved: boolean
  isViewed: boolean
  viewedAt?: string
  importedApplicationId?: string
  duplicateOfJobId?: string
  createdAt: string
  updatedAt: string
}

export interface JobSourceStatus {
  key: JobSourceKey
  name: string
  providerType: 'User-Submitted' | 'Official API Adapter' | 'Permitted Feed Adapter'
  configured: boolean
  connectionState: 'ready_manual' | 'not_connected' | 'error'
  supportedFeatures: string[]
  lastSyncedAt: string | null
  lastError: string | null
  setupHint: string
}

export interface JobDiscoveryFilters {
  query: string
  company: string
  location: string
  workMode: 'all' | DiscoveredWorkMode
  employmentType: 'all' | EmploymentType
  sourceKey: 'all' | JobSourceKey
  savedFilter: 'all' | 'saved' | 'unsaved'
  experienceLevel: string
  requiredSkill: string
  minSalary: string
  maxSalary: string
  postedWithinDays: 'all' | '7' | '14' | '30'
  deadlineBefore: string
  sortBy: JobSortOption
}

export interface ManualJobImportInput {
  jobUrl?: string
  companyName: string
  jobTitle: string
  sourceLabel: string
  location?: string
  workMode: DiscoveredWorkMode
  employmentType: EmploymentType
  experienceLevel?: string
  salaryDisplay?: string
  description?: string
  requirements?: string
  requiredSkills: string[]
  preferredSkills: string[]
  postedAt?: string
  applicationDeadline?: string
  isSaved?: boolean
}

export interface ManualJobUpdateInput {
  jobTitle: string
  companyName: string
  description?: string
  location?: string
  workMode: DiscoveredWorkMode
  employmentType: EmploymentType
  salaryDisplay?: string
  jobUrl?: string
}

export function toApplicationWorkMode(mode: DiscoveredWorkMode): WorkMode {
  return mode === 'Onsite' ? 'On-site' : mode
}
